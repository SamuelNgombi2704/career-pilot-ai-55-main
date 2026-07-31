import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";
import { callAiJson } from "./ai-call";

const Input = z.object({
  company: z.string().min(1),
  offer_id: z.string().uuid().optional(),
});

type Intel = {
  overview: string;
  industry: string;
  products: string[];
  technologies: string[];
  culture: { pillars: string[]; work_style: string };
  values: string[];
  hiring_insights: { insight: string; source_hint: string }[];
  news: { title: string; summary: string }[];
  talking_points: { point: string; why: string }[];
};

export const fetchCompanyIntel = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((i: unknown) => Input.parse(i))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { data: existing } = await supabase
      .from("company_intel")
      .select("*")
      .eq("user_id", userId)
      .eq("company", data.company)
      .maybeSingle();
    if (existing) return existing;

    const intel = await callAiJson<Intel>([
      {
        role: "system",
        content:
          "Tu produis une fiche entreprise concise à partir de ta connaissance publique. Si tu n'as pas de donnée fiable, dis-le explicitement dans le champ concerné (ex: 'Information non vérifiée publiquement'). N'invente jamais d'actualité. Retourne UNIQUEMENT du JSON valide.",
      },
      {
        role: "user",
        content: `Entreprise: ${data.company}\n\nRetourne ce JSON:\n{\n  "overview": string (2-3 phrases),\n  "industry": string,\n  "products": string[],\n  "technologies": string[] (celles connues publiquement, sinon []),\n  "culture": { "pillars": string[], "work_style": string },\n  "values": string[],\n  "hiring_insights": [ { "insight": string, "source_hint": string } ],\n  "news": [ { "title": string, "summary": string } ] (uniquement si connues, sinon []),\n  "talking_points": [ { "point": string, "why": string } ] (5 sujets à évoquer en entretien)\n}`,
      },
    ]);

    const { data: inserted, error } = await supabase
      .from("company_intel")
      .insert({
        user_id: userId,
        company: data.company,
        offer_id: data.offer_id ?? null,
        overview: intel.overview,
        industry: intel.industry,
        products: intel.products as never,
        technologies: intel.technologies ?? [],
        culture: intel.culture as never,
        values: intel.values as never,
        hiring_insights: intel.hiring_insights as never,
        news: intel.news as never,
        talking_points: intel.talking_points as never,
      })
      .select("*")
      .single();
    if (error) throw error;
    return inserted;
  });
