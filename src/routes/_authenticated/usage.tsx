import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { BrainCircuit, Coins, Loader2 } from "lucide-react";
import { PageHeader } from "@/components/page-header";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { supabase } from "@/integrations/supabase/client";

export const Route = createFileRoute("/_authenticated/usage")({
  head: () => ({ meta: [{ title: "Utilisation IA - CareerOS" }] }),
  component: UsagePage,
});

function UsagePage() {
  const { data, isLoading } = useQuery({
    queryKey: ["ai-usage"],
    queryFn: async () => {
      const db = supabase;
      const start = new Date();
      start.setDate(1);
      start.setHours(0, 0, 0, 0);
      const [{ data: events, error }, { data: auth }] = await Promise.all([
        db.from("ai_usage_events").select("*").gte("created_at", start.toISOString()).order("created_at", { ascending: false }),
        supabase.auth.getUser(),
      ]);
      if (error) throw error;
      const { data: profile } = auth.user
        ? await db.from("profiles").select("plan").eq("id", auth.user.id).maybeSingle()
        : { data: null };
      return { events: events ?? [], plan: profile?.plan ?? "free" };
    },
  });

  if (isLoading || !data) return <div className="p-8 flex items-center gap-2 text-sm text-muted-foreground"><Loader2 className="h-4 w-4 animate-spin" /> Chargement...</div>;
  const used = data.events.reduce((sum, event) => sum + event.credits, 0);
  const limit = data.plan === "premium" ? 500 : 25;
  return (
    <div>
      <PageHeader title="Utilisation IA" subtitle="Crédits, modèles et historique de génération du mois en cours." />
      <div className="p-6 space-y-6">
        <div className="grid gap-3 sm:grid-cols-3">
          <Card className="p-4"><Coins className="h-4 w-4 text-primary" /><p className="mt-3 text-2xl font-semibold">{used} / {limit}</p><p className="text-xs text-muted-foreground">Crédits mensuels</p></Card>
          <Card className="p-4"><BrainCircuit className="h-4 w-4 text-primary" /><p className="mt-3 text-2xl font-semibold">{data.events.length}</p><p className="text-xs text-muted-foreground">Générations enregistrées</p></Card>
          <Card className="p-4"><Badge>{data.plan}</Badge><p className="mt-3 text-sm font-medium">Forfait actuel</p><p className="text-xs text-muted-foreground">1 CV ciblé = 1 crédit</p></Card>
        </div>
        <Card className="p-5">
          <div className="mb-4 flex items-center justify-between text-sm"><span>Consommation</span><span>{Math.round((used / limit) * 100)}%</span></div>
          <Progress value={Math.min(100, (used / limit) * 100)} />
        </Card>
        <div className="space-y-2">
          {data.events.length === 0 && <Card className="p-6 text-sm text-muted-foreground">Aucune génération facturée ce mois-ci.</Card>}
          {data.events.map((event) => (
            <Card key={event.id} className="flex items-center justify-between p-4">
              <div><p className="text-sm font-medium">{event.feature.replaceAll("_", " ")}</p><p className="text-xs text-muted-foreground">{event.model} · {new Date(event.created_at).toLocaleString("fr-FR")}</p></div>
              <Badge variant="outline">-{event.credits} crédit</Badge>
            </Card>
          ))}
        </div>
      </div>
    </div>
  );
}
