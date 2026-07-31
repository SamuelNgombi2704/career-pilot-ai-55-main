import "@/lib/math-sum-precise-polyfill";
import { Document, Page, Text, View, StyleSheet } from "@react-pdf/renderer";
import type { CoverLetterContent } from "@/lib/cover-letter-schema";

const styles = {
  modern: StyleSheet.create({
    page: { padding: 48, fontSize: 11, fontFamily: "Helvetica", color: "#111827", lineHeight: 1.55 },
    header: { marginBottom: 24 },
    name: { fontSize: 18, fontWeight: 700, letterSpacing: -0.3 },
    meta: { fontSize: 9.5, color: "#6b7280", marginTop: 4 },
    recipient: { marginTop: 30, fontSize: 10.5, color: "#374151" },
    subject: { marginTop: 22, fontSize: 11.5, fontWeight: 700 },
    greeting: { marginTop: 18 },
    para: { marginTop: 12, textAlign: "justify" },
    closing: { marginTop: 24 },
  }),
  classic: StyleSheet.create({
    page: { padding: 60, fontSize: 11, fontFamily: "Times-Roman", color: "#111", lineHeight: 1.6 },
    header: { textAlign: "right" },
    name: { fontSize: 14, fontWeight: 700 },
    meta: { fontSize: 10, color: "#333", marginTop: 2 },
    recipient: { marginTop: 40, fontSize: 11 },
    subject: { marginTop: 22, fontSize: 11, fontWeight: 700, textDecoration: "underline" },
    greeting: { marginTop: 20 },
    para: { marginTop: 12, textAlign: "justify" },
    closing: { marginTop: 26 },
  }),
  minimal: StyleSheet.create({
    page: { padding: 56, fontSize: 10.5, fontFamily: "Helvetica", color: "#000", lineHeight: 1.5 },
    header: {},
    name: { fontSize: 15, fontWeight: 700 },
    meta: { fontSize: 9, color: "#555", marginTop: 2 },
    recipient: { marginTop: 28, fontSize: 10 },
    subject: { marginTop: 20, fontSize: 11, fontWeight: 700 },
    greeting: { marginTop: 16 },
    para: { marginTop: 10 },
    closing: { marginTop: 20 },
  }),
};

export function CoverLetterDocument({
  content,
  template = "modern",
}: {
  content: CoverLetterContent;
  template?: string;
}) {
  const s = styles[(template as keyof typeof styles) in styles ? (template as keyof typeof styles) : "modern"];
  const senderMeta = [content.sender.email, content.sender.phone, content.sender.location].filter(Boolean).join(" · ");
  const recipientLines = [
    content.recipient.name,
    content.recipient.role,
    content.recipient.company,
    content.recipient.address,
  ].filter(Boolean);

  return (
    <Document>
      <Page size="A4" style={s.page}>
        <View style={s.header}>
          <Text style={s.name}>{content.sender.name}</Text>
          {senderMeta && <Text style={s.meta}>{senderMeta}</Text>}
        </View>
        {recipientLines.length > 0 && (
          <View style={s.recipient}>
            {recipientLines.map((l, i) => (
              <Text key={i}>{l}</Text>
            ))}
          </View>
        )}
        {content.subject && <Text style={s.subject}>Objet : {content.subject}</Text>}
        <Text style={s.greeting}>{content.greeting}</Text>
        {content.paragraphs.map((p, i) => (
          <Text key={i} style={s.para}>{p}</Text>
        ))}
        <Text style={s.closing}>{content.closing}</Text>
        <Text style={{ marginTop: 6 }}>{content.sender.name}</Text>
      </Page>
    </Document>
  );
}
