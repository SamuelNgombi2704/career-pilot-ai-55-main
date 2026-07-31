import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { z } from "zod";
import { ResumeContentSchema, type ResumeContent, type TraceEntry } from "./resume-schema";
import { callAiJson } from "./ai-call";

const ComposeInput = z.object({
  offer_id: z.string().uuid().optional(),
  application_id: z.string().uuid().optional(),
  parent_id: z.string().uuid().optional(),
  name: z.string().min(1).default("CV"),
  template: z.enum(["modern", "minimal", "ats"]).default("modern"),
  language: z.enum(["fr", "en"]).default("fr"),
  strategy: z.enum(["conservative", "balanced", "aggressive"]).default("balanced"),
});

type TargetingStrategy = "conservative" | "balanced" | "aggressive";

type MasterProfile = {
  personal: {
    full_name?: string;
    email?: string;
    phone?: string;
    location?: string;
    headline?: string;
    summary?: string;
  } | null;
  skills: string[] | null;
  experiences: Array<{
    company?: string;
    role?: string;
    period?: string;
    description?: string;
    location?: string;
  }> | null;
  projects: Array<{
    name?: string;
    description?: string;
    technologies?: string[];
    link?: string;
  }> | null;
  education: Array<{ school?: string; degree?: string; period?: string }> | null;
  certifications: string[] | null;
  languages: Array<{ name?: string; level?: string } | string> | null;
  links: { github?: string; linkedin?: string; portfolio?: string } | null;
};

type TargetOffer = {
  title: string;
  company: string;
  required_skills: string[] | null;
  optional_skills: string[] | null;
  technologies: string[] | null;
  soft_skills: string[] | null;
  responsibilities: string[] | null;
  languages: string[] | null;
  seniority: string | null;
};

const TailoredResumeSchema = z.object({
  summary: z.string(),
  skills: z.array(z.string()),
  experiences: z.array(
    z.object({
      index: z.number().int().nonnegative(),
      bullets: z.array(z.string()),
    }),
  ),
  projects: z.array(
    z.object({
      index: z.number().int().nonnegative(),
      tech: z.array(z.string()),
      bullets: z.array(z.string()),
    }),
  ),
  development_skills: z.array(z.string()),
  integrated_keywords: z.array(z.string()),
  unsupported_keywords: z.array(z.string()),
});

export const composeResume = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => ComposeInput.parse(input))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { data: profile } = await supabase
      .from("master_profiles")
      .select(
        "personal, skills, experiences, projects, education, certifications, languages, links",
      )
      .eq("user_id", userId)
      .eq("is_default", true)
      .maybeSingle();

    if (!profile) throw new Error("Master Profile introuvable — remplissez-le d'abord.");

    let offer: TargetOffer | null = null;

    if (data.offer_id) {
      const { data: o } = await supabase
        .from("job_offers")
        .select(
          "title, company, required_skills, optional_skills, technologies, soft_skills, responsibilities, languages, seniority",
        )
        .eq("id", data.offer_id)
        .maybeSingle();
      offer = o;
    }

    const parsed = await composeFromProfile(
      profile as MasterProfile,
      offer,
      data.language,
      data.strategy,
    );

    let version = 1;
    if (data.parent_id) {
      const { data: parent } = await supabase
        .from("resumes")
        .select("version")
        .eq("id", data.parent_id)
        .eq("user_id", userId)
        .maybeSingle();
      version = (parent?.version ?? 1) + 1;
    }

    const { data: inserted, error } = await supabase
      .from("resumes")
      .insert({
        user_id: userId,
        offer_id: data.offer_id ?? null,
        application_id: data.application_id ?? null,
        parent_id: data.parent_id ?? null,
        version,
        name: data.name,
        template: data.template,
        language: data.language,
        targeting_strategy: data.strategy,
        content: parsed.content as unknown as never,
        traceability: parsed.traceability as unknown as never,
      })
      .select("id")
      .single();

    if (error) throw error;
    if (offer) {
      const db = supabase as any;
      await db.from("resume_generation_runs").insert({
        user_id: userId,
        resume_id: inserted.id,
        offer_id: data.offer_id,
        strategy: data.strategy,
        before_score: parsed.analysis.beforeScore,
        after_score: parsed.analysis.afterScore,
        supported_keywords: parsed.analysis.supportedKeywords,
        developing_keywords: parsed.analysis.developingKeywords,
        missing_keywords: parsed.analysis.missingKeywords,
      });
      await db.from("ai_usage_events").insert({
        user_id: userId,
        feature: "tailored_resume",
        model: resumeTailoringModel() ?? process.env.OPENAI_MODEL ?? "default",
        credits: 1,
        metadata: { resume_id: inserted.id, offer_id: data.offer_id, strategy: data.strategy },
      });
    }
    return { id: inserted.id, analysis: parsed.analysis };
  });

