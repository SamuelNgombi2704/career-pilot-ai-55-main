import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { PageHeader } from "@/components/page-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { composeResume } from "@/lib/resumes.functions";
import {
  ArrowLeft,
  Building2,
  MapPin,
  Loader2,
  Sparkles,
  ExternalLink,
  CheckCircle2,
  AlertTriangle,
  Target,
  GraduationCap,
  Languages,
  Wrench,
  Heart,
  Trash2,
  Plus,
} from "lucide-react";
import { toast } from "sonner";
import { useState } from "react";

export const Route = createFileRoute("/_authenticated/offers/$id")({
  head: () => ({ meta: [{ title: "Rapport d'offre — CareerOS" }] }),
  component: OfferDetail,
});

type MatchDetails = {
  overall?: number;
  technical?: number;
  experience?: number;
  education?: number;
  soft?: number;
  strengths?: string[];
  weaknesses?: string[];
  missing_skills?: string[];
  reasoning?: string;
};

function OfferDetail() {
  const { id } = Route.useParams();
  const qc = useQueryClient();
  const [creating, setCreating] = useState(false);

  const { data: offer, isLoading } = useQuery({
    queryKey: ["offer-detail", id],
    queryFn: async () => {
      const { data, error } = await supabase.from("job_offers").select("*").eq("id", id).single();
      if (error) throw error;
      return data;
    },
  });

  const del = useMutation({
    mutationFn: async () => {
      const { error } = await supabase.from("job_offers").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Offre supprimée");
      qc.invalidateQueries({ queryKey: ["offers-list"] });
      window.location.href = "/offers";
    },
  });

  async function createApplication() {
    setCreating(true);
    const { data: user } = await supabase.auth.getUser();
    if (!user.user) {
      setCreating(false);
      return;
    }
    const { data: app, error } = await supabase
      .from("applications")
      .insert({ user_id: user.user.id, offer_id: id, status: "to_prepare" })
      .select("id")
      .single();
    setCreating(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success("Candidature créée");
    window.location.href = `/applications/${app!.id}`;
  }

  if (isLoading || !offer) {
    return (
      <div>
        <PageHeader title="Chargement…" />
        <div className="p-6 flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" /> Chargement du rapport…
        </div>
      </div>
    );
  }

  const md = (offer.match_details ?? {}) as MatchDetails;
  const score = offer.match_score ?? md.overall ?? 0;

  return (
    <div>
      <PageHeader
        title={offer.title}
        subtitle={`${offer.company}${offer.location ? " · " + offer.location : ""}`}
        actions={
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" asChild>
              <Link to="/offers"><ArrowLeft className="h-4 w-4 mr-1" /> Retour</Link>
            </Button>
            {offer.source_url && (
              <Button variant="outline" size="sm" asChild>
                <a href={offer.source_url} target="_blank" rel="noreferrer">
                  <ExternalLink className="h-4 w-4 mr-1" /> Voir l'offre
                </a>
              </Button>
            )}
            <TailoredResumeAction offerId={id} offerTitle={offer.title} company={offer.company} />
            <Button size="sm" onClick={createApplication} disabled={creating}>
              {creating ? <Loader2 className="h-4 w-4 mr-1 animate-spin" /> : <Plus className="h-4 w-4 mr-1" />}
              Candidater
            </Button>
            <Button variant="ghost" size="sm" onClick={() => del.mutate()} className="text-destructive hover:text-destructive">
              <Trash2 className="h-4 w-4" />
            </Button>
          </div>
        }
      />

      <div className="p-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px]">
        {/* LEFT — Full report */}
        <div className="space-y-6 min-w-0">
          {/* Synthesis header */}
          <Card className="p-6 warm-shadow">
            <div className="flex items-start gap-6">
              <ScoreDial score={score} />
              <div className="flex-1 min-w-0 space-y-3">
                <div>
                  <div className="text-xs uppercase tracking-wider text-muted-foreground">Rapport de compatibilité IA</div>
                  <h2 className="mt-1 text-lg font-semibold">Synthèse</h2>
                </div>
                {md.reasoning ? (
                  <p className="text-sm leading-relaxed text-foreground/80">{md.reasoning}</p>
                ) : (
                  <p className="text-sm text-muted-foreground">Aucune synthèse détaillée disponible.</p>
                )}

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
                  <ScoreBar label="Technique" value={md.technical} />
                  <ScoreBar label="Expérience" value={md.experience} />
                  <ScoreBar label="Formation" value={md.education} />
                  <ScoreBar label="Soft skills" value={md.soft} />
                </div>
              </div>
            </div>
          </Card>

          {/* Strengths & weaknesses */}
          <div className="grid md:grid-cols-2 gap-4">
            <Card className="p-5">
              <div className="flex items-center gap-2 mb-3">
                <CheckCircle2 className="h-4 w-4 text-success" />
                <h3 className="font-medium">Points forts</h3>
              </div>
              <ul className="space-y-1.5 text-sm">
                {(md.strengths ?? []).length === 0 && (
                  <li className="text-muted-foreground">—</li>
                )}
                {(md.strengths ?? []).map((s, i) => (
                  <li key={i} className="flex gap-2">
                    <span className="text-success mt-1">•</span>
                    <span>{s}</span>
                  </li>
                ))}
              </ul>
            </Card>
            <Card className="p-5">
              <div className="flex items-center gap-2 mb-3">
                <AlertTriangle className="h-4 w-4 text-warning" />
                <h3 className="font-medium">Points à travailler</h3>
              </div>
              <ul className="space-y-1.5 text-sm">
                {(md.weaknesses ?? []).length === 0 && (
                  <li className="text-muted-foreground">—</li>
                )}
                {(md.weaknesses ?? []).map((s, i) => (
                  <li key={i} className="flex gap-2">
                    <span className="text-warning mt-1">•</span>
                    <span>{s}</span>
                  </li>
                ))}
              </ul>
            </Card>
          </div>

          {/* Missing skills */}
          {(md.missing_skills ?? []).length > 0 && (
            <Card className="p-5">
              <div className="flex items-center gap-2 mb-3">
                <Target className="h-4 w-4 text-primary" />
                <h3 className="font-medium">Compétences manquantes prioritaires</h3>
              </div>
              <div className="flex flex-wrap gap-1.5">
                {md.missing_skills!.map((s) => (
                  <Badge key={s} variant="outline" className="border-primary/40 text-primary">
                    {s}
                  </Badge>
                ))}
              </div>
            </Card>
          )}

          {/* Responsibilities */}
          {(offer.responsibilities ?? []).length > 0 && (
            <Card className="p-5">
              <h3 className="font-medium mb-3">Responsabilités clés</h3>
              <ul className="space-y-2 text-sm">
                {offer.responsibilities!.map((r, i) => (
                  <li key={i} className="flex gap-2">
                    <span className="text-primary mt-1">→</span>
                    <span className="text-foreground/85">{r}</span>
                  </li>
                ))}
              </ul>
            </Card>
          )}

          {/* Raw offer */}
          {offer.raw_content && (
            <Card className="p-5">
              <h3 className="font-medium mb-3">Contenu brut de l'offre</h3>
              <pre className="text-xs whitespace-pre-wrap font-sans text-foreground/75 max-h-96 overflow-auto">
                {offer.raw_content}
              </pre>
            </Card>
          )}
        </div>

        {/* RIGHT — Metadata rail */}
        <div className="space-y-4">
          <Card className="p-5 space-y-3">
            <div className="flex items-center gap-2 text-sm">
              <Building2 className="h-4 w-4 text-muted-foreground" />
              <span className="font-medium">{offer.company}</span>
            </div>
            {offer.location && (
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <MapPin className="h-4 w-4" />
                <span>{offer.location}</span>
              </div>
            )}
            {offer.seniority && (
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Sparkles className="h-4 w-4" />
                <span>Séniorité : {offer.seniority}</span>
              </div>
            )}
            {offer.degree && (
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <GraduationCap className="h-4 w-4" />
                <span>{offer.degree}</span>
              </div>
            )}
          </Card>

          <ChipsCard icon={<Wrench className="h-4 w-4" />} title="Technologies" items={offer.technologies ?? []} tone="primary" />
          <ChipsCard icon={<Target className="h-4 w-4" />} title="Compétences requises" items={offer.required_skills ?? []} tone="primary" />
          <ChipsCard icon={<Sparkles className="h-4 w-4" />} title="Compétences appréciées" items={offer.optional_skills ?? []} tone="muted" />
          <ChipsCard icon={<Heart className="h-4 w-4" />} title="Soft skills" items={offer.soft_skills ?? []} tone="muted" />
          <ChipsCard icon={<Languages className="h-4 w-4" />} title="Langues" items={offer.languages ?? []} tone="muted" />
        </div>
      </div>
    </div>
  );
}

function TailoredResumeAction({
  offerId,
  offerTitle,
  company,
}: {
  offerId: string;
  offerTitle: string;
  company: string;
}) {
  const [open, setOpen] = useState(false);
  const [strategy, setStrategy] = useState<"conservative" | "balanced" | "aggressive">("balanced");
  const generate = useMutation({
    mutationFn: () =>
      composeResume({
        data: {
          offer_id: offerId,
          name: `${offerTitle} - ${company}`,
          template: "ats",
          language: "fr",
          strategy,
        },
      }),
    onSuccess: ({ id, analysis }) => {
      toast.success(`CV généré : couverture ATS ${analysis.beforeScore}% → ${analysis.afterScore}%`);
      setOpen(false);
      window.location.href = `/resumes/${id}`;
    },
    onError: (error: Error) => toast.error(error.message),
  });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" variant="outline">
          <Sparkles className="mr-1 h-4 w-4" /> Générer le CV ciblé
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader><DialogTitle>Générer un CV pour cette offre</DialogTitle></DialogHeader>
        <div className="space-y-4">
          <div className="space-y-1.5">
            <Label>Niveau de ciblage</Label>
            <Select value={strategy} onValueChange={(value) => setStrategy(value as typeof strategy)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="conservative">Conservateur - preuves uniquement</SelectItem>
                <SelectItem value="balanced">Équilibré - 3 compétences en développement</SelectItem>
                <SelectItem value="aggressive">Agressif - 6 mots-clés prioritaires</SelectItem>
              </SelectContent>
            </Select>
            <p className="text-xs text-muted-foreground">
              Les compétences absentes restent explicitement qualifiées comme étant en cours d'acquisition.
            </p>
          </div>
          <Button className="w-full" onClick={() => generate.mutate()} disabled={generate.isPending}>
            {generate.isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Sparkles className="mr-2 h-4 w-4" />}
            Générer et comparer l'ATS
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

function ScoreDial({ score }: { score: number }) {
  const radius = 42;
  const c = 2 * Math.PI * radius;
  const pct = Math.max(0, Math.min(100, score));
  const dash = (pct / 100) * c;
  const tone = pct >= 80 ? "text-success" : pct >= 60 ? "text-primary" : "text-warning";
  return (
    <div className="relative shrink-0">
      <svg width="112" height="112" viewBox="0 0 112 112" className="-rotate-90">
        <circle cx="56" cy="56" r={radius} className="fill-none stroke-border" strokeWidth="8" />
        <circle
          cx="56"
          cy="56"
          r={radius}
          className={`fill-none ${tone}`}
          strokeWidth="8"
          strokeLinecap="round"
          stroke="currentColor"
          strokeDasharray={`${dash} ${c}`}
          style={{ transition: "stroke-dasharray 600ms ease" }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className={`text-2xl font-semibold ${tone}`}>{pct}%</span>
        <span className="text-[10px] uppercase tracking-wider text-muted-foreground">Match</span>
      </div>
    </div>
  );
}

function ScoreBar({ label, value }: { label: string; value?: number }) {
  const v = Math.max(0, Math.min(100, value ?? 0));
  return (
    <div>
      <div className="flex items-center justify-between text-[11px] mb-1">
        <span className="text-muted-foreground">{label}</span>
        <span className="font-medium">{v}%</span>
      </div>
      <Progress value={v} className="h-1.5" />
    </div>
  );
}

function ChipsCard({
  icon,
  title,
  items,
  tone,
}: {
  icon: React.ReactNode;
  title: string;
  items: string[];
  tone: "primary" | "muted";
}) {
  if (!items.length) return null;
  return (
    <Card className="p-4">
      <div className="flex items-center gap-2 mb-2 text-sm">
        <span className="text-muted-foreground">{icon}</span>
        <span className="font-medium">{title}</span>
      </div>
      <div className="flex flex-wrap gap-1.5">
        {items.map((t) => (
          <Badge
            key={t}
            variant="outline"
            className={
              tone === "primary"
                ? "border-primary/30 bg-primary/5 text-primary"
                : "border-border bg-muted text-foreground/80"
            }
          >
            {t}
          </Badge>
        ))}
      </div>
    </Card>
  );
}
