import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { PageHeader } from "@/components/page-header";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Plus, Trash2, Loader2, Save, FileUp, CheckCircle2 } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/profile")({
  head: () => ({ meta: [{ title: "Master Profile — CareerOS" }] }),
  component: ProfilePage,
});

type Personal = {
  full_name?: string;
  email?: string;
  phone?: string;
  location?: string;
  headline?: string;
  summary?: string;
};
type Experience = { company: string; role: string; period: string; description: string };
type Education = { school: string; degree: string; period: string };
type Project = { name: string; description: string; technologies: string[] };
type Language = { name: string; level: string };
type Links = { github?: string; linkedin?: string; portfolio?: string };

type MasterProfile = {
  id: string;
  personal: Personal;
  education: Education[];
  experiences: Experience[];
  projects: Project[];
  skills: string[];
  languages: Language[];
  certifications: string[];
  publications: string[];
  awards: string[];
  links: Links;
};

function ProfilePage() {
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({
    queryKey: ["master-profile"],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("master_profiles")
        .select("*")
        .eq("is_default", true)
        .maybeSingle();
      if (error) throw error;
      return data;
    },
  });

  const [form, setForm] = useState<MasterProfile | null>(null);

  useEffect(() => {
    if (data) setForm(data as unknown as MasterProfile);
  }, [data]);

  const save = useMutation({
    mutationFn: async () => {
      if (!form) return;
      const { error } = await supabase
        .from("master_profiles")
        .update({
          personal: form.personal,
          education: form.education,
          experiences: form.experiences,
          projects: form.projects,
          skills: form.skills,
          languages: form.languages,
          certifications: form.certifications,
          publications: form.publications,
          awards: form.awards,
          links: form.links,
        })
        .eq("id", form.id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Profil enregistré");
      qc.invalidateQueries({ queryKey: ["master-profile"] });
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Erreur"),
  });

  if (isLoading || !form) {
    return (
      <div className="p-8 flex items-center gap-2 text-sm text-muted-foreground">
        <Loader2 className="h-4 w-4 animate-spin" /> Chargement…
      </div>
    );
  }

  const set = <K extends keyof MasterProfile>(key: K, value: MasterProfile[K]) =>
    setForm({ ...form, [key]: value });

  return (
    <div>
      <PageHeader
        title="Master Profile"
        subtitle="Une seule source de vérité, réutilisable pour toutes vos candidatures."
        actions={
          <Button onClick={() => save.mutate()} disabled={save.isPending}>
            {save.isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
            Enregistrer
          </Button>
        }
      />

      <div className="p-6 max-w-4xl">
        <Card className="mb-6 p-5">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="font-medium">Démarrage guidé</h2>
              <div className="mt-2 flex flex-wrap gap-x-5 gap-y-2 text-xs text-muted-foreground">
                <span className="flex items-center gap-1"><CheckCircle2 className="h-3.5 w-3.5 text-success" /> Importer un CV</span>
                <span className="flex items-center gap-1"><CheckCircle2 className="h-3.5 w-3.5 text-success" /> Vérifier l'extraction IA</span>
                <span className="flex items-center gap-1"><CheckCircle2 className="h-3.5 w-3.5 text-success" /> Fusionner le Master Profile</span>
              </div>
            </div>
            <Button variant="outline" asChild>
              <Link to="/documents"><FileUp className="mr-2 h-4 w-4" /> Importer ou actualiser mon CV</Link>
            </Button>
          </div>
        </Card>
        <Tabs defaultValue="personal">
          <TabsList className="mb-6">
            <TabsTrigger value="personal">Personnel</TabsTrigger>
            <TabsTrigger value="experiences">Expériences</TabsTrigger>
            <TabsTrigger value="education">Formation</TabsTrigger>
            <TabsTrigger value="projects">Projets</TabsTrigger>
            <TabsTrigger value="skills">Compétences</TabsTrigger>
            <TabsTrigger value="languages">Langues</TabsTrigger>
            <TabsTrigger value="links">Liens</TabsTrigger>
          </TabsList>

          <TabsContent value="personal">
            <Card className="p-5 space-y-4">
              {(["full_name", "email", "phone", "location", "headline"] as const).map((k) => (
                <div key={k} className="grid gap-1.5">
                  <Label className="capitalize">{k.replace("_", " ")}</Label>
                  <Input
                    value={form.personal[k] ?? ""}
                    onChange={(e) => set("personal", { ...form.personal, [k]: e.target.value })}
                  />
                </div>
              ))}
              <div className="grid gap-1.5">
                <Label>Résumé</Label>
                <Textarea
                  rows={4}
                  value={form.personal.summary ?? ""}
                  onChange={(e) => set("personal", { ...form.personal, summary: e.target.value })}
                />
              </div>
            </Card>
          </TabsContent>

          <TabsContent value="experiences">
            <ListEditor
              items={form.experiences}
              onChange={(v) => set("experiences", v)}
              empty={{ company: "", role: "", period: "", description: "" }}
              renderItem={(item, update) => (
                <>
                  <Input placeholder="Entreprise" value={item.company} onChange={(e) => update({ ...item, company: e.target.value })} />
                  <Input placeholder="Poste" value={item.role} onChange={(e) => update({ ...item, role: e.target.value })} />
                  <Input placeholder="Période (ex: 2022 — 2024)" value={item.period} onChange={(e) => update({ ...item, period: e.target.value })} />
                  <Textarea placeholder="Réalisations, contexte, impact" rows={3} value={item.description} onChange={(e) => update({ ...item, description: e.target.value })} />
                </>
              )}
            />
          </TabsContent>

          <TabsContent value="education">
            <ListEditor
              items={form.education}
              onChange={(v) => set("education", v)}
              empty={{ school: "", degree: "", period: "" }}
              renderItem={(item, update) => (
                <>
                  <Input placeholder="École" value={item.school} onChange={(e) => update({ ...item, school: e.target.value })} />
                  <Input placeholder="Diplôme" value={item.degree} onChange={(e) => update({ ...item, degree: e.target.value })} />
                  <Input placeholder="Période" value={item.period} onChange={(e) => update({ ...item, period: e.target.value })} />
                </>
              )}
            />
          </TabsContent>

          <TabsContent value="projects">
            <ListEditor
              items={form.projects}
              onChange={(v) => set("projects", v)}
              empty={{ name: "", description: "", technologies: [] }}
              renderItem={(item, update) => (
                <>
                  <Input placeholder="Nom du projet" value={item.name} onChange={(e) => update({ ...item, name: e.target.value })} />
                  <Textarea placeholder="Description, impact, réalisations" rows={3} value={item.description} onChange={(e) => update({ ...item, description: e.target.value })} />
                  <Input
                    placeholder="Technologies (séparées par des virgules)"
                    value={item.technologies.join(", ")}
                    onChange={(e) => update({ ...item, technologies: e.target.value.split(",").map((s) => s.trim()).filter(Boolean) })}
                  />
                </>
              )}
            />
          </TabsContent>

          <TabsContent value="skills">
            <Card className="p-5 space-y-3">
              <Label>Compétences (séparées par des virgules)</Label>
              <Textarea
                rows={5}
                value={form.skills.join(", ")}
                onChange={(e) => set("skills", e.target.value.split(",").map((s) => s.trim()).filter(Boolean))}
              />
              <div className="flex flex-wrap gap-1.5">
                {form.skills.map((s) => (
                  <Badge key={s} variant="secondary">{s}</Badge>
                ))}
              </div>
            </Card>
          </TabsContent>

          <TabsContent value="languages">
            <ListEditor
              items={form.languages}
              onChange={(v) => set("languages", v)}
              empty={{ name: "", level: "" }}
              renderItem={(item, update) => (
                <>
                  <Input placeholder="Langue" value={item.name} onChange={(e) => update({ ...item, name: e.target.value })} />
                  <Input placeholder="Niveau (ex: C1, courant)" value={item.level} onChange={(e) => update({ ...item, level: e.target.value })} />
                </>
              )}
            />
          </TabsContent>

          <TabsContent value="links">
            <Card className="p-5 space-y-4">
              {(["github", "linkedin", "portfolio"] as const).map((k) => (
                <div key={k} className="grid gap-1.5">
                  <Label className="capitalize">{k}</Label>
                  <Input
                    placeholder="https://…"
                    value={form.links[k] ?? ""}
                    onChange={(e) => set("links", { ...form.links, [k]: e.target.value })}
                  />
                </div>
              ))}
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}

function ListEditor<T>({
  items,
  onChange,
  empty,
  renderItem,
}: {
  items: T[];
  onChange: (v: T[]) => void;
  empty: T;
  renderItem: (item: T, update: (v: T) => void) => React.ReactNode;
}) {
  return (
    <div className="space-y-3">
      {items.map((item, i) => (
        <Card key={i} className="p-4 space-y-3">
          {renderItem(item, (v) => onChange(items.map((x, j) => (i === j ? v : x))))}
          <Button
            variant="ghost"
            size="sm"
            onClick={() => onChange(items.filter((_, j) => j !== i))}
            className="text-destructive hover:text-destructive"
          >
            <Trash2 className="h-4 w-4 mr-1" /> Supprimer
          </Button>
        </Card>
      ))}
      <Button variant="outline" onClick={() => onChange([...items, empty])}>
        <Plus className="h-4 w-4 mr-2" /> Ajouter
      </Button>
    </div>
  );
}
