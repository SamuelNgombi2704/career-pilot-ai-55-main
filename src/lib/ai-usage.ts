import type { SupabaseClient } from "@supabase/supabase-js";
import type { Database, Json } from "@/integrations/supabase/types";

export async function recordAiUsage(
  db: SupabaseClient<Database>,
  userId: string,
  feature: string,
  metadata: Record<string, Json | undefined> = {},
  credits = 1,
) {
  const provider = process.env.AI_PROVIDER?.toLowerCase() ?? "ollama";
  const model = provider === "ollama"
    ? process.env.OLLAMA_MODEL ?? "qwen3:8b"
    : process.env.OPENAI_MODEL ?? "gpt-5.6";
  const { error } = await db.from("ai_usage_events").insert({
    user_id: userId,
    feature,
    model,
    credits,
    metadata,
  });
  if (error) console.error(`[AI usage] ${error.message}`);
}
