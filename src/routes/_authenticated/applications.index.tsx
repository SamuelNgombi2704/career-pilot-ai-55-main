import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { PageHeader } from "@/components/page-header";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/applications/")({
  head: () => ({ meta: [{ title: "Candidatures — CareerOS" }] }),
  component: ApplicationsPage,
});

const STATUSES = [
  { key: "to_prepare", label: "À préparer" },
  { key: "ready", label: "Prête" },
  { key: "sent", label: "Envoyée" },
  { key: "interview_hr", label: "Entretien RH" },
  { key: "interview_tech", label: "Entretien technique" },
  { key: "offer", label: "Offre" },
  { key: "accepted", label: "Acceptée" },
  { key: "rejected", label: "Refus" },
] as const;

type Status = (typeof STATUSES)[number]["key"];

function ApplicationsPage() {
  const qc = useQueryClient();
  const { data: apps = [], isLoading } = useQuery({
    queryKey: ["applications-full"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("applications")
        .select("id, status, created_at, notes, job_offers(company, title, match_score)")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
  });

  const updateStatus = useMutation({
    mutationFn: async ({ id, status }: { id: string; status: Status }) => {
      const now = new Date().toISOString();
      const patch: {
        status: Status;
        sent_at?: string;
        responded_at?: string;
      } = { status };
      if (status === "sent") patch.sent_at = now;
      if (["interview_hr", "interview_tech", "rejected", "offer", "accepted"].includes(status)) {
        patch.responded_at = now;
      }
      const { error } = await supabase.from("applications").update(patch).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Statut mis à jour");
      qc.invalidateQueries({ queryKey: ["applications-full"] });
      qc.invalidateQueries({ queryKey: ["applications"] });
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Erreur"),
  });

  return (
    <div>
      <PageHeader
        title="Candidatures"
        subtitle="Pilotez chaque candidature du statut à préparer jusqu'à la décision."
      />
      <div className="p-6">
        {isLoading ? (
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="h-4 w-4 animate-spin" /> Chargement…
          </div>
        ) : apps.length === 0 ? (
          <Card className="p-10 text-center">
            <h3 className="font-medium">Aucune candidature</h3>
            <p className="mt-1 text-sm text-muted-foreground">
              Créez-en une depuis la section Offres.
            </p>
          </Card>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
            {STATUSES.map((col) => {
              const list = apps.filter((a) => a.status === col.key);
              return (
                <div key={col.key} className="rounded-lg border border-border bg-card/50 p-3">
                  <div className="flex items-center justify-between mb-3">
                    <h3 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                      {col.label}
                    </h3>
                    <Badge variant="secondary" className="text-[10px]">{list.length}</Badge>
                  </div>
                  <div className="space-y-2">
                    {list.map((a) => (
                      <Card key={a.id} className="p-3 hover:border-primary/40 transition-colors">
                        <Link to="/applications/$id" params={{ id: a.id }} className="block">
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <p className="text-xs text-muted-foreground truncate">
                                {a.job_offers?.company ?? "—"}
                              </p>
                              <p className="text-sm font-medium truncate">
                                {a.job_offers?.title ?? "Sans offre liée"}
                              </p>
                            </div>
                            {a.job_offers?.match_score != null && (
                              <span className="text-[10px] font-semibold text-primary">
                                {a.job_offers.match_score}%
                              </span>
                            )}
                          </div>
                        </Link>
                        <select
                          value={a.status}
                          onChange={(e) =>
                            updateStatus.mutate({ id: a.id, status: e.target.value as Status })
                          }
                          className="mt-2 w-full text-xs bg-background border border-border rounded-md px-2 py-1 focus:outline-none focus:ring-1 focus:ring-primary"
                        >
                          {STATUSES.map((s) => (
                            <option key={s.key} value={s.key}>{s.label}</option>
                          ))}
                        </select>
                      </Card>
                    ))}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
