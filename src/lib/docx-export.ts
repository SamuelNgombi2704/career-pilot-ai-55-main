import type { ResumeContent } from "./resume-schema";

export async function downloadResumeDocx(content: ResumeContent, fileName: string) {
  const { Document, HeadingLevel, Packer, Paragraph, TextRun } = await import("docx");
  const children: InstanceType<typeof Paragraph>[] = [];
  const heading = (text: string) =>
    children.push(new Paragraph({ text, heading: HeadingLevel.HEADING_2, spacing: { before: 220, after: 80 } }));
  const bullet = (text: string) =>
    children.push(new Paragraph({ text, bullet: { level: 0 }, spacing: { after: 40 } }));

  children.push(
    new Paragraph({
      children: [new TextRun({ text: content.header.name, bold: true, size: 34 })],
      spacing: { after: 60 },
    }),
    new Paragraph({ text: content.header.title, spacing: { after: 60 } }),
    new Paragraph({
      text: [content.header.email, content.header.phone, content.header.location]
        .filter(Boolean)
        .join(" | "),
      spacing: { after: 100 },
    }),
  );

  if (content.summary) {
    heading("Profil");
    children.push(new Paragraph({ text: content.summary }));
  }
  if (content.skills.length) {
    heading("Compétences");
    children.push(new Paragraph({ text: content.skills.join(" | ") }));
  }
  if (content.experiences.length) {
    heading("Expérience professionnelle");
    for (const experience of content.experiences) {
      children.push(
        new Paragraph({
          children: [
            new TextRun({ text: `${experience.role} - ${experience.company}`, bold: true }),
            new TextRun({ text: `  ${[experience.start, experience.end].filter(Boolean).join(" - ")}` }),
          ],
          spacing: { before: 100, after: 40 },
        }),
      );
      experience.bullets.forEach((item) => bullet(item.text));
    }
  }
  if (content.projects.length) {
    heading("Projets");
    for (const project of content.projects) {
      children.push(new Paragraph({ children: [new TextRun({ text: project.name, bold: true })] }));
      if (project.tech.length) children.push(new Paragraph({ text: project.tech.join(" | ") }));
      project.bullets.forEach((item) => bullet(item.text));
    }
  }
  if (content.education.length) {
    heading("Formation");
    for (const education of content.education) {
      children.push(new Paragraph({ text: `${education.degree} - ${education.school}` }));
    }
  }
  if (content.certifications.length) {
    heading("Certifications");
    content.certifications.forEach(bullet);
  }
  if (content.languages.length) {
    heading("Langues");
    children.push(new Paragraph({ text: content.languages.join(" | ") }));
  }

  const document = new Document({ sections: [{ children }] });
  const blob = await Packer.toBlob(document);
  const url = URL.createObjectURL(blob);
  const link = window.document.createElement("a");
  link.href = url;
  link.download = `${sanitizeFileName(fileName.replace(/\.pdf$/i, ""))}.docx`;
  link.click();
  URL.revokeObjectURL(url);
}

function sanitizeFileName(value: string) {
  return value
    .replace(/[<>:"/\\|?*]/g, "_")
    .split("")
    .map((character) => (character.charCodeAt(0) < 32 ? "_" : character))
    .join("");
}
