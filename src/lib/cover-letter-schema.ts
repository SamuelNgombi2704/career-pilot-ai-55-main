import { z } from "zod";

export const CoverLetterContentSchema = z.object({
  recipient: z.object({
    company: z.string().default(""),
    name: z.string().optional().default(""),
    role: z.string().optional().default(""),
    address: z.string().optional().default(""),
  }),
  sender: z.object({
    name: z.string(),
    email: z.string().optional().default(""),
    phone: z.string().optional().default(""),
    location: z.string().optional().default(""),
  }),
  subject: z.string().default(""),
  greeting: z.string().default("Madame, Monsieur,"),
  paragraphs: z.array(z.string()).default([]),
  closing: z.string().default("Cordialement,"),
});

export type CoverLetterContent = z.infer<typeof CoverLetterContentSchema>;

export type CoverTone = "professional" | "enthusiastic" | "concise" | "storytelling" | "formal";

export function applyCoverLetterTone(
  content: CoverLetterContent,
  tone: CoverTone,
): CoverLetterContent {
  const paragraphs = content.paragraphs.filter(Boolean);
  if (tone === "concise") {
    return {
      ...content,
      paragraphs: paragraphs.slice(0, 3).map((paragraph) => {
        const sentences = paragraph.match(/[^.!?]+[.!?]+|[^.!?]+$/g) ?? [paragraph];
        return sentences.slice(0, 1).join(" ").trim();
      }),
      closing: content.closing.startsWith("Sincerely") ? "Sincerely," : "Cordialement,",
    };
  }
  if (tone === "enthusiastic") {
    return {
      ...content,
      paragraphs: paragraphs.map((paragraph, index) =>
        index === 0
          ? `C'est avec un réel enthousiasme que je vous présente ma candidature. ${paragraph}`
          : paragraph,
      ),
      closing: "Au plaisir d'échanger avec vous,",
    };
  }
  if (tone === "storytelling") {
    return {
      ...content,
      paragraphs: paragraphs.map((paragraph, index) => {
        if (index === 0) return `Mon parcours s'est construit autour d'une conviction : créer des solutions utiles et robustes. ${paragraph}`;
        if (index === 1) return `Cette ambition s'est concrétisée dans mes expériences : ${paragraph}`;
        if (index === paragraphs.length - 1) return `La prochaine étape de ce parcours pourrait s'écrire avec votre équipe. ${paragraph}`;
        return paragraph;
      }),
      closing: "Bien cordialement,",
    };
  }
  if (tone === "formal") {
    return {
      ...content,
      greeting: "Madame, Monsieur,",
      paragraphs: paragraphs.map((paragraph) =>
        paragraph
          .replace(/\bJe serais heureux\b/g, "Je souhaiterais avoir l'honneur")
          .replace(/\bJe souhaite\b/g, "Je désire")
          .replace(/\bJe peux\b/g, "Je suis en mesure de"),
      ),
      closing: "Je vous prie d'agréer, Madame, Monsieur, l'expression de mes salutations distinguées.",
    };
  }
  return {
    ...content,
    closing: content.closing.startsWith("Sincerely") ? "Sincerely," : "Cordialement,",
  };
}

export const COVER_TONES = [
  { value: "professional", label: "Professionnel" },
  { value: "enthusiastic", label: "Enthousiaste" },
  { value: "concise", label: "Concis" },
  { value: "storytelling", label: "Storytelling" },
  { value: "formal", label: "Formel" },
] as const;

export const COVER_TEMPLATES = [
  { value: "modern", label: "Modern" },
  { value: "classic", label: "Classic" },
  { value: "minimal", label: "Minimal" },
] as const;