async function composeFromProfile(
  profile: MasterProfile,
  offer: TargetOffer | null,
  language: "fr" | "en",
  strategy: TargetingStrategy,
): Promise<{
  content: ResumeContent;
  traceability: TraceEntry[];
  analysis: KeywordAnalysis;
}> {
  const personal = profile.personal ?? {};
  const targetTerms = [
    ...(offer?.required_skills ?? []),
    ...(offer?.technologies ?? []),
    offer?.title ?? "",
  ]
    .map((term) => term.toLowerCase())
    .filter(Boolean);
  const skills = [...(profile.skills ?? [])]
    .sort((a, b) => {
      const score = (skill: string) =>
        targetTerms.some((term) => term.includes(skill.toLowerCase()) || skill.toLowerCase().includes(term))
          ? 1
          : 0;
      return score(b) - score(a);
    })
    .slice(0, 18);
  const links = Object.entries(profile.links ?? {})
    .filter((entry): entry is [string, string] => Boolean(entry[1]))
    .map(([label, url]) => ({ label, url: normalizeUrl(url) }));
  const experiences = (profile.experiences ?? []).map((experience) => ({
    company: experience.company ?? "",
    role: experience.role ?? "",
    location: experience.location ?? "",
    start: experience.period ?? "",
    end: "",
    bullets: splitDescription(experience.description).map((text) => ({
      text,
      source: { type: "experience" as const, ref: experience.company ?? "" },
    })),
  }));
  const projects = (profile.projects ?? []).map((project) => ({
    name: project.name ?? "",
    tech: project.technologies ?? [],
    link: project.link ? normalizeUrl(project.link) : "",
    bullets: splitDescription(project.description).map((text) => ({
      text,
      source: { type: "project" as const, ref: project.name ?? "" },
    })),
  }));
  const education = (profile.education ?? []).map((item) => ({
    school: item.school ?? "",
    degree: item.degree ?? "",
    field: "",
    start: item.period ?? "",
    end: "",
  }));
  const baseContent = ResumeContentSchema.parse({
    header: {
      name: personal.full_name ?? "",
      title: offer?.title ?? personal.headline ?? "",
      email: personal.email ?? "",
      phone: personal.phone ?? "",
      location: personal.location ?? "",
      links,
    },
    summary: personal.summary ?? "",
    skills,
    experiences,
    projects,
    education,
    certifications: profile.certifications ?? [],
    languages: (profile.languages ?? []).map((language) =>
      typeof language === "string"
        ? language
        : [language.name, language.level].filter(Boolean).join(" — "),
    ),
  });
  let content = baseContent;
  let integratedKeywords: string[] = [];
  let developingKeywords: string[] = [];
  if (offer) {
    const tailored = await tailorResumeWithAi(baseContent, profile, offer, language, strategy);
    content = tailored.content;
    integratedKeywords = tailored.integratedKeywords;
    developingKeywords = tailored.developingKeywords;
  }

  const traceability: TraceEntry[] = [
    ...experiences.map((experience) => ({
      section: "experience" as const,
      reason: "Repris du Master Profile",
      source: experience.company,
    })),
    ...projects.map((project) => ({
      section: "project" as const,
      reason: "Repris du Master Profile",
      source: project.name,
    })),
    ...(integratedKeywords.length
      ? [
          {
            section: "summary" as const,
            reason: `Terminologie de l'offre intégrée naturellement: ${integratedKeywords.join(", ")}`,
            source: offer?.company ?? "offre cible",
          },
        ]
      : []),
  ];
  return {
    content,
    traceability,
    analysis: analyzeKeywordCoverage(baseContent, content, offer, developingKeywords),
  };
}

