import { useEffect, useState } from "react";
import { useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command";
import { supabase } from "@/integrations/supabase/client";
import {
  LayoutDashboard,
  User,
  Target,
  Kanban,
  FileText,
  Mail,
  FileUp,
  BarChart3,
  Settings,
  Compass,
  Briefcase,
  Building2,
  Send,
} from "lucide-react";

const NAV = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/profile", label: "Master Profile", icon: User },
  { to: "/documents", label: "Import", icon: FileUp },
  { to: "/offers", label: "Offres", icon: Target },
  { to: "/resumes", label: "CV", icon: FileText },
  { to: "/cover-letters", label: "Lettres de motivation", icon: Mail },
  { to: "/campaigns", label: "Campagnes spontanées", icon: Send },
  { to: "/applications", label: "Candidatures", icon: Kanban },
  { to: "/coach", label: "Coach carrière", icon: Compass },
  { to: "/analytics", label: "Analytics", icon: BarChart3 },
  { to: "/settings", label: "Paramètres", icon: Settings },
] as const;

export function CommandPalette() {
  const [open, setOpen] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((v) => !v);
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);

  const { data: offers = [] } = useQuery({
    queryKey: ["cmd-offers"],
    enabled: open,
    queryFn: async () => {
      const { data } = await supabase
        .from("job_offers")
        .select("id, title, company")
        .order("created_at", { ascending: false })
        .limit(20);
      return data ?? [];
    },
  });

  const { data: apps = [] } = useQuery({
    queryKey: ["cmd-apps"],
    enabled: open,
    queryFn: async () => {
      const { data } = await supabase
        .from("applications")
        .select("id, job_offers(company, title)")
        .order("created_at", { ascending: false })
        .limit(20);
      return data ?? [];
    },
  });

  const go = (to: string) => {
    setOpen(false);
    navigate({ to });
  };

  return (
    <CommandDialog open={open} onOpenChange={setOpen}>
      <CommandInput placeholder="Rechercher une page, une offre, une candidature…" />
      <CommandList>
        <CommandEmpty>Aucun résultat.</CommandEmpty>
        <CommandGroup heading="Navigation">
          {NAV.map((n) => (
            <CommandItem key={n.to} value={n.label} onSelect={() => go(n.to)}>
              <n.icon className="h-4 w-4 mr-2" />
              {n.label}
            </CommandItem>
          ))}
        </CommandGroup>
        {offers.length > 0 && (
          <>
            <CommandSeparator />
            <CommandGroup heading="Offres récentes">
              {offers.map((o) => (
                <CommandItem
                  key={o.id}
                  value={`offre ${o.title} ${o.company}`}
                  onSelect={() => go("/offers")}
                >
                  <Briefcase className="h-4 w-4 mr-2" />
                  <span className="truncate">{o.title}</span>
                  <span className="ml-auto text-xs text-muted-foreground truncate">{o.company}</span>
                </CommandItem>
              ))}
            </CommandGroup>
          </>
        )}
        {apps.length > 0 && (
          <>
            <CommandSeparator />
            <CommandGroup heading="Candidatures">
              {apps.map((a) => {
                const offer = a.job_offers as { company?: string; title?: string } | null;
                return (
                  <CommandItem
                    key={a.id}
                    value={`candidature ${offer?.title ?? ""} ${offer?.company ?? ""}`}
                    onSelect={() => go(`/applications/${a.id}`)}
                  >
                    <Building2 className="h-4 w-4 mr-2" />
                    <span className="truncate">{offer?.title ?? "Candidature"}</span>
                    <span className="ml-auto text-xs text-muted-foreground truncate">
                      {offer?.company}
                    </span>
                  </CommandItem>
                );
              })}
            </CommandGroup>
          </>
        )}
      </CommandList>
    </CommandDialog>
  );
}
