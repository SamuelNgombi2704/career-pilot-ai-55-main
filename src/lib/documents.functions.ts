import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";
import { callAiJson } from "./ai-call";

const ExtractInput = z.object({
  filename: z.string(),
  raw_text: z.string().min(20),
});

type Extracted = {
  personal: {
    full_name?: string;
    email?: string;
    phone?: string;
    location?: string;
    title?: string;
    summary?: string;
  };
  skills: string[];
  experiences: {
    company: string;
    role: string;
    location?: string;
    start?: string;
    end?: string;
    bullets: string[];
  }[];
  projects: { name: string; tech: string[]; link?: string; bullets: string[] }[];
  education: { school: string; degree?: string; field?: string; start?: string; end?: string }[];
  certifications: string[];
  languages: string[];
  links: { label: string; url: string }[];
};

export const importResumeText = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((i: unknown) => ExtractInput.parse(i))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { data: inserted, error } = await supabase
      .from("imported_documents")
      .insert({
        user_id: userId,
        kind: "resume",
        filename: data.filename,
        raw_text: data.raw_text.slice(0, 60000),
        extracted: {},
        status: "processing",
      })
      .select("id")
      .single();
    if (error) throw error;

    // The request returns as soon as the durable job record exists. Analysis is
    // deliberately detached from the route component, so menu navigation does
    // not cancel it.
    queueMicrotask(() => {
      void (async () => {
        try {
          const extracted = await callAiJson<Extracted>([
            {
              role: "system",
              content:
                "Tu extrais des données structurées d'un CV en texte brut. Tu n'inventes rien — si un champ n'apparaît pas dans le texte, laisse-le vide ou omet-le. Retourne UNIQUEMENT du JSON valide.",
            },
            {
              role: "user",
              content: `CV BRUT:\n${data.raw_text.slice(0, 12000)}\n\nRetourne ce JSON:\n{\n  "personal": { "full_name": string, "email": string, "phone": string, "location": string, "title": string, "summary": string },\n  "skills": string[],\n  "experiences": [ { "company": string, "role": string, "location": string, "start": string, "end": string, "bullets": string[] } ],\n  "projects": [ { "name": string, "tech": string[], "link": string, "bullets": string[] } ],\n  "education": [ { "school": string, "degree": string, "field": string, "start": string, "end": string } ],\n  "certifications": string[],\n  "languages": string[],\n  "links": [ { "label": string, "url": string } ]\n}`,
            },
          ]);

          await supabase
            .from("imported_documents")
            .update({ extracted: extracted as never, status: "pending" })
            .eq("id", inserted.id)
            .eq("user_id", userId);
        } catch (analysisError) {
          const message =
            analysisError instanceof Error ? analysisError.message : "Analyse impossible";
          console.error(`[Import ${inserted.id}] ${message}`);
          await supabase
            .from("imported_documents")
            .update({ extracted: { error: message }, status: "failed" })
            .eq("id", inserted.id)
            .eq("user_id", userId);
        }
      })();
    });

    return { id: inserted.id, status: "processing" as const };
  });

const MergeInput = z.object({
  document_id: z.string().uuid(),
  fields: z.object({
    personal: z.boolean().default(true),
    skills: z.boolean().default(true),
    experiences: z.boolean().default(true),
    projects: z.boolean().default(true),
    education: z.boolean().default(true),
    certifications: z.boolean().default(true),
    languages: z.boolean().default(true),
    links: z.boolean().default(true),
  }),
});

export const mergeImportedDocument = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((i: unknown) => MergeInput.parse(i))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { data: doc, error: e1 } = await supabase
      .from("imported_documents")
      .select("extracted")
      .eq("id", data.document_id)
      .eq("user_id", userId)
      .single();
    if (e1 || !doc) throw e1 ?? new Error("Document introuvable");
    const extracted = (doc.extracted ?? {}) as Extracted;

    const { data: profile } = await supabase
      .from("master_profiles")
      .select("*")
      .eq("user_id", userId)
      .eq("is_default", true)
      .maybeSingle();

    const patch: Record<string, unknown> = {};
    if (data.fields.personal && extracted.personal) {
      const { title, ...personal } = extracted.personal;
      patch.personal = {
        ...((profile?.personal as object | null) ?? {}),
        ...personal,
        ...(title ? { headline: title } : {}),
      };
    }
    if (data.fields.skills && extracted.skills?.length)
      patch.skills = mergeUniq((profile?.skills as string[] | null) ?? [], extracted.skills);
    if (data.fields.experiences && extracted.experiences?.length)
      patch.experiences = [
        ...((profile?.experiences as unknown[] | null) ?? []),
        ...extracted.experiences.map((item) => ({
          company: item.company,
          role: item.role,
          location: item.location ?? "",
          period: [item.start, item.end].filter(Boolean).join(" - "),
          description: item.bullets.join("\n"),
        })),
      ];
    if (data.fields.projects && extracted.projects?.length)
      patch.projects = [
        ...((profile?.projects as unknown[] | null) ?? []),
        ...extracted.projects.map((item) => ({
          name: item.name,
          description: item.bullets.join("\n"),
          technologies: item.tech,
          link: item.link ?? "",
        })),
      ];
    if (data.fields.education && extracted.education?.length)
      patch.education = [
        ...((profile?.education as unknown[] | null) ?? []),
        ...extracted.education.map((item) => ({
          school: item.school,
          degree: [item.degree, item.field].filter(Boolean).join(" - "),
          period: [item.start, item.end].filter(Boolean).join(" - "),
        })),
      ];
    if (data.fields.certifications && extracted.certifications?.length)
      patch.certifications = mergeUniq(
        (profile?.certifications as string[] | null) ?? [],
        extracted.certifications,
      );
    if (data.fields.languages && extracted.languages?.length)
      patch.languages = [
        ...((profile?.languages as unknown[] | null) ?? []),
        ...extracted.languages.map((language) => ({ name: language, level: "" })),
      ];
    if (data.fields.links && extracted.links?.length) {
      const currentLinks = ((profile?.links as Record<string, string> | null) ?? {});
      patch.links = extracted.links.reduce<Record<string, string>>((links, item) => {
        const label = item.label.toLowerCase();
        const key = label.includes("linkedin")
          ? "linkedin"
          : label.includes("github")
            ? "github"
            : "portfolio";
        links[key] = item.url;
        return links;
      }, { ...currentLinks });
    }

    await supabase
      .from("master_profiles")
      .update(patch as never)
      .eq("user_id", userId)
      .eq("is_default", true);

    await supabase
      .from("imported_documents")
      .update({ status: "merged", merged_at: new Date().toISOString() })
      .eq("id", data.document_id);

    await (supabase as any)
      .from("profiles")
      .update({ onboarding_completed_at: new Date().toISOString() })
      .eq("id", userId);

    return { ok: true };
  });

function mergeUniq(a: string[], b: string[]): string[] {
  const set = new Set(a.map((x) => x.toLowerCase()));
  const out = [...a];
  for (const item of b) {
    if (!set.has(item.toLowerCase())) {
      out.push(item);
      set.add(item.toLowerCase());
    }
  }
  return out;
}