type KeywordAnalysis = {
  beforeScore: number;
  afterScore: number;
  supportedKeywords: string[];
  developingKeywords: string[];
  missingKeywords: string[];
};

async function tailorResumeWithAi(
  base: ResumeContent,
  profile: MasterProfile,
  offer: TargetOffer,
  language: "fr" | "en",
  strategy: TargetingStrategy,
): Promise<{
  content: ResumeContent;
  integratedKeywords: string[];
  developingKeywords: string[];
}> {
  const profileText = normalizeKeyword(JSON.stringify(profile));
  const coreOfferKeywords = [
    ...(offer.required_skills ?? []),
    ...(offer.technologies ?? []),
  ].filter((keyword, index, all) => {
    const normalized = normalizeKeyword(keyword);
    return Boolean(normalized) && all.findIndex((item) => normalizeKeyword(item) === normalized) === index;
  });
  const developmentLimit = strategy === "conservative" ? 0 : strategy === "balanced" ? 3 : 6;
  const missingCoreKeywords = coreOfferKeywords
    .filter((keyword) => !profileText.includes(normalizeKeyword(keyword)))
    .slice(0, developmentLimit);

  const result = await callAiJson<z.infer<typeof TailoredResumeSchema>>(
    [
      {
        role: "system",
        content: `You are an expert resume writer and ATS optimizer. Tailor the resume in ${language === "fr" ? "French" : "English"} using a ${strategy} targeting strategy and the target offer's exact terminology wherever the candidate's Master Profile provides evidence.

Hard truthfulness rules:
- Never invent a skill, technology, employer, responsibility, result, metric, degree, certification, or seniority.
- Supported keywords should be integrated directly into evidence-based statements.
- Keywords listed under MISSING CORE KEYWORDS may still be included, but only as working knowledge, familiarity, or skills currently being developed. Never imply production experience with them.
- Preserve every factual detail and number from the source. Rewrite for clarity and relevance, not embellishment.
- Weave keywords into concise accomplishment-oriented summary and bullets. Never create a keyword dump, hidden text, or repetitive stuffing.
- Prefer exact phrases from the offer when truthful, including role terminology, tools, methods, and responsibilities.
- Return each experience and project with its original zero-based index. Use 2-5 strong bullets per relevant entry.
- The skills output may only reorder or copy skills already present in PROFILE.skills.
- development_skills may only contain exact terms from MISSING CORE KEYWORDS. Select the important terms a recruiter or ATS is likely to require.
- Mention selected development skills naturally in the summary with an explicit honest qualifier such as "currently developing", "working knowledge", "notions", or "en cours d'acquisition".
- Put any other requested terms without evidence in unsupported_keywords.`,
      },
      {
        role: "user",
        content: `TARGET OFFER:\n${JSON.stringify(offer, null, 2)}\n\nMISSING CORE KEYWORDS (allowed only with an honest proficiency qualifier):\n${JSON.stringify(missingCoreKeywords)}\n\nMASTER PROFILE (source of truth):\n${JSON.stringify(profile, null, 2)}\n\nBASE RESUME:\n${JSON.stringify(base, null, 2)}\n\nReturn a naturally tailored ATS resume structure and report which offer keywords were integrated or rejected as unsupported.`,
      },
    ],
    {
      model: resumeTailoringModel(),
      schema: TailoredResumeSchema,
      schemaName: "truthful_ats_resume",
    },
  );

  const allowedSkills = new Map(
    (profile.skills ?? []).map((skill) => [normalizeKeyword(skill), skill] as const),
  );
  const orderedSkills = result.skills
    .map((skill) => allowedSkills.get(normalizeKeyword(skill)))
    .filter((skill): skill is string => Boolean(skill));
  const missingKeywordMap = new Map(
    missingCoreKeywords.map((keyword) => [normalizeKeyword(keyword), keyword] as const),
  );
  const requestedDevelopmentSkills = result.development_skills
    .map((skill) => missingKeywordMap.get(normalizeKeyword(skill)))
    .filter((skill): skill is string => Boolean(skill));
  const selectedDevelopmentSkills = [
    ...new Set([...requestedDevelopmentSkills, ...missingCoreKeywords]),
  ].slice(0, 6);
  const qualifiedDevelopmentSkills = selectedDevelopmentSkills.map((skill) =>
    language === "fr" ? `${skill} (en cours d'acquisition)` : `${skill} (developing knowledge)`,
  );
  const provenPriorityLimit = Math.max(8, 18 - qualifiedDevelopmentSkills.length);
  const skills = [
    ...new Set([
      ...orderedSkills.slice(0, provenPriorityLimit),
      ...qualifiedDevelopmentSkills,
      ...orderedSkills.slice(provenPriorityLimit),
      ...(profile.skills ?? []),
    ]),
  ].slice(0, 18);

  const experienceUpdates = new Map(result.experiences.map((item) => [item.index, item]));
  const projectUpdates = new Map(result.projects.map((item) => [item.index, item]));
  let summary = result.summary.trim() || base.summary;
  const missingFromSummary = selectedDevelopmentSkills.filter(
    (skill) => !normalizeKeyword(summary).includes(normalizeKeyword(skill)),
  );
  if (missingFromSummary.length) {
    const developmentSentence =
      language === "fr"
        ? `Compétences actuellement développées : ${missingFromSummary.join(", ")}.`
        : `Currently developing working knowledge of ${missingFromSummary.join(", ")}.`;
    summary = `${summary}${summary ? " " : ""}${developmentSentence}`;
  }

  const content = ResumeContentSchema.parse({
    ...base,
    summary,
    skills,
    experiences: base.experiences.map((experience, index) => {
      const update = experienceUpdates.get(index);
      if (!update?.bullets.length) return experience;
      return {
        ...experience,
        bullets: update.bullets.slice(0, 5).map((text) => ({
          text: text.trim(),
          source: { type: "experience" as const, ref: experience.company },
        })),
      };
    }),
    projects: base.projects.map((project, index) => {
      const update = projectUpdates.get(index);
      if (!update) return project;
      const allowedTech = new Map(project.tech.map((tech) => [normalizeKeyword(tech), tech] as const));
      const orderedTech = update.tech
        .map((tech) => allowedTech.get(normalizeKeyword(tech)))
        .filter((tech): tech is string => Boolean(tech));
      return {
        ...project,
        tech: [...new Set([...orderedTech, ...project.tech])],
        bullets: update.bullets.slice(0, 5).map((text) => ({
          text: text.trim(),
          source: { type: "project" as const, ref: project.name },
        })),
      };
    }),
  });
  const resumeText = normalizeKeyword(JSON.stringify(content));

  return {
    content,
    integratedKeywords: [...new Set(result.integrated_keywords.map((item) => item.trim()))]
      .filter((item) => {
        const keyword = normalizeKeyword(item);
        return Boolean(keyword) && resumeText.includes(keyword);
      })
      .slice(0, 20),
    developingKeywords: selectedDevelopmentSkills,
  };
}

