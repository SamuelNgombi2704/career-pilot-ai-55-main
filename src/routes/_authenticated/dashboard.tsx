import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { PageHeader } from "@/components/page-header";
import { BarChart3, CheckCircle2, Send, MessagesSquare, Target, XCircle } from "lucide-react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import { format, subDays } from "date-fns";

export const Route = createFileRoute("/_authenticated/dashboard")({
  head: () => ({ meta: [{ title: "Dashboard — CareerOS" }] }),
  component: Dashboard,
});

function Dashboard() {
  const { data: apps = [] } = useQuery({
    queryKey: ["applications"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("applications")
        .select("id, status, created_at, sent_at, responded_at");
      if (error) throw error;
      return data;
    },
  });

  const { data: offers = [] } = useQuery({
    queryKey: ["offers"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("job_offers")
        .select("id, match_score, created_at");
      if (error) throw error;
      return data;
    },
  });

  const created = apps.length;
  const sent = apps.filter((a) => a.sent_at || ["sent", "interview_hr", "interview_tech", "offer", "accepted", "rejected"].includes(a.status)).length;
  const interviews = apps.filter((a) => ["interview_hr", "interview_tech"].includes(a.status)).length;
  const rejected = apps.filter((a) => a.status === "rejected").length;
  const responseRate = sent ? Math.round(((interviews + rejected) / sent) * 100) : 0;
  const avgScore = offers.length
    ? Math.round(
        offers.reduce((s, o) => s + (o.match_score ?? 0), 0) / offers.length,
      )
    : 0;

  // Progress chart: apps created per day (last 14 days)
  const days = Array.from({ length: 14 }).map((_, i) => {
    const d = subDays(new Date(), 13 - i);
    const key = format(d, "yyyy-MM-dd");
    const count = apps.filter((a) => a.created_at.startsWith(key)).length;
    return { date: format(d, "dd MMM"), count };
  });

  const stats = [
    { label: "Candidatures", value: created, icon: Target, color: "text-primary" },
    { label: "Envoyées", value: sent, icon: Send, color: "text-chart-2" },
    { label: "Entretiens", value: interviews, icon: MessagesSquare, color: "text-chart-3" },
    { label: "Refus", value: rejected, icon: XCircle, color: "text-destructive" },
    { label: "Offres", value: offers.length, icon: CheckCircle2, color: "text-success" },
    { label: "Score moyen", value: avgScore + "%", icon: BarChart3, color: "text-chart-4" },
  ];

  return (
    <div>
      <PageHeader
        title="Dashboard"
        subtitle="Vue d'ensemble de votre recherche d'emploi."
      />
      <div className="p-6 space-y-6">
        <div className="grid gap-3 grid-cols-2 md:grid-cols-3 lg:grid-cols-6">
          {stats.map((s) => (
            <Card key={s.label} className="p-4">
              <div className="flex items-center justify-between">
                <span className="text-xs text-muted-foreground">{s.label}</span>
                <s.icon className={`h-4 w-4 ${s.color}`} />
              </div>
              <div className="mt-2 text-2xl font-semibold tracking-tight">{s.value}</div>
            </Card>
          ))}
        </div>

        <Card className="p-5">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="font-medium">Progression</h2>
              <p className="text-xs text-muted-foreground">Candidatures créées — 14 derniers jours</p>
            </div>
            <div className="text-xs text-muted-foreground">
              Taux de réponse : <span className="text-foreground font-medium">{responseRate}%</span>
            </div>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={days}>
                <defs>
                  <linearGradient id="g1" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="var(--color-primary)" stopOpacity={0.4} />
                    <stop offset="100%" stopColor="var(--color-primary)" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--color-border)" />
                <XAxis dataKey="date" stroke="var(--color-muted-foreground)" fontSize={11} />
                <YAxis stroke="var(--color-muted-foreground)" fontSize={11} allowDecimals={false} />
                <Tooltip
                  contentStyle={{
                    background: "var(--color-popover)",
                    border: "1px solid var(--color-border)",
                    borderRadius: 8,
                    fontSize: 12,
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="count"
                  stroke="var(--color-primary)"
                  strokeWidth={2}
                  fill="url(#g1)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </Card>

        {created === 0 && (
          <Card className="p-6 text-center">
            <h3 className="font-medium">Bienvenue sur CareerOS</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              Commencez par compléter votre Master Profile, puis analysez votre première offre.
            </p>
          </Card>
        )}
      </div>
    </div>
  );
}
