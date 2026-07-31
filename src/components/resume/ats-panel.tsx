import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { analyzeAts } from "@/lib/ats.functions";
import { useServerFn } from "@tanstack/react-start";
import { Loader2, Sparkles, AlertTriangle, CheckCircle2 } from "lucide-react";
import { toast } from "sonner";

type AtsReport = {
  id: string;
  score: number;
  keyword_coverage: { matched?: string[]; total?: string[] } | null;
  missing_keywords: string[] | null;
  formatting: { issues?: string[]; ok?: string[] } | null;
  readability: { score?: number; notes?: string[] } | null;
  recommendations: { title: string; impact: string; why: string }[] | null;
  explanation: string | null;
  created_at: string;
};

export function AtsPanel({ resumeId, offerId }: { resumeId: string; offerId?: string }) {
  const qc = useQueryClient();
  const run = useServerFn(analyzeAts);

  const { data: report, isLoading } = useQuery({
    queryKey: ["ats-report", resumeId, offerId],
    queryFn: async () => {
      let query = supabase
        .from("ats_reports")
        .select("*")
        .eq("resume_id", resumeId)
        .order("created_at", { ascending: false });
      if (offerId) query = query.eq("offer_id", offerId);
      const { data } = await query
        .limit(1)
        .maybeSingle();
      return data as AtsReport | null;
    },
  });

  const runAnalysis = useMutation({
    mutationFn: () => run({ data: { resume_id: resumeId, offer_id: offerId } }),
    onSuccess: () => {
      toast.success("Analyse ATS terminée");
      qc.invalidateQueries({ queryKey: ["ats-report", resumeId, offerId] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <p className="text-xs text-muted-foreground">
          Analyse la lisibilité ATS, la couverture de mots-clés et le formatage.
        </p>
        <Button size="sm" onClick={() => runAnalysis.mutate()} disabled={runAnalysis.isPending}>
          {runAnalysis.isPending ? (
            <Loader2 className="h-4 w-4 mr-1 animate-spin" />
          ) : (
            <Sparkles className="h-4 w-4 mr-1" />
          )}
          Lancer l'analyse
        </Button>
      </div>

      {isLoading ? (
        <p className="text-sm text-muted-foreground">Chargement…</p>
      ) : !report ? (
        <Card className="p-6 text-center text-sm text-muted-foreground">
          Pas encore d'analyse. Lancez la première pour recevoir un rapport détaillé.
        </Card>
      ) : (
        <div className="space-y-3">
          <Card className="p-4">
            <div className="flex items-center justify-between mb-2">
              <h4 className="text-sm font-medium">Score ATS</h4>
              <span className="text-2xl font-semibold tabular-nums">{report.score}</span>
            </div>
            <Progress value={report.score} />
            {report.explanation && (
              <p className="mt-3 text-xs text-muted-foreground">{report.explanation}</p>
            )}
          </Card>

          {report.missing_keywords && report.missing_keywords.length > 0 && (
            <Card className="p-4">
              <h4 className="text-sm font-medium mb-2">Mots-clés manquants</h4>
              <div className="flex flex-wrap gap-1.5">
                {report.missing_keywords.map((k) => (
                  <Badge key={k} variant="outline" className="border-warning/40 text-warning">
                    {k}
                  </Badge>
                ))}
              </div>
            </Card>
          )}

          {report.formatting && (
            <Card className="p-4 space-y-2">
              <h4 className="text-sm font-medium">Formatage</h4>
              {(report.formatting.issues ?? []).map((s, i) => (
                <div key={i} className="flex gap-2 text-xs">
                  <AlertTriangle className="h-3.5 w-3.5 text-warning shrink-0 mt-0.5" />
                  <span>{s}</span>
                </div>
              ))}
              {(report.formatting.ok ?? []).map((s, i) => (
                <div key={i} className="flex gap-2 text-xs text-muted-foreground">
                  <CheckCircle2 className="h-3.5 w-3.5 text-success shrink-0 mt-0.5" />
                  <span>{s}</span>
                </div>
              ))}
            </Card>
          )}

          {report.recommendations && report.recommendations.length > 0 && (
            <Card className="p-4 space-y-2">
              <h4 className="text-sm font-medium">Recommandations</h4>
              {report.recommendations.map((r, i) => (
                <div key={i} className="border-l-2 border-primary/40 pl-3 py-1">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-medium">{r.title}</span>
                    <Badge variant="outline" className="text-[10px]">{r.impact}</Badge>
                  </div>
                  <p className="text-xs text-muted-foreground mt-0.5">{r.why}</p>
                </div>
              ))}
            </Card>
          )}
        </div>
      )}
    </div>
  );
}
