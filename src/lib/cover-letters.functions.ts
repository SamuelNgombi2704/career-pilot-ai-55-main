import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";
import { CoverLetterContentSchema } from "./cover-letter-schema";
import { callAiJson } from "./ai-call";
import { recordAiUsage } from "./ai-usage";

const GeneratedCoverLetterSchema = z.object({
  content: CoverLetterContentSchema.extend({
    paragraphs: z.array(z.string().min(80)).min(4).max(6),
  }),
  traceability: z.array(z.object({
    paragraph: z.number().int().min(0),
    reason: z.string(),
    source: z.string(),
  })),
});

type MasterProfile = {
  personal: { full_name?: string; email?: string; phone?: string; location?: string; headline?: string; summary?: string } | null;
  skills: string[] | null;
  experiences: Array<{ company?: string; role?: string; period?: string; description?: string; location?: string }> | null;
  projects: Array<{ name?: string; description?: string; technologies?: string[]; link?: string }> | null;
  education: Array<{ school?: string; degree?: string; period?: string }> | null;
  languages: Array<{ name?: string; level?: string } | string> | null;
};

const ComposeInput = z.object({
  offer_id: z.string().uuid().optional(),
  resume_id: z.string().uuid().optional(),
  application_id: z.string().uuid().optional(),
  name: z.string().default("Lettre"),
  template: z.enum(["modern", "classic", "minimal"]).default("modern"),
  tone: z
    .enum(["professional", "enthusiastic", "concise", "storytelling", "formal"])
    .default("professional"),
  language: z.enum(["fr", "en"]).default("fr"),
});

export const composeCoverLetter = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((i: unknown) => ComposeInput.parse(i))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { data: profile } = await supabase
      .from("master_profiles")
      .select("personal, skills, experiences, projects, education, languages")
      .eq("user_id", userId)
      .eq("is_default", true)
      .maybeSingle();
    if (!profile) throw new Error("Master Profile introuvable.");

    let offer: {
      title: string;
      company: string;
      required_skills: string[] | null;
      technologies: string[] | null;
      responsibilities: string[] | null;
    } | null = null;
    if (data.offer_id) {
      const { data: o } = await supabase
        .from("job_offers")
        .select("title, company, required_skills, technologies, responsibilities")
        .eq("id", data.offer_id)
        .maybeSingle();
      offer = o;
    }

    const result = await composeWithAi(
      profile as MasterProfile,
      offer,
      data.language,
      data.tone,
    );
    const parsed = CoverLetterContentSchema.parse(result.content);

    const { data: inserted, error } = await supabase
      .from("cover_letters")
      .insert({
        user_id: userId,
        offer_id: data.offer_id ?? null,
        resume_id: data.resume_id ?? null,
        application_id: data.application_id ?? null,
        name: data.name,
        template: data.template,
        tone: data.tone,
        language: data.language,
        content: parsed as unknown as never,
        traceability: (Array.isArray(result.traceability) ? result.traceability : []) as never,
      })
      .select("id")
      .single();
    if (error) throw error;

    await supabase.from("notifications").insert({
      user_id: userId,
      kind: "cover_letter_ready",
      title: "Lettre générée",
      body: `${data.name} — ${offer ? offer.company : "candidature spontanée"}`,
      link: `/cover-letters/${inserted.id}`,
    });

    await recordAiUsage(supabase, userId, "cover_letter", {
      cover_letter_id: inserted.id,
      offer_id: data.offer_id,
      tone: data.tone,
    });

    return { id: inserted.id };
  });

async function composeWithAi(
  profile: MasterProfile,
  offer: {
    title: string;
    company: string;
    required_skills: string[] | null;
    technologies: string[] | null;
    responsibilities: string[] | null;
  } | null,
  language: "fr" | "en",
  tone: z.infer<typeof ComposeInput>["tone"],
) {
  const toneGuidance = {
    professional: "confident, precise, polished, and business-focused",
    enthusiastic: "energetic and genuinely motivated, with varied language but no excessive exclamation marks",
    concise: "direct and economical while still substantive",
    storytelling: "narrative and memorable, connecting one real career example to the target role",
    formal: "highly formal, restrained, respectful, and appropriate for a traditional institution",
  }[tone];
  const targetLength = tone === "concise" ? "300-400" : "450-650";

  return callAiJson<z.infer<typeof GeneratedCoverLetterSchema>>(
    [
      {
        role: "system",
        content: `You are an expert career writer. Write a tailored cover letter in ${language === "fr" ? "French" : "English"} with a ${toneGuidance} tone.

Requirements:
- Produce 5-6 coherent, developed paragraphs and approximately ${targetLength} words total.
- Open with a specific reason for targeting the role and company, then connect relevant experience, achievements, skills, and motivation to the employer's needs.
- Identify the most important keywords in the offer: title, responsibilities, required skills, and technologies. Weave supported keywords naturally into high-impact sentences; do not dump them as a list and do not use markdown.
- Make the selected tone evident through vocabulary, rhythm, transitions, greeting, and closing, rather than naming the tone.
- Every factual claim must be supported by the supplied profile. Never invent employers, dates, metrics, qualifications, projects, technologies, or company facts.
- If evidence is limited, express transferable value honestly rather than fabricating proof.
- Make every paragraph specific and non-repetitive. Avoid generic filler and clichés.
- Return traceability for each paragraph containing a profile-based claim. Paragraph indexes are zero-based; sources must identify the exact profile field, experience, or project used.`,
      },
      { role: "user", content: JSON.stringify({ profile, offer, requestedTone: tone, language }) },
    ],
    { schema: GeneratedCoverLetterSchema, schemaName: "tailored_cover_letter" },
  );
}

const UpdateInput = z.object({
  id: z.string().uuid(),
  name: z.string().optional(),
  template: z.enum(["modern", "classic", "minimal"]).optional(),
  tone: z.string().optional(),
  content: CoverLetterContentSchema.optional(),
});

export const updateCoverLetter = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((i: unknown) => UpdateInput.parse(i))
  .handler(async ({ data, context }) => {
    const patch: Record<string, unknown> = {};
    if (data.name !== undefined) patch.name = data.name;
    if (data.template !== undefined) patch.template = data.template;
    if (data.tone !== undefined) patch.tone = data.tone;
    if (data.content !== undefined) patch.content = data.content;
    const { error } = await context.supabase
      .from("cover_letters")
      .update(patch as never)
      .eq("id", data.id)
      .eq("user_id", context.userId);
    if (error) throw error;
    return { ok: true };
  });
