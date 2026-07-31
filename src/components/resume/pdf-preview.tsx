import "@/lib/math-sum-precise-polyfill";
import { pdf } from "@react-pdf/renderer";
import { ResumeDocument } from "./templates";
import type { ResumeContent } from "@/lib/resume-schema";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Download, Eye, FileType2, Loader2 } from "lucide-react";
import { useEffect, useRef, useState } from "react";

export default function PdfPreview({
  content,
  template,
  fileName,
}: {
  content: ResumeContent;
  template: string;
  fileName: string;
}) {
  const [blobUrl, setBlobUrl] = useState<string>();
  const [error, setError] = useState<string>();
  const [fullPreviewOpen, setFullPreviewOpen] = useState(false);

  useEffect(() => {
    let cancelled = false;
    let currentUrl: string | undefined;
    const timer = window.setTimeout(async () => {
      try {
        setError(undefined);
        const blob = await pdf(
          <ResumeDocument content={content} template={template} />,
        ).toBlob();
        if (cancelled) return;
        currentUrl = URL.createObjectURL(blob);
        setBlobUrl((previous) => {
          if (previous) URL.revokeObjectURL(previous);
          return currentUrl;
        });
      } catch (renderError) {
        if (!cancelled) {
          setError(renderError instanceof Error ? renderError.message : "Rendu PDF impossible");
        }
      }
    }, 400);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
      if (currentUrl) URL.revokeObjectURL(currentUrl);
    };
  }, [content, template]);

  function download() {
    if (!blobUrl) return;
    const link = document.createElement("a");
    link.href = blobUrl;
    link.download = sanitizeFileName(fileName);
    link.click();
  }

  return (
    <div className="h-full flex flex-col">
      <div className="p-3 border-b border-border bg-background/60 flex justify-end gap-2">
        <Button
          size="sm"
          variant="outline"
          onClick={() => void import("@/lib/docx-export").then(({ downloadResumeDocx }) => downloadResumeDocx(content, fileName))}
        >
          <FileType2 className="mr-1 h-4 w-4" /> DOCX
        </Button>
        <Button
          size="sm"
          variant="outline"
          disabled={!blobUrl}
          onClick={() => setFullPreviewOpen(true)}
        >
          <Eye className="h-4 w-4 mr-1" /> Aperçu complet
        </Button>
        <Button size="sm" disabled={!blobUrl} onClick={download}>
          {!blobUrl ? <Loader2 className="h-4 w-4 mr-1 animate-spin" /> : <Download className="h-4 w-4 mr-1" />}
          {!blobUrl ? "Préparation…" : "Télécharger PDF"}
        </Button>
      </div>
      <div className="flex-1 min-h-0 bg-zinc-200">
        {error ? (
          <div className="m-3 rounded-md bg-destructive/10 p-3 text-sm text-destructive text-center">
            Le téléchargement PDF est indisponible : {error}
          </div>
        ) : blobUrl ? (
          <RenderedPdf blobUrl={blobUrl} />
        ) : (
          <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
            <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Mise à jour de l'aperçu…
          </div>
        )}
      </div>
      <Dialog open={fullPreviewOpen} onOpenChange={setFullPreviewOpen}>
        <DialogContent className="flex h-[94vh] max-w-5xl flex-col overflow-hidden p-0">
          <DialogHeader className="border-b px-5 py-3">
            <DialogTitle>Aperçu complet — {fileName}</DialogTitle>
          </DialogHeader>
          <div className="min-h-0 flex-1 bg-zinc-200">
            {blobUrl && <RenderedPdf blobUrl={blobUrl} />}
          </div>
          <div className="flex justify-end gap-2 border-t bg-background px-5 py-3">
            <Button variant="outline" onClick={() => setFullPreviewOpen(false)}>
              Fermer
            </Button>
            <Button onClick={download} disabled={!blobUrl}>
              <Download className="mr-1 h-4 w-4" /> Télécharger PDF
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function sanitizeFileName(value: string) {
  return value
    .replace(/[<>:"/\\|?*]/g, "_")
    .split("")
    .map((character) => (character.charCodeAt(0) < 32 ? "_" : character))
    .join("");
}

export function RenderedPdf({ blobUrl }: { blobUrl: string }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [renderError, setRenderError] = useState<string>();

  useEffect(() => {
    let cancelled = false;
    let loadingTask: { destroy: () => Promise<void> } | undefined;

    async function render() {
      try {
        setRenderError(undefined);
        const mapPrototype = Map.prototype as Map<unknown, unknown> & {
          getOrInsertComputed?: (
            key: unknown,
            callback: (key: unknown) => unknown,
          ) => unknown;
        };
        if (!mapPrototype.getOrInsertComputed) {
          mapPrototype.getOrInsertComputed = function (key, callback) {
            if (this.has(key)) return this.get(key);
            const value = callback(key);
            this.set(key, value);
            return value;
          };
        }
        const pdfjs = await import("pdfjs-dist");
        const workerUrl = (await import("pdfjs-dist/build/pdf.worker.min.mjs?url")).default;
        pdfjs.GlobalWorkerOptions.workerSrc = workerUrl;
        const task = pdfjs.getDocument({ url: blobUrl });
        loadingTask = task;
        const document = await task.promise;
        const container = containerRef.current;
        if (cancelled || !container) return;
        container.replaceChildren();

        for (let pageNumber = 1; pageNumber <= document.numPages; pageNumber += 1) {
          const page = await document.getPage(pageNumber);
          if (cancelled) return;
          const viewport = page.getViewport({ scale: 1.65 });
          const canvas = window.document.createElement("canvas");
          const context = canvas.getContext("2d");
          if (!context) throw new Error("Canvas indisponible");
          canvas.width = Math.ceil(viewport.width);
          canvas.height = Math.ceil(viewport.height);
          canvas.className = "block h-auto w-full bg-white shadow-lg";
          container.appendChild(canvas);
          await page.render({ canvas, canvasContext: context, viewport }).promise;
        }
      } catch (cause) {
        if (!cancelled) {
          setRenderError(cause instanceof Error ? cause.message : "Aperçu impossible");
        }
      }
    }

    void render();
    return () => {
      cancelled = true;
      void loadingTask?.destroy();
    };
  }, [blobUrl]);

  if (renderError) {
    return (
      <div className="m-4 rounded-md bg-destructive/10 p-3 text-center text-sm text-destructive">
        Aperçu indisponible : {renderError}
      </div>
    );
  }

  return (
    <div className="h-full overflow-auto p-4">
      <div ref={containerRef} className="mx-auto flex max-w-[850px] flex-col gap-4">
        <div className="flex min-h-72 items-center justify-center text-sm text-muted-foreground">
          <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Rendu de l'aperçu…
        </div>
      </div>
    </div>
  );
}

function LiveResumePreview({
  content,
  template,
}: {
  content: ResumeContent;
  template: string;
}) {
  const accent = PREVIEW_ACCENTS[content.style.accentColor];
  if (template === "modern") {
    const sidebarBackground =
      content.style.sidebar === "accent"
        ? accent
        : content.style.sidebar === "light"
          ? "#475569"
          : "#0f172a";
    const sidebarAccent = content.style.sidebar === "accent" ? "#ffffff" : accent;
    return (
      <article className="mx-auto grid min-h-[1120px] w-full max-w-[794px] grid-cols-[34%_66%] overflow-hidden bg-white text-slate-800 shadow-xl">
        <aside className="p-7 text-slate-200" style={{ backgroundColor: sidebarBackground }}>
          <h1 className="text-2xl font-bold text-white">{content.header.name || "Votre nom"}</h1>
          <p className="mt-1 text-sm" style={{ color: sidebarAccent }}>{content.header.title}</p>
          <div className="my-5 h-px bg-white/15" />
          <PreviewHeading color={sidebarAccent}>Contact</PreviewHeading>
          {[content.header.email, content.header.phone, content.header.location]
            .filter(Boolean)
            .map((value) => <p key={value} className="mb-2 break-words text-xs">{value}</p>)}
          {content.header.links.map((link) => (
            <p key={`${link.label}-${link.url}`} className="mb-2 break-words text-xs">{link.label}: {link.url}</p>
          ))}
          <div className="my-5 h-px bg-white/15" />
          <PreviewHeading color={sidebarAccent}>Compétences</PreviewHeading>
          <div className="flex flex-wrap gap-1.5">
            {content.skills.map((skill) => (
              <span key={skill} className="rounded px-2 py-1 text-[10px] text-white" style={{ backgroundColor: `${sidebarAccent}33` }}>{skill}</span>
            ))}
          </div>
          {content.languages.length > 0 && (
            <>
              <div className="my-5 h-px bg-white/15" />
              <PreviewHeading color={sidebarAccent}>Langues</PreviewHeading>
              {content.languages.map((language) => <p key={language} className="mb-2 text-xs">• {language}</p>)}
            </>
          )}
          {content.certifications.length > 0 && (
            <>
              <div className="my-5 h-px bg-white/15" />
              <PreviewHeading color={sidebarAccent}>Certifications</PreviewHeading>
              {content.certifications.map((certification) => <p key={certification} className="mb-2 text-xs">• {certification}</p>)}
            </>
          )}
        </aside>
        <main className="p-8">
          <ResumeBody content={content} accent={accent} />
        </main>
      </article>
    );
  }

  return (
    <article
      className={`mx-auto min-h-[1120px] w-full max-w-[794px] bg-white p-12 text-black shadow-xl ${
        template === "minimal" ? "font-serif" : "font-sans"
      }`}
    >
      <header className={template === "minimal" ? "text-center" : ""}>
        <h1 className={`font-bold ${template === "minimal" ? "text-3xl uppercase tracking-widest" : "text-2xl"}`} style={{ color: accent }}>
          {content.header.name || "Votre nom"}
        </h1>
        <p className="mt-1 text-sm" style={{ color: accent }}>{content.header.title}</p>
        <p className="mt-2 text-xs text-zinc-600">
          {[content.header.email, content.header.phone, content.header.location].filter(Boolean).join(" · ")}
        </p>
      </header>
      <div className="my-5 h-px" style={{ backgroundColor: accent }} />
      <ResumeBody content={content} centered={template === "minimal"} accent={accent} />
    </article>
  );
}

function ResumeBody({
  content,
  centered = false,
  accent,
}: {
  content: ResumeContent;
  centered?: boolean;
  accent: string;
}) {
  return (
    <div className="space-y-6">
      {content.summary && (
        <PreviewSection title="Profil" centered={centered} color={accent}>
          <p className="text-xs leading-relaxed text-zinc-700">{content.summary}</p>
        </PreviewSection>
      )}
      {content.experiences.length > 0 && (
        <PreviewSection title="Expérience" centered={centered} color={accent}>
          <div className="space-y-4">
            {content.experiences.map((experience, index) => (
              <div key={`${experience.company}-${index}`}>
                <div className="flex items-start justify-between gap-3">
                  <strong className="text-sm" style={{ color: accent }}>{experience.role} — {experience.company}</strong>
                  <span className="shrink-0 text-[10px] text-zinc-500">
                    {[experience.start, experience.end].filter(Boolean).join(" — ")}
                  </span>
                </div>
                {experience.location && <p className="text-[11px] italic text-zinc-500">{experience.location}</p>}
                <ul className="mt-1 space-y-1">
                  {experience.bullets.map((bullet, bulletIndex) => (
                    <li key={bulletIndex} className="flex gap-2 text-xs leading-relaxed text-zinc-700">
                      <span style={{ color: accent }}>•</span><span>{bullet.text}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </PreviewSection>
      )}
      {content.projects.length > 0 && (
        <PreviewSection title="Projets" centered={centered} color={accent}>
          <div className="space-y-4">
            {content.projects.map((project, index) => (
              <div key={`${project.name}-${index}`}>
                <strong className="text-sm" style={{ color: accent }}>{project.name}</strong>
                {project.tech.length > 0 && <p className="text-[11px] italic text-zinc-500">{project.tech.join(" · ")}</p>}
                <ul className="mt-1 space-y-1">
                  {project.bullets.map((bullet, bulletIndex) => (
                    <li key={bulletIndex} className="flex gap-2 text-xs leading-relaxed text-zinc-700">
                      <span style={{ color: accent }}>•</span><span>{bullet.text}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        </PreviewSection>
      )}
      {content.education.length > 0 && (
        <PreviewSection title="Formation" centered={centered} color={accent}>
          <div className="space-y-3">
            {content.education.map((education, index) => (
              <div key={`${education.school}-${index}`} className="flex justify-between gap-3">
                <div>
                  <strong className="text-sm" style={{ color: accent }}>{education.degree}</strong>
                  <p className="text-xs text-zinc-600">{education.school}</p>
                </div>
                <span className="shrink-0 text-[10px] text-zinc-500">
                  {[education.start, education.end].filter(Boolean).join(" — ")}
                </span>
              </div>
            ))}
          </div>
        </PreviewSection>
      )}
      {content.skills.length > 0 && (
        <PreviewSection title="Compétences" centered={centered} color={accent}>
          <p className="text-xs leading-relaxed">{content.skills.join(" · ")}</p>
        </PreviewSection>
      )}
    </div>
  );
}

function PreviewSection({
  title,
  centered,
  color,
  children,
}: {
  title: string;
  centered?: boolean;
  color: string;
  children: React.ReactNode;
}) {
  return (
    <section>
      <h2 className={`mb-2 text-xs font-bold uppercase tracking-widest ${centered ? "text-center" : ""}`} style={{ color }}>
        {title}
      </h2>
      {children}
    </section>
  );
}

function PreviewHeading({ children, color }: { children: React.ReactNode; color: string }) {
  return (
    <h2 className="mb-3 text-xs font-bold uppercase tracking-widest" style={{ color }}>
      {children}
    </h2>
  );
}

const PREVIEW_ACCENTS: Record<ResumeContent["style"]["accentColor"], string> = {
  blue: "#2563eb",
  emerald: "#059669",
  violet: "#7c3aed",
  rose: "#e11d48",
  slate: "#475569",
};
