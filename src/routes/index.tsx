import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowRight,
  Sparkles,
  Target,
  FileText,
  BarChart3,
  ShieldCheck,
  Layers,
} from "lucide-react";
import { Button } from "@/components/ui/button";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "CareerOS — Le copilote intelligent de votre carrière" },
      {
        name: "description",
        content:
          "Analysez les offres, mesurez la compatibilité et pilotez toutes vos candidatures depuis un seul endroit.",
      },
    ],
  }),
  component: Landing,
});

const features = [
  {
    icon: Target,
    title: "Analyse d'offre",
    desc: "Extraction automatique des compétences, technologies, niveau et responsabilités.",
  },
  {
    icon: Sparkles,
    title: "Matching IA",
    desc: "Comparez chaque offre à votre Master Profile et obtenez un score global.",
  },
  {
    icon: FileText,
    title: "Master Profile",
    desc: "Une seule source de vérité, structurée, réutilisable pour toutes vos candidatures.",
  },
  {
    icon: Layers,
    title: "Career CRM",
    desc: "Kanban complet du statut À préparer jusqu'à l'offre acceptée.",
  },
  {
    icon: BarChart3,
    title: "Analytics",
    desc: "Taux de réponse, compétences manquantes, évolution des scores.",
  },
  {
    icon: ShieldCheck,
    title: "Truth Engine",
    desc: "Aucune information inventée. Chaque élément vient de votre profil.",
  },
];

function Landing() {
  return (
    <div className="relative min-h-screen bg-background text-foreground overflow-hidden">
      <div className="absolute inset-0 grid-bg opacity-40 pointer-events-none" />
      <div className="absolute -top-40 left-1/2 -translate-x-1/2 h-[500px] w-[900px] rounded-full bg-primary/20 blur-[120px] pointer-events-none" />

      <header className="relative z-10 border-b border-border/50">
        <div className="mx-auto max-w-6xl px-6 h-16 flex items-center justify-between">
          <Link to="/" className="flex items-center gap-2">
            <span className="relative block h-8 w-8 shrink-0" aria-hidden="true">
              <img
                src="/careeros-logo-light.png"
                alt=""
                className="h-full w-full object-contain dark:hidden"
              />
              <img
                src="/careeros-logo-dark.png"
                alt=""
                className="hidden h-full w-full object-contain dark:block"
              />
            </span>
            <span className="font-semibold tracking-tight">CareerOS</span>
          </Link>
          <div className="flex items-center gap-2">
            <Link to="/auth">
              <Button variant="ghost" size="sm">
                Se connecter
              </Button>
            </Link>
            <Link to="/auth">
              <Button size="sm">
                Commencer
                <ArrowRight className="ml-1 h-4 w-4" />
              </Button>
            </Link>
          </div>
        </div>
      </header>

      <main className="relative z-10">
        <section className="mx-auto max-w-4xl px-6 pt-24 pb-16 text-center">
          <div className="inline-flex items-center gap-2 rounded-full border border-border bg-card/50 px-3 py-1 text-xs text-muted-foreground">
            <span className="h-1.5 w-1.5 rounded-full bg-primary animate-pulse" />
            Système de recherche d'emploi nouvelle génération
          </div>
          <h1 className="mt-6 text-5xl sm:text-6xl font-semibold tracking-tight leading-[1.05]">
            Le copilote intelligent
            <br />
            <span className="bg-gradient-to-r from-primary to-chart-4 bg-clip-text text-transparent">
              de votre carrière.
            </span>
          </h1>
          <p className="mt-6 text-lg text-muted-foreground max-w-2xl mx-auto">
            CareerOS analyse les offres, mesure leur compatibilité avec votre profil, et vous
            aide à préparer chaque candidature. Vous gardez toujours le contrôle final.
          </p>
          <div className="mt-8 flex items-center justify-center gap-3">
            <Link to="/auth">
              <Button size="lg" className="h-11 px-6">
                Créer mon compte
                <ArrowRight className="ml-2 h-4 w-4" />
              </Button>
            </Link>
            <Link to="/auth">
              <Button size="lg" variant="outline" className="h-11 px-6">
                Se connecter
              </Button>
            </Link>
          </div>
        </section>

        <section className="mx-auto max-w-6xl px-6 pb-24">
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {features.map((f) => (
              <div
                key={f.title}
                className="group rounded-xl border border-border bg-card p-5 transition-colors hover:border-primary/40"
              >
                <div className="h-9 w-9 rounded-lg bg-primary/10 text-primary flex items-center justify-center">
                  <f.icon className="h-4 w-4" />
                </div>
                <h3 className="mt-4 font-medium">{f.title}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{f.desc}</p>
              </div>
            ))}
          </div>
        </section>
      </main>

      <footer className="relative z-10 border-t border-border/50">
        <div className="mx-auto max-w-6xl px-6 h-14 flex items-center justify-between text-xs text-muted-foreground">
          <span>© {new Date().getFullYear()} CareerOS</span>
          <span>Vous restez responsable de chaque envoi.</span>
        </div>
      </footer>
    </div>
  );
}
