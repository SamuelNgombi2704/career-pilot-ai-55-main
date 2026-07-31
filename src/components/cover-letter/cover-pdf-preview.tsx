import "@/lib/math-sum-precise-polyfill";
import { pdf } from "@react-pdf/renderer";
import { CoverLetterDocument } from "./cover-templates";
import type { CoverLetterContent } from "@/lib/cover-letter-schema";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { RenderedPdf } from "@/components/resume/pdf-preview";
import { Download, Eye, Loader2 } from "lucide-react";
import { useEffect, useState } from "react";

export default function CoverPdfPreview({
  content,
  template,
  fileName,
}: {
  content: CoverLetterContent;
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
          <CoverLetterDocument content={content} template={template} />,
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
    link.download = fileName.replace(/[<>:"/\\|?*\u0000-\u001f]/g, "_");
    link.click();
  }

  return (
    <div className="flex h-full flex-col">
      <div className="flex justify-end gap-2 border-b border-border bg-background/60 p-3">
        <Button
          size="sm"
          variant="outline"
          disabled={!blobUrl}
          onClick={() => setFullPreviewOpen(true)}
        >
          <Eye className="mr-1 h-4 w-4" /> Aperçu complet
        </Button>
        <Button size="sm" disabled={!blobUrl} onClick={download}>
          {!blobUrl ? (
            <Loader2 className="mr-1 h-4 w-4 animate-spin" />
          ) : (
            <Download className="mr-1 h-4 w-4" />
          )}
          {!blobUrl ? "Préparation…" : "Télécharger PDF"}
        </Button>
      </div>
      <div className="min-h-0 flex-1 bg-zinc-200">
        {error && (
          <div className="m-3 rounded-md bg-destructive/10 p-3 text-center text-sm text-destructive">
            Le téléchargement PDF est indisponible : {error}
          </div>
        )}
        {!error && blobUrl ? (
          <RenderedPdf blobUrl={blobUrl} />
        ) : !error ? (
          <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
            <Loader2 className="mr-2 h-4 w-4 animate-spin" /> Mise à jour de l'aperçu…
          </div>
        ) : null}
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

function LiveCoverLetter({
  content,
  template,
}: {
  content: CoverLetterContent;
  template: string;
}) {
  const recipient = [
    content.recipient.name,
    content.recipient.role,
    content.recipient.company,
    content.recipient.address,
  ].filter(Boolean);
  const classic = template === "classic";

  return (
    <article
      className={`mx-auto min-h-[1120px] w-full max-w-[794px] bg-white p-12 text-zinc-900 shadow-xl md:p-16 ${
        classic ? "font-serif" : "font-sans"
      }`}
    >
      <header className={classic ? "text-right" : ""}>
        <h1 className={`font-bold ${template === "modern" ? "text-xl text-blue-700" : "text-lg"}`}>
          {content.sender.name || "Votre nom"}
        </h1>
        <p className="mt-1 text-xs text-zinc-500">
          {[content.sender.email, content.sender.phone, content.sender.location]
            .filter(Boolean)
            .join(" · ")}
        </p>
      </header>

      {recipient.length > 0 && (
        <div className="mt-10 text-sm leading-relaxed text-zinc-700">
          {recipient.map((line) => <p key={line}>{line}</p>)}
        </div>
      )}

      {content.subject && (
        <p className={`mt-8 text-sm font-bold ${classic ? "underline" : ""}`}>
          Objet : {content.subject}
        </p>
      )}
      <p className="mt-7 text-sm">{content.greeting}</p>
      <div className="mt-5 space-y-5">
        {content.paragraphs.map((paragraph, index) => (
          <p key={index} className="text-justify text-sm leading-7">{paragraph}</p>
        ))}
      </div>
      <p className="mt-8 text-sm">{content.closing}</p>
      <p className="mt-2 text-sm font-medium">{content.sender.name}</p>
    </article>
  );
}
