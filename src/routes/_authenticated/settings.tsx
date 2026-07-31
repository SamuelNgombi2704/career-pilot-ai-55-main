import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient, useMutation } from "@tanstack/react-query";
import { PageHeader } from "@/components/page-header";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { supabase } from "@/integrations/supabase/client";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Loader2, LogOut } from "lucide-react";

export const Route = createFileRoute("/_authenticated/settings")({
  head: () => ({ meta: [{ title: "Paramètres — CareerOS" }] }),
  component: SettingsPage,
});

function SettingsPage() {
  const qc = useQueryClient();
  const navigate = useNavigate();

  const { data: user } = useQuery({
    queryKey: ["auth-user"],
    queryFn: async () => (await supabase.auth.getUser()).data.user,
  });

  const { data: profile, isLoading } = useQuery({
    queryKey: ["profile-me"],
    queryFn: async () => {
      const { data, error } = await supabase.from("profiles").select("*").maybeSingle();
      if (error) throw error;
      return data;
    },
  });

  const [fullName, setFullName] = useState("");
  const [headline, setHeadline] = useState("");
  const [avatarUrl, setAvatarUrl] = useState("");

  useEffect(() => {
    if (!profile) return;
    setFullName(profile.full_name ?? "");
    setHeadline(profile.headline ?? "");
    setAvatarUrl(profile.avatar_url ?? "");
  }, [profile]);

  const save = useMutation({
    mutationFn: async () => {
      if (!user) throw new Error("Non authentifié");
      const { error } = await supabase
        .from("profiles")
        .update({ full_name: fullName, headline, avatar_url: avatarUrl })
        .eq("id", user.id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Profil mis à jour");
      qc.invalidateQueries({ queryKey: ["profile-me"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  async function handleSignOut() {
    await qc.cancelQueries();
    qc.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  }

  return (
    <div>
      <PageHeader title="Paramètres" subtitle="Gérez votre compte et vos préférences." />
      <div className="p-6 max-w-2xl space-y-4">
        <Card className="p-5 space-y-4">
          <div>
            <h3 className="font-medium">Profil</h3>
            <p className="text-xs text-muted-foreground mt-0.5">
              Informations de base affichées dans CareerOS.
            </p>
          </div>
          {isLoading ? (
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" /> Chargement…
            </div>
          ) : (
            <div className="space-y-3">
              <div>
                <Label>Email</Label>
                <Input value={user?.email ?? ""} disabled />
              </div>
              <div>
                <Label>Nom complet</Label>
                <Input value={fullName} onChange={(e) => setFullName(e.target.value)} />
              </div>
              <div>
                <Label>Titre professionnel</Label>
                <Input
                  value={headline}
                  placeholder="Ex : Senior Product Engineer"
                  onChange={(e) => setHeadline(e.target.value)}
                />
              </div>
              <div>
                <Label>URL avatar</Label>
                <Input
                  value={avatarUrl}
                  placeholder="https://…"
                  onChange={(e) => setAvatarUrl(e.target.value)}
                />
              </div>
              <div>
                <Button size="sm" onClick={() => save.mutate()} disabled={save.isPending}>
                  {save.isPending && <Loader2 className="h-4 w-4 mr-1 animate-spin" />}
                  Enregistrer
                </Button>
              </div>
            </div>
          )}
        </Card>

        <Card className="p-5 space-y-2">
          <h3 className="font-medium">Interface</h3>
          <p className="text-sm text-muted-foreground">
            CareerOS est optimisé pour un mode sombre inspiré de Linear et Notion.
            Ouvrez la palette de commandes avec <kbd className="px-1.5 py-0.5 rounded bg-muted text-xs font-mono">⌘K</kbd>
            {" "}pour naviguer rapidement.
          </p>
        </Card>

        <Card className="p-5 space-y-2 border-destructive/40">
          <h3 className="font-medium text-destructive">Zone de danger</h3>
          <p className="text-sm text-muted-foreground">
            Vous déconnecter effacera le cache local et vous ramènera à l'écran de connexion.
          </p>
          <div>
            <Button variant="outline" size="sm" onClick={handleSignOut}>
              <LogOut className="h-4 w-4 mr-1" /> Se déconnecter
            </Button>
          </div>
        </Card>
      </div>
    </div>
  );
}
