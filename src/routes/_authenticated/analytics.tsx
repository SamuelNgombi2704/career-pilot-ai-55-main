import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { PageHeader } from "@/components/page-header";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  PieChart,
  Pie,
  Cell,
} from "recharts";

export const Route = createFileRoute("/_authenticated/analytics")({
  head: () => ({ meta: [{ title: "Analytics — CareerOS" }] }),
  component: AnalyticsPage,
});

const STATUS_LABELS: Record<string, string> = {
  to_prepare: "À préparer",
  ready: "Prête",
  sent: "Envoyée",
  interview_hr: "Entretien RH",
  interview_tech: "Entretien tech",
  offer: "Offre",
  accepted: "Acceptée",
  rejected: "Refus",
  withdrawn: "Retirée",
};

const COLORS = [
  "var(--color-chart-1)",
  "var(--color-chart-2)",
  "var(--color-chart-3)",
  "var(--color-chart-4)",
  "var(--color-chart-5)",
];

function AnalyticsPage() {
  const { data: apps = [] } = useQuery({
    queryKey: ["applications-full"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("applications")
        .select("id, status, job_offers(company, technologies)");
      if (error) throw error;
      return data;
    },
  });

  const { data: offers = [] } = useQuery({
    queryKey: ["offers-list"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("job_offers")
        .select("technologies, match_details");
      if (error) throw error;
      return data;
    },
  });

  const statusData = Object.entries(
    apps.reduce<Record<string, number>>((acc, a) => {
      acc[a.status] = (acc[a.status] ?? 0) + 1;
      return acc;
    }, {}),
  ).map(([status, count]) => ({ name: STATUS_LABELS[status] ?? status, value: count }));

  const techCount: Record<string, number> = {};
  for (const o of offers) {
    for (const t of (o.technologies as string[] | null) ?? []) {
      techCount[t] = (techCount[t] ?? 0) + 1;
    }
  }
  const techData = Object.entries(techCount)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10)
    .map(([name, count]) => ({ name, count }));

  const missingCount: Record<string, number> = {};
  for (const o of offers) {
    const details = o.match_details as { missing_skills?: string[] } | null;
    for (const s of details?.missing_skills ?? []) {
      missingCount[s] = (missingCount[s] ?? 0) + 1;
    }
  }
  const missingTop = Object.entries(missingCount)
    .sort((a, b) => b[1] - a[1])
    .slice(0, 15);

  return (
    <div>
      <PageHeader title="Analytics" subtitle="Insights sur votre recherche d'emploi." />
      <div className="p-6 grid gap-4 lg:grid-cols-2">
        <Card className="p-5">
          <h3 className="font-medium mb-4">Répartition des candidatures</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie data={statusData} dataKey="value" nameKey="name" innerRadius={50} outerRadius={90} paddingAngle={2}>
                  {statusData.map((_, i) => (
                    <Cell key={i} fill={COLORS[i % COLORS.length]} />
                  ))}
                </Pie>
                <Tooltip contentStyle={{ background: "var(--color-popover)", border: "1px solid var(--color-border)", borderRadius: 8, fontSize: 12 }} />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-5">
          <h3 className="font-medium mb-4">Technologies les plus demandées</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={techData}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
                <XAxis dataKey="name" stroke="var(--color-muted-foreground)" fontSize={10} />
                <YAxis stroke="var(--color-muted-foreground)" fontSize={11} allowDecimals={false} />
                <Tooltip contentStyle={{ background: "var(--color-popover)", border: "1px solid var(--color-border)", borderRadius: 8, fontSize: 12 }} />
                <Bar dataKey="count" fill="var(--color-primary)" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="p-5 lg:col-span-2">
          <h3 className="font-medium mb-1">Compétences à développer</h3>
          <p className="text-xs text-muted-foreground mb-4">
            Compétences absentes de votre profil, fréquemment demandées.
          </p>
          {missingTop.length === 0 ? (
            <p className="text-sm text-muted-foreground">Analysez des offres pour voir les gaps.</p>
          ) : (
            <div className="flex flex-wrap gap-2">
              {missingTop.map(([name, count]) => (
                <Badge key={name} variant="outline" className="border-warning/40 text-warning">
                  {name} <span className="ml-1 text-muted-foreground">×{count}</span>
                </Badge>
              ))}
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
