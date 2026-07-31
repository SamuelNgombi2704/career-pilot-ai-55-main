import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";
import { callAiJson } from "./ai-call";
import { recordAiUsage } from "./ai-usage";

const Input = z.object({
  resume_id: z.string().uuid(),
  offer_id: z.string().uuid().optional(),
});

type AtsResult = {
  score: number;
  keyword_coverage: { matched: string[]; total: string[] };
  missing_keywords: string[];
  formatting: { issues: string[]; ok: string[] };
  readability: { score: number; notes: string[] };
  recommendations: { title: string; impact: "high" | "medium" | "low"; why: string }[];
  explanation: string;
};

export const analyzeAts = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((i: unknown) => Input.parse(i))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { data: resume, error: eR } = await supabase
      .from("resumes")
      .select("content, template")
      .eq("id", data.resume_id)
      .single();
    if (eR || !resume) throw eR ?? new Error("CV introuvable");

    let offer: { title: string; company: string; required_skills: string[] | null; technologies: string[] | null } | null = null;
    if (data.offer_id) {
      const { data: o } = await supabase
        .from("job_offers")
        .select("title, company, required_skills, technologies")
        .eq("id", data.offer_id)
        .maybeSingle();
      offer = o;
    }

    const result = await callAiJson<AtsResult>([
      {
        role: "system",
        content:
          "Tu es un expert ATS (Applicant Tracking Systems). Tu évalues la compatibilité d'un CV avec les filtres automatiques et une offre cible. Retourne UNIQUEMENT du JSON valide. Chaque recommandation doit être justifiée.",
      },
      {
        role: "user",
        content: `CV:\n${JSON.stringify(resume.content, null, 2)}\n\nTEMPLATE: ${resume.template}\n\n${offer ? `OFFRE:\n- ${offer.title} @ ${offer.company}\n- Skills requis: ${(offer.required_skills ?? []).join(", ")}\n- Tech: ${(offer.technologies ?? []).join(", ")}` : "Analyse générique ATS."}\n\nRetourne ce JSON:\n{\n  "score": 0-100,\n  "keyword_coverage": { "matched": string[], "total": string[] },\n  "missing_keywords": string[],\n  "formatting": { "issues": string[], "ok": string[] },\n  "readability": { "score": 0-100, "notes": string[] },\n  "recommendations": [ { "title": string, "impact": "high"|"medium"|"low", "why": string } ],\n  "explanation": string (2-3 phrases expliquant le score)\n}`,
      },
    ]);

    const { data: inserted, error } = await supabase
      .from("ats_reports")
      .insert({
        user_id: userId,
        resume_id: data.resume_id,
        offer_id: data.offer_id ?? null,
        score: Math.max(0, Math.min(100, result.score ?? 0)),
        keyword_coverage: result.keyword_coverage as never,
        missing_keywords: result.missing_keywords ?? [],
        formatting: result.formatting as never,
        readability: result.readability as never,
        recommendations: result.recommendations as never,
        explanation: result.explanation ?? null,
      })
      .select("id")
      .single();
    if (error) throw error;
    await recordAiUsage(supabase, userId, "ats_analysis", {
      resume_id: data.resume_id,
      offer_id: data.offer_id,
    });
    return { id: inserted.id, ...result };
  });
