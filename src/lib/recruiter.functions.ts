import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";
import { callAiJson } from "./ai-call";

const Input = z.object({
  offer_id: z.string().uuid(),
  resume_id: z.string().uuid().optional(),
});

type Result = {
  interview_probability: number;
  recommendation: string;
  strengths: { point: string; why: string }[];
  weaknesses: { point: string; why: string }[];
  missing_skills: string[];
  resume_feedback: { section: string; suggestion: string; why: string }[];
  concerns: { concern: string; why: string }[];
  improvements: { action: string; impact: string }[];
};

export const simulateRecruiter = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((i: unknown) => Input.parse(i))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;

    const { data: offer, error: eO } = await supabase
      .from("job_offers")
      .select("*")
      .eq("id", data.offer_id)
      .single();
    if (eO || !offer) throw eO ?? new Error("Offre introuvable");

    let resume: { content: unknown } | null = null;
    if (data.resume_id) {
      const { data: r } = await supabase.from("resumes").select("content").eq("id", data.resume_id).maybeSingle();
      resume = r;
    } else {
      const { data: mp } = await supabase
        .from("master_profiles")
        .select("personal, skills, experiences, projects, education")
        .eq("user_id", userId)
        .eq("is_default", true)
        .maybeSingle();
      resume = { content: mp };
    }

    const result = await callAiJson<Result>([
      {
        role: "system",
        content:
          "Tu joues le rôle d'un recruteur senior expérimenté. Tu évalues objectivement un candidat pour une offre. Tu ne fabriques rien. Chaque force/faiblesse/recommandation DOIT être justifiée. Retourne UNIQUEMENT du JSON valide.",
      },
      {
        role: "user",
        content: `OFFRE:\n${JSON.stringify(offer, null, 2)}\n\nCANDIDAT:\n${JSON.stringify(resume?.content, null, 2)}\n\nRetourne ce JSON:\n{\n  "interview_probability": 0-100,\n  "recommendation": string (verdict global 2-3 phrases),\n  "strengths": [ { "point": string, "why": string } ],\n  "weaknesses": [ { "point": string, "why": string } ],\n  "missing_skills": string[],\n  "resume_feedback": [ { "section": string, "suggestion": string, "why": string } ],\n  "concerns": [ { "concern": string, "why": string } ],\n  "improvements": [ { "action": string, "impact": string } ]\n}`,
      },
    ]);

    const { data: inserted, error } = await supabase
      .from("recruiter_reviews")
      .insert({
        user_id: userId,
        offer_id: data.offer_id,
        resume_id: data.resume_id ?? null,
        interview_probability: Math.max(0, Math.min(100, result.interview_probability ?? 0)),
        recommendation: result.recommendation ?? null,
        strengths: result.strengths as never,
        weaknesses: result.weaknesses as never,
        missing_skills: result.missing_skills ?? [],
        resume_feedback: result.resume_feedback as never,
        concerns: result.concerns as never,
        improvements: result.improvements as never,
      })
      .select("id")
      .single();
    if (error) throw error;
    return { id: inserted.id, ...result };
  });
