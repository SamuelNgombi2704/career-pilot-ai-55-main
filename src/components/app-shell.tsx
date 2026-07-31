import { Link, useNavigate, useRouterState } from "@tanstack/react-router";
import {
  LayoutDashboard, User, Target, Kanban, FileText, Mail, FileUp,
  BarChart3, Settings, LogOut, Compass, Send, Gauge,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useQueryClient } from "@tanstack/react-query";
import { cn } from "@/lib/utils";
import type { ReactNode } from "react";
import { NotificationsBell } from "@/components/notifications-bell";
import { CommandPalette } from "@/components/command-palette";

const navGroups = [
  {
    label: "Vue d'ensemble",
    items: [{ to: "/dashboard", label: "Dashboard", icon: LayoutDashboard }],
  },
  {
    label: "Préparation",
    items: [
      { to: "/profile", label: "Master Profile", icon: User },
      { to: "/documents", label: "Import", icon: FileUp },
    ],
  },
  {
    label: "Candidature",
    items: [
      { to: "/offers", label: "Offres", icon: Target },
      { to: "/resumes", label: "CV", icon: FileText },
      { to: "/cover-letters", label: "Lettres", icon: Mail },
    ],
  },
  {
    label: "Suivi et prospection",
    items: [
      { to: "/applications", label: "Candidatures", icon: Kanban },
      { to: "/campaigns", label: "Campagnes", icon: Send },
    ],
  },
  {
    label: "Progression",
    items: [
      { to: "/coach", label: "Coach", icon: Compass },
      { to: "/analytics", label: "Analytics", icon: BarChart3 },
      { to: "/usage", label: "Utilisation IA", icon: Gauge },
    ],
  },
  {
    label: "Compte",
    items: [{ to: "/settings", label: "Paramètres", icon: Settings }],
  },
] as const;

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = useRouterState({ select: (r) => r.location.pathname });
  const navigate = useNavigate();
  const qc = useQueryClient();

  async function handleSignOut() {
    await qc.cancelQueries();
    qc.clear();
    await supabase.auth.signOut();
    navigate({ to: "/auth", replace: true });
  }

  return (
    <div className="app-canvas flex min-h-screen bg-background text-foreground">
      <aside className="brand-sidebar hidden md:flex w-60 flex-col border-r border-sidebar-border bg-sidebar">
        <div className="h-14 flex items-center justify-between gap-2 px-4 border-b border-sidebar-border">
          <Link to="/dashboard" className="flex items-center gap-2 min-w-0">
            <img src="/careeros-logo-dark.png" alt="" className="h-8 w-8 object-contain transition-transform duration-300 hover:scale-105" />
            <span className="font-semibold text-sidebar-foreground truncate">CareerOS</span>
          </Link>
          <NotificationsBell />
        </div>

        <nav className="flex-1 space-y-3 overflow-y-auto px-2 py-3">
          {navGroups.map((group) => (
            <div key={group.label}>
              <p className="mb-1 px-2.5 text-[10px] font-semibold uppercase text-sidebar-foreground/35">
                {group.label}
              </p>
              <div className="space-y-0.5">
                {group.items.map((item) => {
                  const active = pathname === item.to || pathname.startsWith(item.to + "/");
                  return (
                    <Link
                      key={item.to}
                      to={item.to}
                      className={cn(
                        "group relative flex items-center gap-2.5 rounded-md px-2.5 py-1.5 text-sm text-sidebar-foreground/70 transition-all duration-200",
                        "hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
                        active && "bg-sidebar-accent text-sidebar-accent-foreground shadow-sm",
                      )}
                    >
                      <span className={cn("absolute inset-y-1 left-0 w-0.5 rounded-full bg-primary opacity-0 transition-opacity", active && "opacity-100")} />
                      <item.icon className={cn("h-4 w-4 transition-colors group-hover:text-primary", active && "text-primary")} />
                      <span>{item.label}</span>
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </nav>

        <div className="p-2 border-t border-sidebar-border">
          <button
            onClick={handleSignOut}
            className="w-full flex items-center gap-2.5 rounded-md px-2.5 py-1.5 text-sm text-sidebar-foreground/70 hover:bg-sidebar-accent hover:text-sidebar-accent-foreground transition-colors"
          >
            <LogOut className="h-4 w-4" />
            Se déconnecter
          </button>
        </div>
      </aside>

      <main className="page-enter flex-1 min-w-0">{children}</main>
      <CommandPalette />
    </div>
  );
}
