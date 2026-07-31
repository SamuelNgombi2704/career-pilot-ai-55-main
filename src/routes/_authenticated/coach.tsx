import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { PageHeader } from "@/components/page-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/empty-state";
import { Compass, Loader2, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { generateCareerAdvice } from "@/lib/career-coach.functions";

export const Route = createFileRoute("/_authenticated/coach")({
  head: () => ({ meta: [{ title: "Coach Carrière — CareerOS" }] }),
  component: CoachPage,
});

function CoachPage() {
  const qc = useQueryClient();
  const { data: advice, isLoading } = useQuery({
    queryKey: ["career-advice"],
    queryFn: async () => {
      const { data } = await supabase.from("career_advice").select("*").maybeSingle();
      return data;
    },
  });

  const gen = useMutation({
    mutationFn: () => generateCareerAdvice(),
    onSuccess: () => { toast.success("Conseils générés"); qc.invalidateQueries({ queryKey: ["career-advice"] }); },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <div>
      <PageHeader
        title="Coach Carrière"
        subtitle="Recommandations basées sur votre profil et les offres visées — chaque conseil est justifié."
        actions={
          <Button size="sm" onClick={() => gen.mutate()} disabled={gen.isPending}>
            {gen.isPending ? <Loader2 className="h-4 w-4 mr-1 animate-spin" /> : <Sparkles className="h-4 w-4 mr-1" />}
            {advice ? "Regénérer" : "Générer"}
          </Button>
        }
      />
      <div className="p-6">
        {isLoading ? (
          <Loader2 className="h-4 w-4 animate-spin" />
        ) : !advice ? (
          <EmptyState icon={Compass} title="Aucun conseil encore" description="Lancez le coach pour obtenir un plan personnalisé (compétences, projets, certifications, roadmap)." />
        ) : (
          <div className="grid gap-4 md:grid-cols-2">
            <Card className="p-4">
              <h3 className="font-medium mb-2">Compétences à développer</h3>
              <ul className="space-y-2">
                {(advice.skills_to_learn as { skill: string; why: string; priority: string }[]).map((s, i) => (
                  <li key={i} className="text-sm">
                    <div className="flex items-center gap-2">
                      <b>{s.skill}</b>
                      <Badge variant={s.priority === "high" ? "default" : "outline"} className="text-[10px]">{s.priority}</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">{s.why}</p>
                  </li>
                ))}
              </ul>
            </Card>
            <Card className="p-4">
              <h3 className="font-medium mb-2">Technologies à explorer</h3>
              <ul className="space-y-1.5 text-sm">
                {(advice.technologies as { tech: string; why: string }[]).map((t, i) => (
                  <li key={i}><b>{t.tech}</b> — <span className="text-muted-foreground">{t.why}</span></li>
                ))}
              </ul>
            </Card>
            <Card className="p-4">
              <h3 className="font-medium mb-2">Certifications</h3>
              <ul className="space-y-1.5 text-sm">
                {(advice.certifications as { name: string; why: string }[]).map((c, i) => (
                  <li key={i}><b>{c.name}</b> — <span className="text-muted-foreground">{c.why}</span></li>
                ))}
              </ul>
            </Card>
            <Card className="p-4">
              <h3 className="font-medium mb-2">Idées de projets</h3>
              <ul className="space-y-2 text-sm">
                {(advice.projects as { idea: string; why: string; tech: string[] }[]).map((p, i) => (
                  <li key={i}>
                    <div><b>{p.idea}</b></div>
                    <p className="text-xs text-muted-foreground">{p.why}</p>
                    <div className="mt-1 flex flex-wrap gap-1">
                      {p.tech.map((t, j) => <Badge key={j} variant="outline" className="text-[10px]">{t}</Badge>)}
                    </div>
                  </li>
                ))}
              </ul>
            </Card>
            <Card className="p-4">
              <h3 className="font-medium mb-2">Portfolio & GitHub</h3>
              <ul className="space-y-1.5 text-sm">
                {(advice.portfolio as { improvement: string; why: string }[]).map((p, i) => (
                  <li key={i}><b>{p.improvement}</b> — <span className="text-muted-foreground">{p.why}</span></li>
                ))}
                {(advice.github as { action: string; why: string }[]).map((g, i) => (
                  <li key={`g${i}`}>GitHub — <b>{g.action}</b> <span className="text-muted-foreground">({g.why})</span></li>
                ))}
              </ul>
            </Card>
            <Card className="p-4">
              <h3 className="font-medium mb-2">LinkedIn & Réseau</h3>
              <ul className="space-y-1.5 text-sm">
                {(advice.linkedin as { action: string; why: string }[]).map((l, i) => (
                  <li key={i}><b>{l.action}</b> — <span className="text-muted-foreground">{l.why}</span></li>
                ))}
                {(advice.networking as { action: string; why: string }[]).map((n, i) => (
                  <li key={`n${i}`}><b>{n.action}</b> — <span className="text-muted-foreground">{n.why}</span></li>
                ))}
              </ul>
            </Card>
            <Card className="p-4 md:col-span-2">
              <h3 className="font-medium mb-2">Roadmap</h3>
              <div className="grid gap-3 md:grid-cols-3">
                {(advice.roadmap as { horizon: string; focus: string; outcomes: string[] }[]).map((r, i) => (
                  <div key={i} className="rounded-md border border-border p-3">
                    <div className="text-xs font-semibold text-primary">{r.horizon}</div>
                    <p className="text-sm mt-1">{r.focus}</p>
                    <ul className="mt-2 list-disc pl-4 text-xs text-muted-foreground space-y-0.5">
                      {r.outcomes.map((o, j) => <li key={j}>{o}</li>)}
                    </ul>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        )}
      </div>
    </div>
  );
}
