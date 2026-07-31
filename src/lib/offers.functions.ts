import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";
import { callAiJson } from "./ai-call";
import { recordAiUsage } from "./ai-usage";

const Input = z.object({
  content: z.string().min(20),
  url: z.string().optional(),
});

const AnalysisSchema = z.object({
  company: z.string(),
  title: z.string(),
  location: z.string().nullable().optional(),
  seniority: z.string().nullable().optional(),
  degree: z.string().nullable().optional(),
  languages: z.array(z.string()).default([]),
  required_skills: z.array(z.string()).default([]),
  optional_skills: z.array(z.string()).default([]),
  technologies: z.array(z.string()).default([]),
  soft_skills: z.array(z.string()).default([]),
  responsibilities: z.array(z.string()).default([]),
});

type Analysis = z.infer<typeof AnalysisSchema>;

function offerAnalysisModel() {
  return (process.env.AI_PROVIDER?.toLowerCase() ?? "ollama") === "ollama"
    ? process.env.OLLAMA_FAST_MODEL ?? "qwen3:1.7b"
    : undefined;
}

type MatchDetails = {
  overall: number;
  technical: number;
  experience: number;
  education: number;
  soft: number;
  strengths: string[];
  weaknesses: string[];
  missing_skills: string[];
  reasoning: string;
};

export const analyzeOffer = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => Input.parse(input))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    // 1) Extract offer info
    const analysis = await callAiJson<Analysis>(
      [
        {
          role: "system",
          content:
            "Extract structured data from the job offer. Never infer facts absent from the text. Deduplicate arrays, preserve the offer language, and return only the requested structure. /no_think",
        },
        {
          role: "user",
          content: `Extract the company, title, location, seniority, degree, languages, required and optional skills, technologies, soft skills, and responsibilities.\n\nOFFER:\n${data.content}`,
        },
      ],
      {
        model: offerAnalysisModel(),
        schema: AnalysisSchema,
        schemaName: "job_offer_analysis",
      },
    );

    // 2) Load master profile & compute match
    const { data: profile } = await supabase
      .from("master_profiles")
      .select("skills, experiences, education, projects, languages")
      .eq("user_id", userId)
      .eq("is_default", true)
      .maybeSingle();

    const userSkills = new Set(
      ((profile?.skills as string[] | null) ?? []).map((s) => s.toLowerCase()),
    );
    const requiredLower = analysis.required_skills.map((s) => s.toLowerCase());
    const optionalLower = analysis.optional_skills.map((s) => s.toLowerCase());
    const techLower = analysis.technologies.map((s) => s.toLowerCase());

    const allTech = Array.from(new Set([...requiredLower, ...techLower]));
    const matchedTech = allTech.filter((s) => userSkills.has(s));
    const technical = allTech.length ? Math.round((matchedTech.length / allTech.length) * 100) : 50;

    const optionalMatched = optionalLower.filter((s) => userSkills.has(s));
    const experience = Math.min(
      100,
      ((profile?.experiences as unknown[] | null)?.length ?? 0) * 25 + optionalMatched.length * 5,
    );
    const education = ((profile?.education as unknown[] | null)?.length ?? 0) > 0 ? 80 : 40;
    const soft = 70;

    const overall = Math.round(technical * 0.5 + experience * 0.25 + education * 0.15 + soft * 0.1);

    const missing_skills = allTech.filter((s) => !userSkills.has(s));

    const match_details: MatchDetails = {
      overall,
      technical,
      experience,
      education,
      soft,
      strengths: matchedTech.slice(0, 8),
      weaknesses: missing_skills.slice(0, 5),
      missing_skills,
      reasoning: `Vous couvrez ${matchedTech.length}/${allTech.length} des compétences techniques clés.`,
    };

    await recordAiUsage(supabase, userId, "offer_analysis", {
      company: analysis.company,
      title: analysis.title,
    });

    return {
      ...analysis,
      location: analysis.location ?? null,
      seniority: analysis.seniority ?? null,
      degree: analysis.degree ?? null,
      match_score: overall,
      match_details,
    };
  });
