import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { PageHeader } from "@/components/page-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/empty-state";
import { FileUp, Loader2, Sparkles, CheckCircle2, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { importResumeText, mergeImportedDocument } from "@/lib/documents.functions";
import { extractPdfText } from "@/lib/pdf-extract";

export const Route = createFileRoute("/_authenticated/documents")({
  head: () => ({ meta: [{ title: "Documents — CareerOS" }] }),
  component: DocumentsPage,
});

function DocumentsPage() {
  const qc = useQueryClient();
  const [rawText, setRawText] = useState("");
  const [filename, setFilename] = useState("");

  const { data: docs = [], isLoading } = useQuery({
    queryKey: ["documents"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("imported_documents")
        .select("*")
        .order("created_at", { ascending: false });
      if (error) throw error;
      return data;
    },
    refetchInterval: (query) => {
      const rows = query.state.data ?? [];
      return rows.some((doc) => doc.status === "processing") ? 2_000 : false;
    },
  });

  const importMut = useMutation({
    mutationFn: () => importResumeText({ data: { filename: filename || "CV importé", raw_text: rawText } }),
    onSuccess: () => {
      toast.success("Import lancé — vous pouvez quitter ce menu");
      setRawText("");
      setFilename("");
      qc.invalidateQueries({ queryKey: ["documents"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  const del = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase.from("imported_documents").delete().eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["documents"] }),
  });

  const [extracting, setExtracting] = useState(false);

  async function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setFilename(file.name);
    try {
      if (file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf")) {
        setExtracting(true);
        toast.info("Extraction du PDF…");
        const text = await extractPdfText(file);
        setRawText(text);
        toast.success("PDF extrait — vérifiez puis cliquez sur Analyser");
      } else {
        const text = await file.text();
        setRawText(text);
        toast.info("Fichier chargé — cliquez sur Analyser");
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Extraction impossible");
    } finally {
      setExtracting(false);
    }
  }

  return (
    <div>
      <PageHeader
        title="Documents & Import"
        subtitle="Importez un CV (PDF, TXT, MD) — l'IA extrait expériences, projets et compétences pour enrichir votre Master Profile."
      />
      <div className="p-6 space-y-6">
        <Card className="p-6 space-y-4">
          <h3 className="font-medium">Importer un CV</h3>
          <div className="grid gap-3">
            <div>
              <Label className="text-xs">Fichier PDF, TXT ou MD — ou collez le contenu ci-dessous</Label>
              <input
                type="file"
                accept=".pdf,.txt,.md,.text,application/pdf"
                onChange={handleFile}
                disabled={extracting}
                className="mt-1 block w-full text-sm text-muted-foreground file:mr-3 file:py-1.5 file:px-3 file:rounded-md file:border-0 file:bg-primary file:text-primary-foreground hover:file:bg-primary/90 disabled:opacity-50"
              />
              {extracting && (
                <p className="mt-1 text-[11px] text-muted-foreground flex items-center gap-1">
                  <Loader2 className="h-3 w-3 animate-spin" /> Extraction du texte du PDF…
                </p>
              )}
            </div>
            <div>
              <Label className="text-xs">Contenu brut du CV</Label>
              <Textarea rows={10} value={rawText} onChange={(e) => setRawText(e.target.value)}
                placeholder="Collez ici le contenu textuel de votre CV…" />
            </div>
            <Button
              onClick={() => importMut.mutate()}
              disabled={importMut.isPending || rawText.length < 20}
              className="self-start"
            >
              {importMut.isPending ? (
                <><Loader2 className="h-4 w-4 mr-2 animate-spin" /> Démarrage…</>
              ) : (
                <><Sparkles className="h-4 w-4 mr-2" /> Analyser avec l'IA</>
              )}
            </Button>
          </div>
        </Card>

        <div>
          <h3 className="font-medium mb-3">Historique</h3>
          {isLoading ? (
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" /> Chargement…
            </div>
          ) : docs.length === 0 ? (
            <EmptyState icon={FileUp} title="Aucun document importé" description="Vos imports apparaîtront ici." />
          ) : (
            <div className="space-y-3">
              {docs.map((d) => (
                <DocumentCard key={d.id} doc={d} onDelete={() => del.mutate(d.id)} />
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function DocumentCard({ doc, onDelete }: { doc: { id: string; filename: string; status: string; extracted: unknown; created_at: string }; onDelete: () => void }) {
  const qc = useQueryClient();
  const extracted = (doc.extracted ?? {}) as {
    error?: string;
    personal?: Record<string, string>;
    skills?: string[];
    experiences?: unknown[];
    projects?: unknown[];
    education?: unknown[];
    certifications?: string[];
    languages?: unknown[];
    links?: unknown[];
  };
  const [fields, setFields] = useState({
    personal: false, skills: true, experiences: true, projects: true,
    education: true, certifications: true, languages: true, links: true,
  });

  const merge = useMutation({
    mutationFn: () => mergeImportedDocument({ data: { document_id: doc.id, fields } }),
    onSuccess: () => {
      toast.success("Master Profile enrichi");
      qc.invalidateQueries({ queryKey: ["documents"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  return (
    <Card className="p-4">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="font-medium truncate">{doc.filename}</p>
          <div className="mt-1 flex items-center gap-1.5">
            <Badge variant={doc.status === "merged" ? "default" : "secondary"} className="text-[10px]">
              {doc.status === "merged"
                ? "Fusionné"
                : doc.status === "processing"
                  ? "Analyse en cours…"
                  : doc.status === "failed"
                    ? "Échec"
                    : "Prêt à fusionner"}
            </Badge>
            <span className="text-[11px] text-muted-foreground">
              {new Date(doc.created_at).toLocaleString("fr-FR")}
            </span>
          </div>
        </div>
        <button onClick={onDelete} className="text-muted-foreground hover:text-destructive" aria-label="Supprimer">
          <Trash2 className="h-4 w-4" />
        </button>
      </div>

      <div className="mt-3 grid grid-cols-2 md:grid-cols-4 gap-2 text-xs">
        <Stat label="Compétences" value={extracted.skills?.length ?? 0} />
        <Stat label="Expériences" value={extracted.experiences?.length ?? 0} />
        <Stat label="Projets" value={extracted.projects?.length ?? 0} />
        <Stat label="Diplômes" value={extracted.education?.length ?? 0} />
      </div>

      {doc.status === "processing" && (
        <p className="mt-3 flex items-center gap-1.5 text-xs text-muted-foreground">
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
          Ollama analyse ce document en arrière-plan. Vous pouvez naviguer ailleurs.
        </p>
      )}

      {doc.status === "failed" && (
        <p className="mt-3 text-xs text-destructive">
          {extracted.error ?? "L'analyse a échoué. Supprimez ce document puis relancez l'import."}
        </p>
      )}

      {doc.status === "pending" && (
        <div className="mt-4 border-t border-border pt-3 space-y-2">
          <p className="text-xs font-medium">Fusionner dans le Master Profile :</p>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
            {(Object.keys(fields) as (keyof typeof fields)[]).map((k) => (
              <label key={k} className="flex items-center gap-2 text-xs">
                <Checkbox checked={fields[k]} onCheckedChange={(v) => setFields((f) => ({ ...f, [k]: !!v }))} />
                <span className="capitalize">{k}</span>
              </label>
            ))}
          </div>
          <Button size="sm" onClick={() => merge.mutate()} disabled={merge.isPending}>
            {merge.isPending ? <Loader2 className="h-4 w-4 mr-1 animate-spin" /> : <CheckCircle2 className="h-4 w-4 mr-1" />}
            Fusionner
          </Button>
        </div>
      )}
    </Card>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="rounded-md border border-border bg-card/50 px-2 py-1.5">
      <div className="text-muted-foreground">{label}</div>
      <div className="text-sm font-semibold">{value}</div>
    </div>
  );
}
