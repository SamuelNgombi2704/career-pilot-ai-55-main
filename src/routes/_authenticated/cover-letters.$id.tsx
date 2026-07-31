import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { PageHeader } from "@/components/page-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { ArrowLeft, Loader2, Save } from "lucide-react";
import { lazy, Suspense, useEffect, useState } from "react";
import { toast } from "sonner";
import {
  CoverLetterContentSchema,
  type CoverLetterContent,
  COVER_TEMPLATES,
  COVER_TONES,
  applyCoverLetterTone,
  type CoverTone,
} from "@/lib/cover-letter-schema";
import { updateCoverLetter } from "@/lib/cover-letters.functions";

const CoverPdfPreview = lazy(() => import("@/components/cover-letter/cover-pdf-preview"));

export const Route = createFileRoute("/_authenticated/cover-letters/$id")({
  head: () => ({ meta: [{ title: "Éditeur lettre — CareerOS" }] }),
  component: CoverLetterEditor,
});

function CoverLetterEditor() {
  const { id } = Route.useParams();
  const qc = useQueryClient();

  const {
    data,
    isLoading,
    error: loadError,
  } = useQuery({
    queryKey: ["cover-letter", id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("cover_letters")
        .select("*")
        .eq("id", id)
        .single();
      if (error) throw error;
      return data;
    },
  });

  const [name, setName] = useState("");
  const [template, setTemplate] = useState("modern");
  const [tone, setTone] = useState("professional");
  const [content, setContent] = useState<CoverLetterContent | null>(null);

  useEffect(() => {
    if (!data) return;
    setName(data.name);
    setTemplate(data.template ?? "modern");
    setTone(data.tone ?? "professional");
    const parsed = CoverLetterContentSchema.safeParse(data.content);
    setContent(parsed.success ? parsed.data : null);
  }, [data]);

  const save = useMutation({
    mutationFn: async () => {
      if (!content) throw new Error("Le contenu de la lettre est invalide.");
      CoverLetterContentSchema.parse(content);
      await updateCoverLetter({
        data: {
          id,
          name,
          template: template as "modern" | "classic" | "minimal",
          tone,
          content,
        },
      });
    },
    onSuccess: () => {
      toast.success("Enregistré");
      qc.invalidateQueries({ queryKey: ["cover-letter", id] });
      qc.invalidateQueries({ queryKey: ["cover-letters"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  if (loadError || (!isLoading && (!data || !content))) {
    return (
      <div>
        <PageHeader title="Lettre indisponible" />
        <div className="p-6">
          <Card className="p-6">
            <p className="font-medium">Impossible d'ouvrir cette lettre.</p>
            <p className="mt-1 text-sm text-muted-foreground">
              {loadError instanceof Error
                ? loadError.message
                : "Le document est absent ou son contenu est invalide."}
            </p>
            <Button className="mt-4" variant="outline" asChild>
              <Link to="/cover-letters">Retour aux lettres</Link>
            </Button>
          </Card>
        </div>
      </div>
    );
  }

  if (isLoading || !data || !content) {
    return (
      <div>
        <PageHeader title="Chargement…" />
        <div className="p-6 flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" /> Chargement…
        </div>
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        title={name || "Lettre"}
        subtitle="Éditez le texte — la prévisualisation PDF se met à jour."
        actions={
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" asChild>
              <Link to="/cover-letters">
                <ArrowLeft className="h-4 w-4 mr-1" /> Retour
              </Link>
            </Button>
            <Button size="sm" onClick={() => save.mutate()} disabled={save.isPending}>
              {save.isPending ? (
                <Loader2 className="h-4 w-4 mr-1 animate-spin" />
              ) : (
                <Save className="h-4 w-4 mr-1" />
              )}
              Enregistrer
            </Button>
          </div>
        }
      />
      <div className="grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] gap-0 lg:h-[calc(100vh-4rem)]">
        <div className="border-r border-border overflow-y-auto p-6 space-y-4">
          <div className="grid grid-cols-3 gap-3">
            <div>
              <Label>Nom</Label>
              <Input value={name} onChange={(e) => setName(e.target.value)} />
            </div>
            <div>
              <Label>Template</Label>
              <Select value={template} onValueChange={setTemplate}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {COVER_TEMPLATES.map((t) => (
                    <SelectItem key={t.value} value={t.value}>
                      {t.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <Label>Ton</Label>
              <Select
                value={tone}
                onValueChange={(nextTone) => {
                  setTone(nextTone);
                  setContent(applyCoverLetterTone(content, nextTone as CoverTone));
                }}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {COVER_TONES.map((t) => (
                    <SelectItem key={t.value} value={t.value}>
                      {t.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <Card className="p-3 space-y-3">
            <h3 className="text-xs font-semibold uppercase text-muted-foreground">Expéditeur</h3>
            <div className="grid grid-cols-2 gap-2">
              <F
                label="Nom"
                value={content.sender.name}
                onChange={(v) => setContent({ ...content, sender: { ...content.sender, name: v } })}
              />
              <F
                label="Email"
                value={content.sender.email}
                onChange={(v) =>
                  setContent({ ...content, sender: { ...content.sender, email: v } })
                }
              />
              <F
                label="Téléphone"
                value={content.sender.phone}
                onChange={(v) =>
                  setContent({ ...content, sender: { ...content.sender, phone: v } })
                }
              />
              <F
                label="Localisation"
                value={content.sender.location}
                onChange={(v) =>
                  setContent({ ...content, sender: { ...content.sender, location: v } })
                }
              />
            </div>
          </Card>

          <Card className="p-3 space-y-3">
            <h3 className="text-xs font-semibold uppercase text-muted-foreground">Destinataire</h3>
            <div className="grid grid-cols-2 gap-2">
              <F
                label="Entreprise"
                value={content.recipient.company}
                onChange={(v) =>
                  setContent({ ...content, recipient: { ...content.recipient, company: v } })
                }
              />
              <F
                label="Nom"
                value={content.recipient.name ?? ""}
                onChange={(v) =>
                  setContent({ ...content, recipient: { ...content.recipient, name: v } })
                }
              />
              <F
                label="Rôle"
                value={content.recipient.role ?? ""}
                onChange={(v) =>
                  setContent({ ...content, recipient: { ...content.recipient, role: v } })
                }
              />
              <F
                label="Adresse"
                value={content.recipient.address ?? ""}
                onChange={(v) =>
                  setContent({ ...content, recipient: { ...content.recipient, address: v } })
                }
              />
            </div>
          </Card>

          <Card className="p-3 space-y-3">
            <h3 className="text-xs font-semibold uppercase text-muted-foreground">Contenu</h3>
            <F
              label="Objet"
              value={content.subject}
              onChange={(v) => setContent({ ...content, subject: v })}
            />
            <F
              label="Formule d'appel"
              value={content.greeting}
              onChange={(v) => setContent({ ...content, greeting: v })}
            />
            <div>
              <Label className="text-xs">Paragraphes (un vide entre chaque)</Label>
              <Textarea
                rows={14}
                value={content.paragraphs.join("\n\n")}
                onChange={(e) =>
                  setContent({
                    ...content,
                    paragraphs: e.target.value
                      .split(/\n\s*\n/)
                      .map((p) => p.trim())
                      .filter(Boolean),
                  })
                }
              />
            </div>
            <F
              label="Formule de politesse"
              value={content.closing}
              onChange={(v) => setContent({ ...content, closing: v })}
            />
          </Card>
        </div>

        <div className="bg-muted/30 overflow-hidden min-h-[70vh] lg:min-h-0">
          <Suspense
            fallback={
              <div className="h-full flex items-center justify-center text-sm text-muted-foreground">
                <Loader2 className="h-4 w-4 animate-spin mr-2" /> Chargement du moteur PDF…
              </div>
            }
          >
            <CoverPdfPreview
              content={content}
              template={template}
              fileName={`${name || "lettre"}.pdf`}
            />
          </Suspense>
        </div>
      </div>
    </div>
  );
}

function F({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
}) {
  return (
    <div>
      <Label className="text-xs">{label}</Label>
      <Input value={value ?? ""} onChange={(e) => onChange(e.target.value)} />
    </div>
  );
}
