import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { callAiJson } from "./ai-call";

type Advice = {
  skills_to_learn: { skill: string; why: string; priority: "high" | "medium" | "low" }[];
  technologies: { tech: string; why: string }[];
  certifications: { name: string; why: string }[];
  projects: { idea: string; why: string; tech: string[] }[];
  portfolio: { improvement: string; why: string }[];
  github: { action: string; why: string }[];
  linkedin: { action: string; why: string }[];
  roadmap: { horizon: "3 mois" | "6 mois" | "12 mois"; focus: string; outcomes: string[] }[];
  networking: { action: string; why: string }[];
};

export const generateCareerAdvice = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context;
    const { data: profile } = await supabase
      .from("master_profiles")
      .select("personal, skills, experiences, projects, education, certifications")
      .eq("user_id", userId)
      .eq("is_default", true)
      .maybeSingle();
    const { data: offers } = await supabase
      .from("job_offers")
      .select("title, required_skills, technologies, match_score")
      .eq("user_id", userId)
      .order("created_at", { ascending: false })
      .limit(10);

    const advice = await callAiJson<Advice>([
      {
        role: "system",
        content:
          "Tu es un coach carrière. Tu génères des recommandations personnalisées basées sur le profil et les offres visées. Chaque recommandation doit être justifiée. Retourne UNIQUEMENT du JSON valide.",
      },
      {
        role: "user",
        content: `PROFIL:\n${JSON.stringify(profile, null, 2)}\n\nOFFRES CIBLÉES:\n${JSON.stringify(offers, null, 2)}\n\nRetourne ce JSON:\n{\n  "skills_to_learn": [ { "skill": string, "why": string, "priority": "high"|"medium"|"low" } ],\n  "technologies": [ { "tech": string, "why": string } ],\n  "certifications": [ { "name": string, "why": string } ],\n  "projects": [ { "idea": string, "why": string, "tech": string[] } ],\n  "portfolio": [ { "improvement": string, "why": string } ],\n  "github": [ { "action": string, "why": string } ],\n  "linkedin": [ { "action": string, "why": string } ],\n  "roadmap": [ { "horizon": "3 mois"|"6 mois"|"12 mois", "focus": string, "outcomes": string[] } ],\n  "networking": [ { "action": string, "why": string } ]\n}`,
      },
    ]);

    const { data: existing } = await supabase
      .from("career_advice")
      .select("id")
      .eq("user_id", userId)
      .maybeSingle();

    const payload = {
      skills_to_learn: advice.skills_to_learn as never,
      technologies: advice.technologies as never,
      certifications: advice.certifications as never,
      projects: advice.projects as never,
      portfolio: advice.portfolio as never,
      github: advice.github as never,
      linkedin: advice.linkedin as never,
      roadmap: advice.roadmap as never,
      networking: advice.networking as never,
    };

    if (existing) {
      await supabase.from("career_advice").update(payload).eq("id", existing.id);
      return { id: existing.id };
    }
    const { data: inserted, error } = await supabase
      .from("career_advice")
      .insert({ user_id: userId, ...payload })
      .select("id")
      .single();
    if (error) throw error;
    return { id: inserted.id };
  });