function analyzeKeywordCoverage(
  before: ResumeContent,
  after: ResumeContent,
  offer: TargetOffer | null,
  developingKeywords: string[],
): KeywordAnalysis {
  if (!offer) {
    return {
      beforeScore: 0,
      afterScore: 0,
      supportedKeywords: [],
      developingKeywords: [],
      missingKeywords: [],
    };
  }
  const keywords = [
    ...(offer.required_skills ?? []),
    ...(offer.technologies ?? []),
    ...(offer.optional_skills ?? []),
  ].filter((keyword, index, all) =>
    all.findIndex((item) => normalizeKeyword(item) === normalizeKeyword(keyword)) === index,
  );
  const beforeText = normalizeKeyword(JSON.stringify(before));
  const afterText = normalizeKeyword(JSON.stringify(after));
  const coveredBefore = keywords.filter((keyword) => beforeText.includes(normalizeKeyword(keyword)));
  const coveredAfter = keywords.filter((keyword) => afterText.includes(normalizeKeyword(keyword)));
  const score = (covered: string[]) =>
    keywords.length ? Math.round((covered.length / keywords.length) * 100) : 100;
  const developing = new Set(developingKeywords.map(normalizeKeyword));
  return {
    beforeScore: score(coveredBefore),
    afterScore: score(coveredAfter),
    supportedKeywords: coveredAfter.filter((keyword) => !developing.has(normalizeKeyword(keyword))),
    developingKeywords,
    missingKeywords: keywords.filter((keyword) => !afterText.includes(normalizeKeyword(keyword))),
  };
}

