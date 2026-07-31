import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { PageHeader } from "@/components/page-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ArrowLeft, Loader2, Save, Copy, Plus, Trash2, TrendingUp, ShieldCheck, Scale, Zap } from "lucide-react";
import { lazy, Suspense, useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { ResumeContentSchema, type ResumeContent } from "@/lib/resume-schema";
import { updateResume, duplicateResume, composeResume } from "@/lib/resumes.functions";
import { AtsPanel } from "@/components/resume/ats-panel";

// react-pdf uses browser APIs — load only on the client
const PdfPreview = lazy(() => import("@/components/resume/pdf-preview"));

const targetingModes = [
  { value: "conservative", label: "Conservateur", detail: "Preuves existantes", icon: ShieldCheck },
  { value: "balanced", label: "Équilibré", detail: "Pertinent et naturel", icon: Scale },
  { value: "aggressive", label: "Agressif", detail: "Couverture maximale", icon: Zap },
] as const;

export const Route = createFileRoute("/_authenticated/resumes/$id")({
  head: () => ({ meta: [{ title: "Éditeur CV — CareerOS" }] }),
  component: ResumeEditor,
});

function ResumeEditor() {
  const { id } = Route.useParams();
  const qc = useQueryClient();

  const {
    data,
    isLoading,
    error: loadError,
  } = useQuery({
    queryKey: ["resume", id],
    queryFn: async () => {
      const { data, error } = await supabase.from("resumes").select("*").eq("id", id).single();
      if (error) throw error;
      return data;
    },
  });

  const [name, setName] = useState("");
  const [template, setTemplate] = useState<"modern" | "minimal" | "ats">("modern");
  const [strategy, setStrategy] = useState<"conservative" | "balanced" | "aggressive">("balanced");
  const [content, setContent] = useState<ResumeContent | null>(null);

  useEffect(() => {
    if (!data) return;
    setName(data.name);
    setTemplate((data.template as typeof template) ?? "modern");
    setStrategy((data.targeting_strategy as typeof strategy) ?? "balanced");
    const parsed = ResumeContentSchema.safeParse(data.content);
    setContent(parsed.success ? parsed.data : null);
  }, [data]);

  const save = useMutation({
    mutationFn: async () => {
      if (!content) throw new Error("Le contenu du CV est invalide.");
      ResumeContentSchema.parse(content);
      await updateResume({ data: { id, name, template, content } });
    },
    onSuccess: () => {
      toast.success("Enregistré");
      qc.invalidateQueries({ queryKey: ["resume", id] });
      qc.invalidateQueries({ queryKey: ["resumes-list"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const dup = useMutation({
    mutationFn: () => duplicateResume({ data: { id } }),
    onSuccess: (r) => {
      toast.success("Duplication réussie");
      window.location.href = `/resumes/${r.id}`;
    },
  });

  const regeneration = useMutation({
    mutationFn: () => {
      if (!data?.offer_id) throw new Error("Ce CV n'est lié à aucune offre.");
      return composeResume({
        data: {
          offer_id: data.offer_id,
          application_id: data.application_id ?? undefined,
          parent_id: id,
          name,
          template,
          language: data.language === "en" ? "en" : "fr",
          strategy,
        },
      });
    },
    onSuccess: ({ id: nextId }) => {
      toast.success("Nouvelle version générée");
      window.location.href = `/resumes/${nextId}`;
    },
    onError: (error: Error) => toast.error(error.message),
  });

  const { data: generation } = useQuery({
    queryKey: ["resume-generation", id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("resume_generation_runs")
        .select("*")
        .eq("resume_id", id)
        .order("created_at", { ascending: false })
        .limit(1)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
  });

  const { data: versions = [] } = useQuery({
    queryKey: ["resume-versions", data?.parent_id ?? id],
    queryFn: async () => {
      const rootId = data?.parent_id ?? id;
      const { data: rows, error } = await supabase
        .from("resumes")
        .select("id, name, version, parent_id, created_at, targeting_strategy")
        .or(`id.eq.${rootId},parent_id.eq.${rootId}`)
        .order("version", { ascending: false });
      if (error) throw error;
      return rows ?? [];
    },
    enabled: Boolean(data),
  });

  const traceability = useMemo(() => {
    const t = (data?.traceability ?? []) as Array<{
      section: string;
      bullet?: string;
      reason: string;
      source: string;
    }>;
    return Array.isArray(t) ? t : [];
  }, [data]);

  if (loadError || (!isLoading && (!data || !content))) {
    return (
      <div>
        <PageHeader title="CV indisponible" />
        <div className="p-6">
          <Card className="p-6">
            <p className="font-medium">Impossible d'ouvrir ce CV.</p>
            <p className="mt-1 text-sm text-muted-foreground">
              {loadError instanceof Error
                ? loadError.message
                : "Le document est absent ou son contenu est invalide."}
            </p>
            <Button className="mt-4" variant="outline" asChild>
              <Link to="/resumes">Retour aux CV</Link>
            </Button>
          </Card>
        </div>
      </div>
    );
  }

  if (isLoading || !data || !content) {
    return (
      <div>
        <PageHeader title="Chargement…" />
        <div className="p-6 flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" /> Chargement du CV…
        </div>
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        title={name || "CV"}
        subtitle="Éditez le contenu — la prévisualisation PDF se met à jour en direct."
        actions={
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" asChild>
              <Link to="/resumes">
                <ArrowLeft className="h-4 w-4 mr-1" /> Retour
              </Link>
            </Button>
            <Button variant="outline" size="sm" onClick={() => dup.mutate()}>
              <Copy className="h-4 w-4 mr-1" /> Dupliquer
            </Button>
            <Button size="sm" onClick={() => save.mutate()} disabled={save.isPending}>
              {save.isPending ? (
                <Loader2 className="h-4 w-4 mr-1 animate-spin" />
              ) : (
                <Save className="h-4 w-4 mr-1" />
              )}
              Enregistrer
            </Button>
          </div>
        }
      />

      <div className="grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-0 lg:h-[calc(100vh-4rem)]">
        {/* LEFT — Editor */}
        <div className="border-r border-border overflow-y-auto p-6 space-y-4">
          {data.offer_id && (
            <Card className="overflow-hidden border-primary/20 shadow-[0_16px_40px_-30px_oklch(0.61_0.16_155/55%)]">
              <div className="h-1 bg-gradient-to-r from-primary via-primary to-accent" />
              <div className="space-y-4 p-4">
              <div className="flex items-center justify-between gap-3">
                <div>
                  <h3 className="flex items-center gap-1.5 text-sm font-medium"><TrendingUp className="h-4 w-4 text-primary" /> Ciblage ATS</h3>
                  <p className="text-xs text-muted-foreground">Version {data.version ?? 1} · {versions.length} version(s)</p>
                </div>
                <Badge className="border-primary/20 bg-primary/10 text-primary" variant="outline">Offre liée</Badge>
              </div>
              <div className="grid grid-cols-3 gap-2" role="radiogroup" aria-label="Intensité du ciblage ATS">
                {targetingModes.map((mode) => {
                  const active = strategy === mode.value;
                  return (
                    <button
                      key={mode.value}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() => setStrategy(mode.value)}
                      className={`min-w-0 rounded-md border p-2.5 text-left transition-all duration-200 ${active ? "border-primary bg-primary/10 shadow-sm" : "bg-background/70 hover:border-primary/40 hover:bg-primary/5"}`}
                    >
                      <mode.icon className={`mb-1.5 h-4 w-4 ${active ? "text-primary" : "text-muted-foreground"}`} />
                      <span className="block truncate text-xs font-semibold">{mode.label}</span>
                      <span className="mt-0.5 block text-[10px] leading-tight text-muted-foreground">{mode.detail}</span>
                    </button>
                  );
                })}
              </div>
              <Button className="w-full" onClick={() => regeneration.mutate()} disabled={regeneration.isPending}>
                {regeneration.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <TrendingUp className="h-4 w-4" />}
                {regeneration.isPending ? "Ciblage en cours…" : "Appliquer le ciblage et créer une nouvelle version"}
              </Button>
              {generation && (
                <div className="grid grid-cols-2 gap-3">
                  <div className="rounded-md border p-3"><p className="text-xs text-muted-foreground">Avant</p><p className="text-xl font-semibold">{generation.before_score}%</p></div>
                  <div className="rounded-md border border-success/30 bg-success/5 p-3"><p className="text-xs text-muted-foreground">Après</p><p className="text-xl font-semibold text-success">{generation.after_score}%</p></div>
                  <KeywordList title="Ajoutés avec preuves" values={generation.supported_keywords ?? []} />
                  <KeywordList title="En développement" values={generation.developing_keywords ?? []} muted />
                </div>
              )}
              {versions.length > 1 && (
                <div className="flex flex-wrap gap-1.5 border-t pt-3">
                  {versions.map((version: { id: string; version: number }) => (
                    <Button key={version.id} size="sm" variant={version.id === id ? "default" : "outline"} asChild>
                      <Link to="/resumes/$id" params={{ id: version.id }}>v{version.version}</Link>
                    </Button>
                  ))}
                </div>
              )}
              </div>
            </Card>
          )}
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Nom</Label>
              <Input value={name} onChange={(e) => setName(e.target.value)} />
            </div>
            <div>
              <Label>Template</Label>
              <Select value={template} onValueChange={(v) => setTemplate(v as typeof template)}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="modern">Modern</SelectItem>
                  <SelectItem value="minimal">Minimal</SelectItem>
                  <SelectItem value="ats">ATS Friendly</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <Card className="p-3">
            <h3 className="mb-3 text-xs font-semibold uppercase text-muted-foreground">
              Personnalisation du style
            </h3>
            <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
              <StyleSelect
                label="Couleur"
                value={content.style.accentColor}
                options={[
                  ["blue", "Bleu"], ["emerald", "Émeraude"], ["violet", "Violet"],
                  ["rose", "Rose"], ["slate", "Ardoise"],
                ]}
                onChange={(accentColor) =>
                  setContent({ ...content, style: { ...content.style, accentColor: accentColor as ResumeContent["style"]["accentColor"] } })
                }
              />
              <StyleSelect
                label="Police"
                value={content.style.font}
                options={[["sans", "Sans-serif"], ["serif", "Serif"], ["mono", "Monospace"]]}
                onChange={(font) =>
                  setContent({ ...content, style: { ...content.style, font: font as ResumeContent["style"]["font"] } })
                }
              />
              <StyleSelect
                label="Espacement"
                value={content.style.density}
                options={[["compact", "Compact"], ["balanced", "Équilibré"], ["spacious", "Aéré"]]}
                onChange={(density) =>
                  setContent({ ...content, style: { ...content.style, density: density as ResumeContent["style"]["density"] } })
                }
              />
              <StyleSelect
                label="Barre latérale"
                value={content.style.sidebar}
                options={[["dark", "Sombre"], ["accent", "Colorée"], ["light", "Grise"]]}
                onChange={(sidebar) =>
                  setContent({ ...content, style: { ...content.style, sidebar: sidebar as ResumeContent["style"]["sidebar"] } })
                }
              />
            </div>
          </Card>

          <Tabs defaultValue="content">
            <TabsList>
              <TabsTrigger value="content">Contenu</TabsTrigger>
              <TabsTrigger value="ats">ATS</TabsTrigger>
              <TabsTrigger value="trace">Traçabilité IA</TabsTrigger>
            </TabsList>

            <TabsContent value="ats" className="mt-4">
              <AtsPanel resumeId={id} offerId={data.offer_id ?? undefined} />
            </TabsContent>

            <TabsContent value="content" className="space-y-6 mt-4">
              <Section title="En-tête">
                <div className="grid grid-cols-2 gap-3">
                  <Field
                    label="Nom complet"
                    value={content.header.name}
                    onChange={(v) =>
                      setContent({ ...content, header: { ...content.header, name: v } })
                    }
                  />
                  <Field
                    label="Titre"
                    value={content.header.title}
                    onChange={(v) =>
                      setContent({ ...content, header: { ...content.header, title: v } })
                    }
                  />
                  <Field
                    label="Email"
                    value={content.header.email}
                    onChange={(v) =>
                      setContent({ ...content, header: { ...content.header, email: v } })
                    }
                  />
                  <Field
                    label="Téléphone"
                    value={content.header.phone}
                    onChange={(v) =>
                      setContent({ ...content, header: { ...content.header, phone: v } })
                    }
                  />
                  <Field
                    label="Localisation"
                    value={content.header.location}
                    onChange={(v) =>
                      setContent({ ...content, header: { ...content.header, location: v } })
                    }
                  />
                </div>
                <div>
                  <Label className="text-xs">Liens (un par ligne : libellé | URL)</Label>
                  <Textarea
                    rows={3}
                    value={content.header.links.map((link) => `${link.label} | ${link.url}`).join("\n")}
                    onChange={(event) =>
                      setContent({
                        ...content,
                        header: {
                          ...content.header,
                          links: event.target.value
                            .split("\n")
                            .map((line) => {
                              const [label, ...urlParts] = line.split("|");
                              return { label: label.trim(), url: urlParts.join("|").trim() };
                            })
                            .filter((link) => link.label && link.url),
                        },
                      })
                    }
                  />
                </div>
              </Section>

              <Section title="Résumé">
                <Textarea
                  rows={4}
                  value={content.summary}
                  onChange={(e) => setContent({ ...content, summary: e.target.value })}
                />
              </Section>

              <Section title="Compétences (une par ligne)">
                <Textarea
                  rows={5}
                  value={content.skills.join("\n")}
                  onChange={(e) =>
                    setContent({
                      ...content,
                      skills: e.target.value
                        .split("\n")
                        .map((s) => s.trim())
                        .filter(Boolean),
                    })
                  }
                />
              </Section>

              <Section title="Langues (une par ligne)">
                <Textarea
                  rows={3}
                  value={content.languages.join("\n")}
                  onChange={(e) =>
                    setContent({
                      ...content,
                      languages: e.target.value
                        .split("\n")
                        .map((s) => s.trim())
                        .filter(Boolean),
                    })
                  }
                />
              </Section>

              <Section title="Certifications (une par ligne)">
                <Textarea
                  rows={3}
                  value={content.certifications.join("\n")}
                  onChange={(e) =>
                    setContent({
                      ...content,
                      certifications: e.target.value
                        .split("\n")
                        .map((s) => s.trim())
                        .filter(Boolean),
                    })
                  }
                />
              </Section>

              <Section title="Expériences">
                {content.experiences.map((exp, i) => (
                  <Card key={i} className="p-3 space-y-2">
                    <div className="flex justify-end">
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() =>
                          setContent({
                            ...content,
                            experiences: content.experiences.filter((_, index) => index !== i),
                          })
                        }
                      >
                        <Trash2 className="h-4 w-4 mr-1" /> Supprimer
                      </Button>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <Field
                        label="Poste"
                        value={exp.role}
                        onChange={(v) => {
                          const arr = [...content.experiences];
                          arr[i] = { ...arr[i], role: v };
                          setContent({ ...content, experiences: arr });
                        }}
                      />
                      <Field
                        label="Entreprise"
                        value={exp.company}
                        onChange={(v) => {
                          const arr = [...content.experiences];
                          arr[i] = { ...arr[i], company: v };
                          setContent({ ...content, experiences: arr });
                        }}
                      />
                      <Field
                        label="Début"
                        value={exp.start}
                        onChange={(v) => {
                          const arr = [...content.experiences];
                          arr[i] = { ...arr[i], start: v };
                          setContent({ ...content, experiences: arr });
                        }}
                      />
                      <Field
                        label="Fin"
                        value={exp.end}
                        onChange={(v) => {
                          const arr = [...content.experiences];
                          arr[i] = { ...arr[i], end: v };
                          setContent({ ...content, experiences: arr });
                        }}
                      />
                      <Field
                        label="Localisation"
                        value={exp.location}
                        onChange={(v) => {
                          const arr = [...content.experiences];
                          arr[i] = { ...arr[i], location: v };
                          setContent({ ...content, experiences: arr });
                        }}
                      />
                    </div>
                    <div>
                      <Label className="text-xs">Bullets (une par ligne)</Label>
                      <Textarea
                        rows={Math.max(3, exp.bullets.length)}
                        value={exp.bullets.map((b) => b.text).join("\n")}
                        onChange={(e) => {
                          const arr = [...content.experiences];
                          arr[i] = {
                            ...arr[i],
                            bullets: e.target.value
                              .split("\n")
                              .filter(Boolean)
                              .map((t) => ({ text: t })),
                          };
                          setContent({ ...content, experiences: arr });
                        }}
                      />
                    </div>
                  </Card>
                ))}
                <Button
                  type="button"
                  variant="outline"
                  onClick={() =>
                    setContent({
                      ...content,
                      experiences: [
                        ...content.experiences,
                        { company: "", role: "", location: "", start: "", end: "", bullets: [] },
                      ],
                    })
                  }
                >
                  <Plus className="h-4 w-4 mr-1" /> Ajouter une expérience
                </Button>
              </Section>

              <Section title="Projets">
                {content.projects.map((p, i) => (
                  <Card key={i} className="p-3 space-y-2">
                    <div className="flex justify-end">
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() =>
                          setContent({
                            ...content,
                            projects: content.projects.filter((_, index) => index !== i),
                          })
                        }
                      >
                        <Trash2 className="h-4 w-4 mr-1" /> Supprimer
                      </Button>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <Field
                        label="Nom"
                        value={p.name}
                        onChange={(v) => {
                          const arr = [...content.projects];
                          arr[i] = { ...arr[i], name: v };
                          setContent({ ...content, projects: arr });
                        }}
                      />
                      <Field
                        label="Lien"
                        value={p.link}
                        onChange={(v) => {
                          const arr = [...content.projects];
                          arr[i] = { ...arr[i], link: v };
                          setContent({ ...content, projects: arr });
                        }}
                      />
                    </div>
                    <Field
                      label="Tech (virgules)"
                      value={p.tech.join(", ")}
                      onChange={(v) => {
                        const arr = [...content.projects];
                        arr[i] = {
                          ...arr[i],
                          tech: v
                            .split(",")
                            .map((s) => s.trim())
                            .filter(Boolean),
                        };
                        setContent({ ...content, projects: arr });
                      }}
                    />
                    <div>
                      <Label className="text-xs">Bullets</Label>
                      <Textarea
                        rows={Math.max(2, p.bullets.length)}
                        value={p.bullets.map((b) => b.text).join("\n")}
                        onChange={(e) => {
                          const arr = [...content.projects];
                          arr[i] = {
                            ...arr[i],
                            bullets: e.target.value
                              .split("\n")
                              .filter(Boolean)
                              .map((t) => ({ text: t })),
                          };
                          setContent({ ...content, projects: arr });
                        }}
                      />
                    </div>
                  </Card>
                ))}
                <Button
                  type="button"
                  variant="outline"
                  onClick={() =>
                    setContent({
                      ...content,
                      projects: [
                        ...content.projects,
                        { name: "", link: "", tech: [], bullets: [] },
                      ],
                    })
                  }
                >
                  <Plus className="h-4 w-4 mr-1" /> Ajouter un projet
                </Button>
              </Section>

              <Section title="Formation">
                {content.education.map((education, i) => (
                  <Card key={i} className="p-3 space-y-2">
                    <div className="flex justify-end">
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() =>
                          setContent({
                            ...content,
                            education: content.education.filter((_, index) => index !== i),
                          })
                        }
                      >
                        <Trash2 className="h-4 w-4 mr-1" /> Supprimer
                      </Button>
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      {(["school", "degree", "field", "start", "end"] as const).map((key) => (
                        <Field
                          key={key}
                          label={
                            {
                              school: "École",
                              degree: "Diplôme",
                              field: "Domaine",
                              start: "Début",
                              end: "Fin",
                            }[key]
                          }
                          value={education[key]}
                          onChange={(value) => {
                            const next = [...content.education];
                            next[i] = { ...next[i], [key]: value };
                            setContent({ ...content, education: next });
                          }}
                        />
                      ))}
                    </div>
                  </Card>
                ))}
                <Button
                  type="button"
                  variant="outline"
                  onClick={() =>
                    setContent({
                      ...content,
                      education: [
                        ...content.education,
                        { school: "", degree: "", field: "", start: "", end: "" },
                      ],
                    })
                  }
                >
                  <Plus className="h-4 w-4 mr-1" /> Ajouter une formation
                </Button>
              </Section>
            </TabsContent>

            <TabsContent value="trace" className="mt-4 space-y-2">
              <p className="text-xs text-muted-foreground">
                Chaque choix de l'IA est justifié et rattaché à une source du Master Profile.
              </p>
              {traceability.length === 0 ? (
                <p className="text-sm text-muted-foreground">Aucune traçabilité disponible.</p>
              ) : (
                traceability.map((t, i) => (
                  <Card key={i} className="p-3">
                    <div className="flex items-center gap-2">
                      <Badge variant="outline" className="text-[10px]">
                        {t.section}
                      </Badge>
                      <span className="text-xs text-muted-foreground">← {t.source}</span>
                    </div>
                    {t.bullet && <p className="mt-1.5 text-sm">"{t.bullet}"</p>}
                    <p className="mt-1 text-xs text-muted-foreground">{t.reason}</p>
                  </Card>
                ))
              )}
            </TabsContent>
          </Tabs>
        </div>

        {/* RIGHT — PDF Preview */}
        <div className="bg-muted/30 overflow-hidden min-h-[70vh] lg:min-h-0">
          <Suspense
            fallback={
              <div className="h-full flex items-center justify-center text-sm text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin mr-2" /> Chargement du moteur PDF…
              </div>
            }
          >
            <PdfPreview content={content} template={template} fileName={`${name || "CV"}.pdf`} />
          </Suspense>
        </div>
      </div>
    </div>
  );
}

function KeywordList({ title, values, muted = false }: { title: string; values: string[]; muted?: boolean }) {
  return (
    <div className="col-span-2">
      <p className="mb-1 text-xs text-muted-foreground">{title}</p>
      <div className="flex flex-wrap gap-1">
        {values.length ? values.map((value) => <Badge key={value} variant={muted ? "outline" : "secondary"}>{value}</Badge>) : <span className="text-xs text-muted-foreground">Aucun</span>}
      </div>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="space-y-2">
      <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
        {title}
      </h3>
      {children}
    </div>
  );
}

function Field({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <div>
      <Label className="text-xs">{label}</Label>
      <Input value={value ?? ""} onChange={(e) => onChange(e.target.value)} />
    </div>
  );
}

function StyleSelect({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: string[][];
  onChange: (value: string) => void;
}) {
  return (
    <div>
      <Label className="text-xs">{label}</Label>
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger><SelectValue /></SelectTrigger>
        <SelectContent>
          {options.map(([optionValue, optionLabel]) => (
            <SelectItem key={optionValue} value={optionValue}>{optionLabel}</SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}
