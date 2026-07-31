// Shared Resume JSON schema — single source of truth consumed by templates.
import { z } from "zod";

export const BulletSchema = z.object({
  text: z.string(),
  source: z
    .object({
      type: z.enum(["experience", "project", "education", "certification", "award", "skill"]),
      ref: z.string(), // company/project title or id from master profile
    })
    .optional(),
});

export const ResumeExperienceSchema = z.object({
  company: z.string(),
  role: z.string(),
  location: z.string().optional().default(""),
  start: z.string().optional().default(""),
  end: z.string().optional().default(""),
  bullets: z.array(BulletSchema).default([]),
});

export const ResumeProjectSchema = z.object({
  name: z.string(),
  tech: z.array(z.string()).default([]),
  link: z.string().optional().default(""),
  bullets: z.array(BulletSchema).default([]),
});

export const ResumeEducationSchema = z.object({
  school: z.string(),
  degree: z.string().optional().default(""),
  field: z.string().optional().default(""),
  start: z.string().optional().default(""),
  end: z.string().optional().default(""),
});

export const ResumeContentSchema = z.object({
  style: z.object({
    accentColor: z.enum(["blue", "emerald", "violet", "rose", "slate"]).default("blue"),
    font: z.enum(["sans", "serif", "mono"]).default("sans"),
    density: z.enum(["compact", "balanced", "spacious"]).default("compact"),
    sidebar: z.enum(["dark", "accent", "light"]).default("dark"),
  }).default({
    accentColor: "blue",
    font: "sans",
    density: "compact",
    sidebar: "dark",
  }),
  header: z.object({
    name: z.string(),
    title: z.string().optional().default(""),
    email: z.string().optional().default(""),
    phone: z.string().optional().default(""),
    location: z.string().optional().default(""),
    links: z.array(z.object({ label: z.string(), url: z.string() })).default([]),
  }),
  summary: z.string().optional().default(""),
  skills: z.array(z.string()).default([]),
  experiences: z.array(ResumeExperienceSchema).default([]),
  projects: z.array(ResumeProjectSchema).default([]),
  education: z.array(ResumeEducationSchema).default([]),
  certifications: z.array(z.string()).default([]),
  languages: z.array(z.string()).default([]),
});

export type ResumeContent = z.infer<typeof ResumeContentSchema>;
export type ResumeExperience = z.infer<typeof ResumeExperienceSchema>;
export type ResumeProject = z.infer<typeof ResumeProjectSchema>;

export const TRACEABILITY_KINDS = ["experience", "project", "skill", "education", "certification"] as const;
export type TraceEntry = {
  section: "summary" | "skills" | "experience" | "project" | "education";
  bullet?: string;
  reason: string;
  source: string;
};
