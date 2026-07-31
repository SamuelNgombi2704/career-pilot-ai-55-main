// Server-only OpenAI Responses API wrapper.
// Never import this module from a client component.
import OpenAI from "openai";
import { zodTextFormat } from "openai/helpers/zod";
import { jsonrepair } from "jsonrepair";
import type { z } from "zod";

export type AiMessage = { role: "system" | "user" | "assistant"; content: string };

const DEFAULT_OPENAI_MODEL = "gpt-5.6";
const DEFAULT_OLLAMA_MODEL = "qwen3:8b";

type JsonOptions<T> = {
  model?: string;
  schema?: z.ZodTypeAny;
  schemaName?: string;
};

function getClient() {
  const provider = process.env.AI_PROVIDER?.toLowerCase() ?? "ollama";
  if (provider === "ollama") {
    return new OpenAI({
      apiKey: "ollama",
      baseURL: process.env.OLLAMA_BASE_URL ?? "http://127.0.0.1:11434/v1",
    });
  }

  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey) {
    throw new Error(
      "OPENAI_API_KEY manquante. Ajoutez-la aux variables d'environnement du serveur.",
    );
  }
  return new OpenAI({ apiKey });
}

function modelName(override?: string) {
  if (override) return override;
  const provider = process.env.AI_PROVIDER?.toLowerCase() ?? "ollama";
  return provider === "ollama"
    ? process.env.OLLAMA_MODEL ?? DEFAULT_OLLAMA_MODEL
    : process.env.OPENAI_MODEL ?? DEFAULT_OPENAI_MODEL;
}

function friendlyAiError(error: unknown): Error {
  if (error instanceof OpenAI.APIError) {
    if ((process.env.AI_PROVIDER?.toLowerCase() ?? "ollama") === "ollama") {
      return new Error(
        `Erreur Ollama (${error.status ?? "réseau"}) : ${error.message}. Vérifiez qu'Ollama est démarré.`,
      );
    }
    if (error.status === 401) return new Error("Clé OpenAI invalide ou non autorisée.");
    if (error.status === 429)
      return new Error("Limite OpenAI atteinte — réessayez dans un instant.");
    if (error.status === 402) return new Error("Crédits OpenAI insuffisants.");
    return new Error(`Erreur OpenAI (${error.status ?? "réseau"}) : ${error.message}`);
  }
  return error instanceof Error ? error : new Error("Erreur IA inconnue.");
}

export async function callAiJson<T = unknown>(
  messages: AiMessage[],
  opts: JsonOptions<T> = {},
): Promise<T> {
  try {
    const client = getClient();
    if (opts.schema) {
      const response = await client.responses.parse({
        model: modelName(opts.model),
        input: messages,
        text: {
          format: zodTextFormat(opts.schema, opts.schemaName ?? "career_copilot_result"),
        },
        store: false,
      });
      if (!response.output_parsed) {
        throw new Error("OpenAI n'a pas renvoyé de résultat structuré.");
      }
      return response.output_parsed as T;
    }

    const response = await client.responses.create({
      model: modelName(opts.model),
      input: messages,
      text: { format: { type: "json_object" } },
      store: false,
    });
    return parseLooseJson<T>(response.output_text);
  } catch (error) {
    throw friendlyAiError(error);
  }
}

export function parseLooseJson<T = unknown>(raw: string): T {
  const cleaned = raw
    .replace(/^\s*```(?:json)?\s*/i, "")
    .replace(/\s*```\s*$/i, "")
    .trim();
  const start = cleaned.indexOf("{");
  const end = cleaned.lastIndexOf("}");
  const slice = start !== -1 && end > start ? cleaned.slice(start, end + 1) : cleaned;
  const candidates = [cleaned, slice];
  for (const c of candidates) {
    try {
      return JSON.parse(c) as T;
    } catch {
      /* try next */
    }
  }
  for (const c of candidates) {
    try {
      return JSON.parse(jsonrepair(c)) as T;
    } catch {
      /* try next */
    }
  }
  throw new Error("L'IA a renvoyé un JSON invalide.");
}

export async function callAiText(
  messages: AiMessage[],
  opts: { model?: string } = {},
): Promise<string> {
  try {
    const response = await getClient().responses.create({
      model: modelName(opts.model),
      input: messages,
      store: false,
    });
    if (!response.output_text) throw new Error("OpenAI n'a renvoyé aucun texte.");
    return response.output_text;
  } catch (error) {
    throw friendlyAiError(error);
  }
}
