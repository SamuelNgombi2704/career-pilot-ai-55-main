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

const nav = [
  { to: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { to: "/profile", label: "Master Profile", icon: User },
  { to: "/documents", label: "Import", icon: FileUp },
  { to: "/offers", label: "Offres", icon: Target },
  { to: "/resumes", label: "CV", icon: FileText },
  { to: "/cover-letters", label: "Lettres", icon: Mail },
  { to: "/campaigns", label: "Campagnes", icon: Send },
  { to: "/applications", label: "Candidatures", icon: Kanban },
  { to: "/coach", label: "Coach", icon: Compass },
  { to: "/analytics", label: "Analytics", icon: BarChart3 },
  { to: "/usage", label: "Utilisation IA", icon: Gauge },
  { to: "/settings", label: "Paramètres", icon: Settings },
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
    <div className="flex min-h-screen bg-background text-foreground">
      <aside className="hidden md:flex w-60 flex-col border-r border-sidebar-border bg-sidebar">
        <div className="h-14 flex items-center justify-between gap-2 px-4 border-b border-sidebar-border">
          <Link to="/dashboard" className="flex items-center gap-2 min-w-0">
            <img src="/careeros-logo.png" alt="" className="h-8 w-8 object-contain" />
            <span className="font-semibold tracking-tight text-sidebar-foreground truncate">CareerOS</span>
          </Link>
          <NotificationsBell />
        </div>

        <nav className="flex-1 p-2 space-y-0.5 overflow-y-auto">
          {nav.map((item) => {
            const active = pathname === item.to || pathname.startsWith(item.to + "/");
            return (
              <Link
                key={item.to}
                to={item.to}
                className={cn(
                  "flex items-center gap-2.5 rounded-md px-2.5 py-1.5 text-sm text-sidebar-foreground/80 transition-colors",
                  "hover:bg-sidebar-accent hover:text-sidebar-accent-foreground",
                  active && "bg-sidebar-accent text-sidebar-accent-foreground",
                )}
              >
                <item.icon className="h-4 w-4" />
                <span>{item.label}</span>
              </Link>
            );
          })}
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

      <main className="flex-1 min-w-0">{children}</main>
      <CommandPalette />
    </div>
  );
}
