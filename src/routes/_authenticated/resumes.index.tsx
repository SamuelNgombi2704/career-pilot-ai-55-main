import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { PageHeader } from "@/components/page-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { FileText, Loader2, Plus, Sparkles, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { composeResume } from "@/lib/resumes.functions";

export const Route = createFileRoute("/_authenticated/resumes/")({
  head: () => ({ meta: [{ title: "CV — CareerOS" }] }),
  component: ResumesPage,
});

function ResumesPage() {
  const qc = useQueryClient();
  const { data: resumes = [], isLoading } = useQuery({
    queryKey: ["resumes-list"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("resumes")
        .select("id, name, template, language, updated_at, offer_id, job_offers(title, company)")
        .order("updated_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const del = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("resumes").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("CV supprimé");
      qc.invalidateQueries({ queryKey: ["resumes-list"] });
    },
  });

  return (
    <div>
      <PageHeader
        title="Bibliothèque de CV"
        subtitle="Composez des CV adaptés à chaque offre — sans jamais éditer un PDF."
        actions={<NewResumeDialog />}
      />
      <div className="p-6">
        {isLoading ? (
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" /> Chargement…
          </div>
        ) : resumes.length === 0 ? (
          <Card className="p-10 text-center">
            <FileText className="h-8 w-8 mx-auto text-muted-foreground" />
            <h3 className="mt-3 font-medium">Aucun CV pour le moment</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              Composez votre premier CV — l'IA sélectionnera les expériences les plus pertinentes.
            </p>
          </Card>
        ) : (
          <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
            {resumes.map((r) => (
              <Card key={r.id} className="p-4 hover:border-primary/40 transition-colors group">
                <div className="flex items-start justify-between gap-2">
                  <Link
                    to="/resumes/$id"
                    params={{ id: r.id }}
                    className="min-w-0 flex-1"
                  >
                    <h3 className="font-medium truncate">{r.name}</h3>
                    <div className="mt-1 flex items-center gap-1.5 flex-wrap">
                      <Badge variant="outline" className="text-[10px]">{r.template}</Badge>
                      <Badge variant="outline" className="text-[10px]">{r.language}</Badge>
                    </div>
                    {r.job_offers ? (
                      <p className="mt-2 text-xs text-muted-foreground truncate">
                        {r.job_offers.title} — {r.job_offers.company}
                      </p>
                    ) : (
                      <p className="mt-2 text-xs text-muted-foreground">CV général</p>
                    )}
                  </Link>
                  <button
                    onClick={() => confirm("Supprimer ce CV ?") && del.mutate(r.id)}
                    className="opacity-0 group-hover:opacity-100 text-muted-foreground hover:text-destructive"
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

function NewResumeDialog() {
  const qc = useQueryClient();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [offerId, setOfferId] = useState<string>("none");
  const [template, setTemplate] = useState<"modern" | "minimal" | "ats">("modern");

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
    mutationFn: async () =>
      composeResume({
        data: {
          name: name || "CV",
          offer_id: offerId === "none" ? undefined : offerId,
          template,
          language: "fr",
        },
      }),
    onSuccess: (res) => {
      toast.success("CV généré");
      qc.invalidateQueries({ queryKey: ["resumes-list"] });
      setOpen(false);
      setName("");
      setOfferId("none");
      window.location.href = `/resumes/${res.id}`;
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm">
          <Plus className="h-4 w-4 mr-1" /> Composer un CV
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Nouveau CV</DialogTitle>
        </DialogHeader>
        <div className="space-y-4">
          <div>
            <Label>Nom du CV</Label>
            <Input value={name} onChange={(e) => setName(e.target.value)} placeholder="CV Backend Senior" />
          </div>
          <div>
            <Label>Offre ciblée (optionnel)</Label>
            <Select value={offerId} onValueChange={setOfferId}>
              <SelectTrigger>
                <SelectValue placeholder="Aucune — CV général" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="none">Aucune — CV général</SelectItem>
                {offers.map((o) => (
                  <SelectItem key={o.id} value={o.id}>
                    {o.title} — {o.company}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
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
          <Button
            onClick={() => compose.mutate()}
            disabled={compose.isPending}
            className="w-full"
          >
              {compose.isPending ? (
              <><Loader2 className="h-4 w-4 mr-2 animate-spin" /> Génération du CV…</>
            ) : (
              <><Sparkles className="h-4 w-4 mr-2" /> Générer depuis mon profil</>
            )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