function resumeTailoringModel(): string | undefined {
  const provider = process.env.AI_PROVIDER?.toLowerCase() ?? "ollama";
  if (provider === "ollama") return process.env.OLLAMA_FAST_MODEL ?? "qwen3:1.7b";
  return process.env.OPENAI_FAST_MODEL;
}

function normalizeKeyword(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9+#.]+/g, " ").trim();
}

function splitDescription(description?: string): string[] {
  if (!description) return [];
  return description
    .split(/\r?\n|(?<=[.!?])\s+/)
    .map((line) => line.trim())
    .filter(Boolean)
    .slice(0, 5);
}

function normalizeUrl(url: string): string {
  return /^https?:\/\//i.test(url) ? url : `https://${url}`;
}

const UpdateInput = z.object({
  id: z.string().uuid(),
  name: z.string().optional(),
  template: z.enum(["modern", "minimal", "ats"]).optional(),
  content: ResumeContentSchema.optional(),
});

export const updateResume = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => UpdateInput.parse(input))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const patch: {
      name?: string;
      template?: string;
      content?: ResumeContent;
    } = {};
    if (data.name !== undefined) patch.name = data.name;
    if (data.template !== undefined) patch.template = data.template;
    if (data.content !== undefined) patch.content = data.content;
    const { error } = await supabase
      .from("resumes")
      .update(patch as never)
      .eq("id", data.id)
      .eq("user_id", userId);
    if (error) throw error;
    return { ok: true };
  });

export const duplicateResume = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ id: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    const { data: src, error: e1 } = await supabase
      .from("resumes")
      .select("*")
      .eq("id", data.id)
      .eq("user_id", userId)
      .single();
    if (e1 || !src) throw e1 ?? new Error("CV introuvable");
    const { data: ins, error: e2 } = await supabase
      .from("resumes")
      .insert({
        user_id: userId,
        offer_id: src.offer_id,
        application_id: src.application_id,
        name: `${src.name} (copie)`,
        template: src.template,
        language: src.language,
        content: src.content,
        traceability: src.traceability,
        parent_id: src.id,
        version: (src.version ?? 1) + 1,
      })
      .select("id")
      .single();
    if (e2) throw e2;
    return { id: ins.id };
  });
