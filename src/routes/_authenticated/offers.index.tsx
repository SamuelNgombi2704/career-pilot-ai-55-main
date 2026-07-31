import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { PageHeader } from "@/components/page-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Loader2, Plus, Sparkles, Trash2, Building2, ClipboardPaste } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { analyzeOffer } from "@/lib/offers.functions";

export const Route = createFileRoute("/_authenticated/offers/")({
  head: () => ({ meta: [{ title: "Offres — CareerOS" }] }),
  component: OffersPage,
});

function OffersPage() {
  const qc = useQueryClient();
  const { data: offers = [], isLoading } = useQuery({
    queryKey: ["offers-list"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("job_offers")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const del = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("job_offers").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Offre supprimée");
      qc.invalidateQueries({ queryKey: ["offers-list"] });
    },
  });

  return (
    <div>
      <PageHeader
        title="Offres"
        subtitle="Importez, analysez et évaluez la compatibilité de chaque offre."
        actions={<NewOfferDialog />}
      />

      <div className="p-6">
        {isLoading ? (
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" /> Chargement…
          </div>
        ) : offers.length === 0 ? (
          <Card className="p-10 text-center">
            <h3 className="font-medium">Aucune offre pour le moment</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              Collez le contenu d'une offre pour l'analyser avec l'IA.
            </p>
          </Card>
        ) : (
          <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
            {offers.map((o) => (
              <Card key={o.id} className="p-4 hover:border-primary/40 hover:shadow-md transition-all group">
                <Link to="/offers/$id" params={{ id: o.id }} className="block">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                        <Building2 className="h-3 w-3" />
                        <span className="truncate">{o.company}</span>
                      </div>
                      <h3 className="mt-1 font-medium truncate group-hover:text-primary transition-colors">{o.title}</h3>
                      {o.location && (
                        <p className="text-xs text-muted-foreground truncate">{o.location}</p>
                      )}
                    </div>
                    <ScoreBadge score={o.match_score} />
                  </div>
                  <div className="mt-3 flex flex-wrap gap-1">
                    {(o.technologies ?? []).slice(0, 4).map((t) => (
                      <Badge key={t} variant="outline" className="text-[10px]">{t}</Badge>
                    ))}
                    {(o.technologies?.length ?? 0) > 4 && (
                      <span className="text-[10px] text-muted-foreground">
                        +{(o.technologies?.length ?? 0) - 4}
                      </span>
                    )}
                  </div>
                </Link>
                <div className="mt-4 flex items-center justify-between border-t border-border pt-3">
                  <CreateApplicationBtn offerId={o.id} />
                  <button
                    onClick={() => del.mutate(o.id)}
                    className="text-xs text-muted-foreground hover:text-destructive transition-colors"
                    aria-label="Supprimer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function ScoreBadge({ score }: { score: number | null }) {
  if (score == null) return <Badge variant="outline">—</Badge>;
  const color =
    score >= 80 ? "bg-success/20 text-success border-success/30"
    : score >= 60 ? "bg-primary/20 text-primary border-primary/30"
    : "bg-warning/20 text-warning border-warning/30";
  return (
    <div className={`shrink-0 rounded-md border px-2 py-1 text-xs font-semibold ${color}`}>
      {score}%
    </div>
  );
}

function CreateApplicationBtn({ offerId }: { offerId: string }) {
  const qc = useQueryClient();
  const [loading, setLoading] = useState(false);

  async function create() {
    setLoading(true);
    const { data: user } = await supabase.auth.getUser();
    if (!user.user) return;
    const { error } = await supabase.from("applications").insert({
      user_id: user.user.id,
      offer_id: offerId,
      status: "to_prepare",
    });
    setLoading(false);
    if (error) {
      toast.error(error.message);
      return;
    }
    toast.success("Candidature créée");
    qc.invalidateQueries({ queryKey: ["applications"] });
    qc.invalidateQueries({ queryKey: ["applications-full"] });
  }

  return (
    <Button size="sm" variant="ghost" onClick={create} disabled={loading}>
      {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Plus className="h-3.5 w-3.5 mr-1" />}
      Candidater
    </Button>
  );
}

function NewOfferDialog() {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [content, setContent] = useState("");
  const [url, setUrl] = useState("");
  const [loading, setLoading] = useState(false);

  async function importFromExtension() {
    try {
      const text = await navigator.clipboard.readText();
      const raw = text.startsWith("CAREEROS_JOB:") ? text.slice("CAREEROS_JOB:".length) : text;
      const payload = JSON.parse(raw) as { url?: string; content?: string };
      if (!payload.content || payload.content.length < 20) throw new Error("Payload incomplet");
      setUrl(payload.url ?? "");
      setContent(payload.content);
      toast.success("Offre récupérée depuis l'extension");
    } catch {
      toast.error("Aucune offre CareerOS valide dans le presse-papiers");
    }
  }

  async function handleAnalyze() {
    if (!content.trim()) {
      toast.error("Collez le contenu de l'offre");
      return;
    }
    setLoading(true);
    try {
      const result = await analyzeOffer({ data: { content, url } });
      const { data: user } = await supabase.auth.getUser();
      if (!user.user) throw new Error("Not signed in");
      const { error } = await supabase.from("job_offers").insert({
        user_id: user.user.id,
        company: result.company,
        title: result.title,
        location: result.location,
        source_url: url || null,
        raw_content: content,
        seniority: result.seniority,
        degree: result.degree,
        languages: result.languages,
        required_skills: result.required_skills,
        optional_skills: result.optional_skills,
        technologies: result.technologies,
        soft_skills: result.soft_skills,
        responsibilities: result.responsibilities,
        match_score: result.match_score,
        match_details: result.match_details,
      });
      if (error) throw error;
      toast.success(`Offre analysée — score ${result.match_score}%`);
      qc.invalidateQueries({ queryKey: ["offers-list"] });
      qc.invalidateQueries({ queryKey: ["offers"] });
      setOpen(false);
      setContent("");
      setUrl("");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Erreur d'analyse");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button>
          <Plus className="h-4 w-4 mr-2" /> Analyser une offre
        </Button>
      </DialogTrigger>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle>Analyser une nouvelle offre</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <Button type="button" variant="outline" className="w-full" onClick={importFromExtension}>
            <ClipboardPaste className="mr-2 h-4 w-4" /> Importer depuis l'extension
          </Button>
          <div className="space-y-1.5">
            <Label>URL (optionnel)</Label>
            <Input placeholder="https://…" value={url} onChange={(e) => setUrl(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label>Contenu de l'offre</Label>
            <Textarea
              rows={12}
              placeholder="Collez ici le texte complet de l'offre d'emploi…"
              value={content}
              onChange={(e) => setContent(e.target.value)}
            />
          </div>
          <div className="flex justify-end">
            <Button onClick={handleAnalyze} disabled={loading}>
              {loading ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Sparkles className="mr-2 h-4 w-4" />}
              Analyser avec l'IA
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
