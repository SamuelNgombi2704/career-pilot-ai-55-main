import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { PageHeader } from "@/components/page-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/empty-state";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Mail, Loader2, Plus, Sparkles, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { composeCoverLetter } from "@/lib/cover-letters.functions";
import { COVER_TONES, COVER_TEMPLATES } from "@/lib/cover-letter-schema";

export const Route = createFileRoute("/_authenticated/cover-letters/")({
  head: () => ({ meta: [{ title: "Lettres — CareerOS" }] }),
  component: CoverLettersPage,
});

function CoverLettersPage() {
  const qc = useQueryClient();
  const { data: letters = [], isLoading } = useQuery({
    queryKey: ["cover-letters"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("cover_letters")
        .select("id, name, template, tone, updated_at, offer_id, job_offers(title, company)")
        .order("updated_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const del = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("cover_letters").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Lettre supprimée");
      qc.invalidateQueries({ queryKey: ["cover-letters"] });
    },
  });

  return (
    <div>
      <PageHeader
        title="Lettres de motivation"
        subtitle="Chaque lettre est composée depuis votre Master Profile — jamais inventée."
        actions={<NewCoverLetterDialog />}
      />
      <div className="p-6">
        {isLoading ? (
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" /> Chargement…
          </div>
        ) : letters.length === 0 ? (
          <EmptyState
            icon={Mail}
            title="Aucune lettre encore"
            description="Générez votre première lettre depuis les preuves de votre Master Profile."
          />
        ) : (
          <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
            {letters.map((l) => (
              <Card key={l.id} className="p-4 hover:border-primary/40 transition-colors group">
                <div className="flex items-start justify-between gap-2">
                  <Link to="/cover-letters/$id" params={{ id: l.id }} className="min-w-0 flex-1">
                    <h3 className="font-medium truncate">{l.name}</h3>
                    <div className="mt-1 flex items-center gap-1.5 flex-wrap">
                      <Badge variant="outline" className="text-[10px]">{l.template}</Badge>
                      <Badge variant="outline" className="text-[10px]">{l.tone}</Badge>
                    </div>
                    {l.job_offers ? (
                      <p className="mt-2 text-xs text-muted-foreground truncate">
                        {l.job_offers.title} — {l.job_offers.company}
                      </p>
                    ) : (
                      <p className="mt-2 text-xs text-muted-foreground">Candidature spontanée</p>
                    )}
                  </Link>
                  <button
                    onClick={() => confirm("Supprimer cette lettre ?") && del.mutate(l.id)}
                    className="opacity-0 group-hover:opacity-100 text-muted-foreground hover:text-destructive"
                    aria-label="Supprimer"
                  >
                    <Trash2 className="h-4 w-4" />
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

function NewCoverLetterDialog() {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [offerId, setOfferId] = useState("none");
  const [template, setTemplate] = useState("modern");
  const [tone, setTone] = useState("professional");

  const { data: offers = [] } = useQuery({
    queryKey: ["offers-brief"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("job_offers")
        .select("id, title, company")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
    enabled: open,
  });

  const compose = useMutation({
    mutationFn: () =>
      composeCoverLetter({
        data: {
          name: name || "Lettre",
          offer_id: offerId === "none" ? undefined : offerId,
          template: template as "modern" | "classic" | "minimal",
          tone: tone as (typeof COVER_TONES)[number]["value"],
          language: "fr",
        },
      }),
    onSuccess: (res) => {
      toast.success("Lettre générée");
      qc.invalidateQueries({ queryKey: ["cover-letters"] });
      setOpen(false);
      window.location.href = `/cover-letters/${res.id}`;
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm"><Plus className="h-4 w-4 mr-1" /> Nouvelle lettre</Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader><DialogTitle>Nouvelle lettre</DialogTitle></DialogHeader>
        <div className="space-y-4">
          <div>
            <Label>Nom</Label>
            <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="Lettre — Poste X" />
          </div>
          <div>
            <Label>Offre ciblée</Label>
            <Select value={offerId} onValueChange={setOfferId}>
              <SelectTrigger><SelectValue placeholder="Candidature spontanée" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="none">Candidature spontanée</SelectItem>
                {offers.map((o) => (
                  <SelectItem key={o.id} value={o.id}>{o.title} — {o.company}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <Label>Template</Label>
              <Select value={template} onValueChange={setTemplate}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {COVER_TEMPLATES.map((t) => <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Ton</Label>
              <Select value={tone} onValueChange={setTone}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {COVER_TONES.map((t) => <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </div>
          <Button onClick={() => compose.mutate()} disabled={compose.isPending} className="w-full">
            {compose.isPending ? (
              <><Loader2 className="h-4 w-4 mr-2 animate-spin" /> Génération…</>
            ) : (
              <><Sparkles className="h-4 w-4 mr-2" /> Générer depuis mon profil</>
            )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
