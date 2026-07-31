import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";
import { callAiJson } from "./ai-call";

const GenInput = z.object({
  offer_id: z.string().uuid(),
  application_id: z.string().uuid().optional(),
});

type Prep = {
  questions: {
    category: "hr" | "technical" | "behavioral" | "coding" | "company";
    question: string;
    why: string;
    tip: string;
  }[];
  study_plan: { day: number; focus: string; resources: string[] }[];
  checklist: { item: string; category: string }[];
};

export const generateInterviewPrep = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((i: unknown) => GenInput.parse(i))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { data: offer, error: eO } = await supabase
      .from("job_offers")
      .select("*")
      .eq("id", data.offer_id)
      .single();
    if (eO || !offer) throw eO ?? new Error("Offre introuvable");

    const { data: profile } = await supabase
      .from("master_profiles")
      .select("skills, experiences, projects")
      .eq("user_id", userId)
      .eq("is_default", true)
      .maybeSingle();

    const prep = await callAiJson<Prep>([
      {
        role: "system",
        content:
          "Tu es un coach d'entretien. Génère un kit d'entretien complet et personnalisé. Chaque question doit être justifiée. Retourne UNIQUEMENT du JSON valide.",
      },
      {
        role: "user",
        content: `OFFRE:\n${JSON.stringify(offer, null, 2)}\n\nPROFIL:\n${JSON.stringify(profile, null, 2)}\n\nRetourne ce JSON:\n{\n  "questions": [ { "category": "hr"|"technical"|"behavioral"|"coding"|"company", "question": string, "why": string, "tip": string } ] (25 questions au total, réparties: 6 HR, 8 technical, 6 behavioral, 3 coding, 2 company),\n  "study_plan": [ { "day": 1..7, "focus": string, "resources": string[] } ],\n  "checklist": [ { "item": string, "category": "logistique"|"préparation"|"attitude" } ]\n}`,
      },
    ]);

    const { data: existing } = await supabase
      .from("interview_prep")
      .select("id")
      .eq("user_id", userId)
      .eq("offer_id", data.offer_id)
      .maybeSingle();

    if (existing) {
      await supabase
        .from("interview_prep")
        .update({
          questions: prep.questions as never,
          study_plan: prep.study_plan as never,
          checklist: prep.checklist as never,
        })
        .eq("id", existing.id);
      return { id: existing.id };
    }

    const { data: inserted, error } = await supabase
      .from("interview_prep")
      .insert({
        user_id: userId,
        offer_id: data.offer_id,
        application_id: data.application_id ?? null,
        questions: prep.questions as never,
        study_plan: prep.study_plan as never,
        checklist: prep.checklist as never,
        progress: {} as never,
      })
      .select("id")
      .single();
    if (error) throw error;
    return { id: inserted.id };
  });

const ToggleInput = z.object({
  id: z.string().uuid(),
  key: z.string(),
  done: z.boolean(),
});

export const toggleInterviewItem = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((i: unknown) => ToggleInput.parse(i))
  .handler(async ({ data, context }) => {
    const { data: row } = await context.supabase
      .from("interview_prep")
      .select("progress")
      .eq("id", data.id)
      .eq("user_id", context.userId)
      .single();
    const progress: Record<string, boolean> = { ...(row?.progress as Record<string, boolean> | null ?? {}) };
    progress[data.key] = data.done;
    await context.supabase
      .from("interview_prep")
      .update({ progress: progress as never })
      .eq("id", data.id)
      .eq("user_id", context.userId);
    return { ok: true };
  });
