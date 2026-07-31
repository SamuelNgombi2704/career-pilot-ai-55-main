// Client-side PDF → text extraction using pdfjs-dist.
// Loaded only from browser code (documents page); pdfjs needs a Worker.
import * as pdfjs from "pdfjs-dist";
// @ts-ignore - Vite worker URL import
import PdfWorker from "pdfjs-dist/build/pdf.worker.min.mjs?url";

pdfjs.GlobalWorkerOptions.workerSrc = PdfWorker as unknown as string;

export async function extractPdfText(file: File): Promise<string> {
  const buf = await file.arrayBuffer();
  const doc = await pdfjs.getDocument({ data: buf }).promise;
  const chunks: string[] = [];
  for (let i = 1; i <= doc.numPages; i++) {
    const page = await doc.getPage(i);
    const content = await page.getTextContent();
    const text = content.items
      .map((it) => ("str" in it ? (it as { str: string }).str : ""))
      .join(" ");
    chunks.push(text);
  }
  return chunks.join("\n\n");
}
