import "@/lib/math-sum-precise-polyfill";
import { Document, Page, Text, View, StyleSheet, Link, Svg, Path } from "@react-pdf/renderer";
import type { ResumeContent } from "@/lib/resume-schema";

const dateRange = (s?: string, e?: string) => [s, e].filter(Boolean).join(" — ");

/* ---------- Tiny SVG icon set (24x24 viewBox) ---------- */
type IconName = "mail" | "phone" | "map" | "link" | "briefcase" | "graduation" | "spark" | "code" | "globe" | "award" | "user";
const ICONS: Record<IconName, string> = {
  mail: "M4 6h16v12H4z M4 6l8 7 8-7",
  phone: "M4 4h4l2 5-2 1a12 12 0 006 6l1-2 5 2v4a2 2 0 01-2 2A18 18 0 012 6a2 2 0 012-2z",
  map: "M12 2C8 2 5 5 5 9c0 5 7 13 7 13s7-8 7-13c0-4-3-7-7-7z M12 11a2 2 0 100-4 2 2 0 000 4z",
  link: "M10 14a5 5 0 007 0l3-3a5 5 0 00-7-7l-1 1 M14 10a5 5 0 00-7 0l-3 3a5 5 0 007 7l1-1",
  briefcase: "M3 8h18v12H3z M8 8V6a2 2 0 012-2h4a2 2 0 012 2v2 M3 13h18",
  graduation: "M2 9l10-5 10 5-10 5-10-5z M6 11v5c0 1 3 3 6 3s6-2 6-3v-5",
  spark: "M12 2l2 6 6 2-6 2-2 6-2-6-6-2 6-2 2-6z",
  code: "M8 8l-4 4 4 4 M16 8l4 4-4 4 M14 4l-4 16",
  globe: "M12 2a10 10 0 100 20 10 10 0 000-20z M2 12h20 M12 2c3 3 3 17 0 20 M12 2c-3 3-3 17 0 20",
  award: "M12 2a6 6 0 100 12 6 6 0 000-12z M9 13l-1 8 4-2 4 2-1-8",
  user: "M12 12a4 4 0 100-8 4 4 0 000 8z M4 22a8 8 0 0116 0",
};

function Icon({ name, size = 9, color = "#ffffff" }: { name: IconName; size?: number; color?: string }) {
  return (
    <Svg viewBox="0 0 24 24" width={size} height={size}>
      <Path d={ICONS[name]} stroke={color} strokeWidth={1.8} fill="none" strokeLinecap="round" strokeLinejoin="round" />
    </Svg>
  );
}

/* ===================== MODERN (two-column with dark sidebar) ===================== */
const BRAND = "#2563eb";
const BRAND_DARK = "#0f172a";
const ACCENTS = {
  blue: "#2563eb",
  emerald: "#059669",
  violet: "#7c3aed",
  rose: "#e11d48",
  slate: "#475569",
} as const;
const FONTS = { sans: "Helvetica", serif: "Times-Roman", mono: "Courier" } as const;
const DENSITY = {
  compact: { fontSize: 8.5, padding: 0 },
  balanced: { fontSize: 9.5, padding: 3 },
  spacious: { fontSize: 10, padding: 7 },
} as const;

const modern = StyleSheet.create({
  page: { flexDirection: "row", fontSize: 9.5, fontFamily: "Helvetica", color: "#0f172a" },
  sidebar: { width: "34%", backgroundColor: BRAND_DARK, color: "#e2e8f0", padding: 20 },
  main: { width: "66%", padding: 23 },
  name: { fontSize: 20, fontWeight: 700, color: "#ffffff", letterSpacing: -0.3 },
  role: { fontSize: 10.5, color: "#93c5fd", marginTop: 3 },
  divider: { height: 1, backgroundColor: "rgba(255,255,255,0.12)", marginVertical: 12 },
  sideH2: { fontSize: 9, fontWeight: 700, letterSpacing: 1.4, color: "#60a5fa", textTransform: "uppercase", marginBottom: 6 },
  contactRow: { flexDirection: "row", alignItems: "center", marginBottom: 4, gap: 6 },
  contactText: { fontSize: 9, color: "#cbd5e1", flex: 1 },
  chipsWrap: { flexDirection: "row", flexWrap: "wrap" },
  chipDark: {
    fontSize: 8, paddingHorizontal: 6, paddingVertical: 2,
    backgroundColor: "rgba(96,165,250,0.15)", color: "#dbeafe",
    borderRadius: 3, marginRight: 4, marginBottom: 4,
  },
  sideText: { fontSize: 9, color: "#cbd5e1", lineHeight: 1.5, marginBottom: 6 },
  mainH2Row: { flexDirection: "row", alignItems: "center", gap: 6, marginBottom: 8 },
  mainH2Badge: { width: 18, height: 18, borderRadius: 4, backgroundColor: BRAND, alignItems: "center", justifyContent: "center" },
  mainH2: { fontSize: 11, fontWeight: 700, letterSpacing: 0.6, color: BRAND_DARK, textTransform: "uppercase" },
  section: { marginBottom: 10 },
  item: { marginBottom: 6 },
  itemRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "baseline" },
  itemTitle: { fontSize: 10.5, fontWeight: 700, color: BRAND_DARK },
  itemSub: { fontSize: 9.5, color: "#475569", marginTop: 1 },
  date: { fontSize: 8.5, color: "#64748b" },
  bullet: { flexDirection: "row", marginTop: 2 },
  bulletDot: { width: 10, fontSize: 9, color: BRAND },
  bulletText: { flex: 1, fontSize: 9.5, lineHeight: 1.45, color: "#334155" },
  summary: { fontSize: 10, lineHeight: 1.5, color: "#334155" },
});

function ModernResume({ c }: { c: ResumeContent }) {
  const h = c.header;
  const accent = ACCENTS[c.style.accentColor];
  const density = DENSITY[c.style.density];
  const sidebarBackground =
    c.style.sidebar === "accent" ? accent : c.style.sidebar === "light" ? "#475569" : BRAND_DARK;
  const sidebarAccent = c.style.sidebar === "accent" ? "#ffffff" : accent;
  const contact: { icon: IconName; text: string; url?: string }[] = [];
  if (h.email) contact.push({ icon: "mail", text: h.email, url: `mailto:${h.email}` });
  if (h.phone) contact.push({ icon: "phone", text: h.phone });
  if (h.location) contact.push({ icon: "map", text: h.location });
  h.links.forEach((l) => contact.push({ icon: "link", text: l.label, url: l.url }));

  return (
    <Page size="A4" style={[modern.page, { fontFamily: FONTS[c.style.font], fontSize: density.fontSize }]} wrap={false}>
      {/* Sidebar */}
      <View style={[modern.sidebar, { backgroundColor: sidebarBackground, padding: 20 + density.padding }]}>
        <Text style={modern.name}>{h.name}</Text>
        {h.title ? <Text style={[modern.role, { color: sidebarAccent }]}>{h.title}</Text> : null}
        <View style={modern.divider} />

        <Text style={[modern.sideH2, { color: sidebarAccent }]}>Contact</Text>
        {contact.map((c, i) => (
          <View key={i} style={modern.contactRow}>
            <Icon name={c.icon} color={sidebarAccent} />
            {c.url ? (
              <Link src={c.url} style={modern.contactText}>{c.text}</Link>
            ) : (
              <Text style={modern.contactText}>{c.text}</Text>
            )}
          </View>
        ))}

        {c.skills.length ? (
          <>
            <View style={modern.divider} />
            <Text style={[modern.sideH2, { color: sidebarAccent }]}>Compétences</Text>
            <View style={modern.chipsWrap}>
              {c.skills.map((s, i) => (
                <Text key={i} style={[modern.chipDark, { backgroundColor: `${sidebarAccent}26`, color: "#ffffff" }]}>{s}</Text>
              ))}
            </View>
          </>
        ) : null}

        {c.languages.length ? (
          <>
            <View style={modern.divider} />
            <Text style={[modern.sideH2, { color: sidebarAccent }]}>Langues</Text>
            {c.languages.map((l, i) => (<Text key={i} style={modern.sideText}>• {l}</Text>))}
          </>
        ) : null}

        {c.certifications.length ? (
          <>
            <View style={modern.divider} />
            <Text style={[modern.sideH2, { color: sidebarAccent }]}>Certifications</Text>
            {c.certifications.map((cert, i) => (<Text key={i} style={modern.sideText}>• {cert}</Text>))}
          </>
        ) : null}
      </View>

      {/* Main */}
      <View style={modern.main}>
        {c.summary ? (
          <View style={modern.section}>
            <H2 icon="user" label="Profil" accent={accent} />
            <Text style={modern.summary}>{c.summary}</Text>
          </View>
        ) : null}

        {c.experiences.length ? (
          <View style={modern.section}>
            <H2 icon="briefcase" label="Expérience" accent={accent} />
            {c.experiences.map((e, i) => (
              <View key={i} style={modern.item} wrap={false}>
                <View style={modern.itemRow}>
                  <Text style={[modern.itemTitle, { color: accent }]}>{e.role}</Text>
                  <Text style={modern.date}>{dateRange(e.start, e.end)}</Text>
                </View>
                <Text style={modern.itemSub}>{e.company}{e.location ? ` · ${e.location}` : ""}</Text>
                {e.bullets.map((b, j) => (
                  <View key={j} style={modern.bullet}>
                    <Text style={[modern.bulletDot, { color: accent }]}>▹</Text>
                    <Text style={modern.bulletText}>{b.text}</Text>
                  </View>
                ))}
              </View>
            ))}
          </View>
        ) : null}

        {c.projects.length ? (
          <View style={modern.section}>
            <H2 icon="code" label="Projets" accent={accent} />
            {c.projects.map((p, i) => (
              <View key={i} style={modern.item} wrap={false}>
                <View style={modern.itemRow}>
                  <Text style={[modern.itemTitle, { color: accent }]}>{p.name}</Text>
                  {p.link ? <Link src={p.link} style={modern.date}>{p.link}</Link> : null}
                </View>
                {p.tech.length ? <Text style={modern.itemSub}>{p.tech.join(" · ")}</Text> : null}
                {p.bullets.map((b, j) => (
                  <View key={j} style={modern.bullet}>
                    <Text style={[modern.bulletDot, { color: accent }]}>▹</Text>
                    <Text style={modern.bulletText}>{b.text}</Text>
                  </View>
                ))}
              </View>
            ))}
          </View>
        ) : null}

        {c.education.length ? (
          <View style={modern.section}>
            <H2 icon="graduation" label="Formation" accent={accent} />
            {c.education.map((ed, i) => (
              <View key={i} style={modern.item}>
                <View style={modern.itemRow}>
                  <Text style={[modern.itemTitle, { color: accent }]}>{ed.degree}{ed.field ? ` — ${ed.field}` : ""}</Text>
                  <Text style={modern.date}>{dateRange(ed.start, ed.end)}</Text>
                </View>
                <Text style={modern.itemSub}>{ed.school}</Text>
              </View>
            ))}
          </View>
        ) : null}
      </View>
    </Page>
  );
}

function H2({ icon, label, accent }: { icon: IconName; label: string; accent: string }) {
  return (
    <View style={modern.mainH2Row}>
      <View style={[modern.mainH2Badge, { backgroundColor: accent }]}><Icon name={icon} color="#ffffff" size={10} /></View>
      <Text style={[modern.mainH2, { color: accent }]}>{label}</Text>
    </View>
  );
}

/* ===================== MINIMAL ===================== */
const minimal = StyleSheet.create({
  page: { padding: 36, fontSize: 9, fontFamily: "Times-Roman", color: "#111" },
  center: { textAlign: "center" },
  name: { fontSize: 22, fontWeight: 700, letterSpacing: 2, textTransform: "uppercase" },
  role: { fontSize: 10.5, marginTop: 4, fontStyle: "italic", color: "#444" },
  meta: { fontSize: 9.5, color: "#555", marginTop: 6 },
  rule: { height: 0.7, backgroundColor: "#111", marginVertical: 9 },
  h2: { fontSize: 10.5, fontWeight: 700, letterSpacing: 2, textTransform: "uppercase", marginBottom: 6, textAlign: "center" },
  item: { marginBottom: 5 },
  row: { flexDirection: "row", justifyContent: "space-between" },
  itemTitle: { fontSize: 10.5, fontWeight: 700 },
  itemSub: { fontSize: 10, fontStyle: "italic" },
  date: { fontSize: 9.5, color: "#555" },
  bullet: { flexDirection: "row", marginTop: 2 },
  bulletDot: { width: 10 },
  bulletText: { flex: 1, fontSize: 8.5, lineHeight: 1.25 },
  summary: { fontSize: 9, lineHeight: 1.3, textAlign: "justify" },
});

function MinimalResume({ c }: { c: ResumeContent }) {
  const density = DENSITY[c.style.density];
  const accent = ACCENTS[c.style.accentColor];
  const parts = [c.header.email, c.header.phone, c.header.location].filter(Boolean).join("  ·  ");
  return (
    <Page size="A4" style={[minimal.page, {
      fontFamily: FONTS[c.style.font],
      fontSize: density.fontSize,
      padding: 32 + density.padding,
      color: accent,
    }]} wrap={false}>
      <View style={minimal.center}>
        <Text style={minimal.name}>{c.header.name}</Text>
        {c.header.title ? <Text style={minimal.role}>{c.header.title}</Text> : null}
        <Text style={minimal.meta}>
          {parts}
          {c.header.links.length ? "  ·  " : ""}
          {c.header.links.map((l, i) => (
            <Text key={i}>{i > 0 ? "  ·  " : ""}<Link src={l.url}>{l.label}</Link></Text>
          ))}
        </Text>
      </View>
      <View style={minimal.rule} />

      {c.summary ? (<><Text style={minimal.h2}>Profil</Text><Text style={minimal.summary}>{c.summary}</Text><View style={minimal.rule} /></>) : null}

      {c.experiences.length ? (
        <>
          <Text style={minimal.h2}>Expérience</Text>
          {c.experiences.map((e, i) => (
            <View key={i} style={minimal.item} wrap={false}>
              <View style={minimal.row}>
                <Text style={minimal.itemTitle}>{e.role} — {e.company}</Text>
                <Text style={minimal.date}>{dateRange(e.start, e.end)}</Text>
              </View>
              {e.location ? <Text style={minimal.itemSub}>{e.location}</Text> : null}
              {e.bullets.map((b, j) => (
                <View key={j} style={minimal.bullet}><Text style={minimal.bulletDot}>—</Text><Text style={minimal.bulletText}>{b.text}</Text></View>
              ))}
            </View>
          ))}
          <View style={minimal.rule} />
        </>
      ) : null}

      {c.projects.length ? (
        <>
          <Text style={minimal.h2}>Projets</Text>
          {c.projects.map((p, i) => (
            <View key={i} style={minimal.item} wrap={false}>
              <Text style={minimal.itemTitle}>{p.name}</Text>
              {p.tech.length ? <Text style={minimal.itemSub}>{p.tech.join(" · ")}</Text> : null}
              {p.bullets.map((b, j) => (<View key={j} style={minimal.bullet}><Text style={minimal.bulletDot}>—</Text><Text style={minimal.bulletText}>{b.text}</Text></View>))}
            </View>
          ))}
          <View style={minimal.rule} />
        </>
      ) : null}

      {c.education.length ? (
        <>
          <Text style={minimal.h2}>Formation</Text>
          {c.education.map((ed, i) => (
            <View key={i} style={minimal.item}>
              <View style={minimal.row}>
                <Text style={minimal.itemTitle}>{ed.degree}{ed.field ? ` — ${ed.field}` : ""}</Text>
                <Text style={minimal.date}>{dateRange(ed.start, ed.end)}</Text>
              </View>
              <Text style={minimal.itemSub}>{ed.school}</Text>
            </View>
          ))}
        </>
      ) : null}

      {c.skills.length ? (<><View style={minimal.rule} /><Text style={minimal.h2}>Compétences</Text><Text style={minimal.summary}>{c.skills.join("  ·  ")}</Text></>) : null}
      {c.languages.length ? (<><View style={minimal.rule} /><Text style={minimal.h2}>Langues</Text><Text style={minimal.summary}>{c.languages.join("  ·  ")}</Text></>) : null}
      {c.certifications.length ? (<><View style={minimal.rule} /><Text style={minimal.h2}>Certifications</Text><Text style={minimal.summary}>{c.certifications.join("  ·  ")}</Text></>) : null}
    </Page>
  );
}

/* ===================== ATS ===================== */
const ats = StyleSheet.create({
  page: { padding: 30, fontSize: 8.5, fontFamily: "Helvetica", color: "#000" },
  name: { fontSize: 18, fontWeight: 700 },
  role: { fontSize: 11, marginTop: 2 },
  meta: { fontSize: 10, marginTop: 4 },
  section: { marginTop: 8 },
  h2: { fontSize: 10, fontWeight: 700, marginBottom: 3, textTransform: "uppercase" },
  item: { marginBottom: 5 },
  row: { flexDirection: "row", justifyContent: "space-between" },
  itemTitle: { fontSize: 11, fontWeight: 700 },
  itemSub: { fontSize: 10.5 },
  date: { fontSize: 10 },
  bullet: { flexDirection: "row", marginTop: 2 },
  bulletDot: { width: 10 },
  bulletText: { flex: 1, fontSize: 8.5, lineHeight: 1.2 },
  summary: { fontSize: 8.5, lineHeight: 1.25 },
});

function AtsResume({ c }: { c: ResumeContent }) {
  const density = DENSITY[c.style.density];
  const accent = ACCENTS[c.style.accentColor];
  const parts = [
    c.header.email,
    c.header.phone,
    c.header.location,
    ...c.header.links.map((link) => `${link.label}: ${link.url}`),
  ].filter(Boolean).join(" | ");
  return (
    <Page size="A4" style={[ats.page, {
      fontFamily: FONTS[c.style.font],
      fontSize: density.fontSize,
      padding: 27 + density.padding,
    }]} wrap={false}>
      <Text style={[ats.name, { color: accent }]}>{c.header.name}</Text>
      {c.header.title ? <Text style={[ats.role, { color: accent }]}>{c.header.title}</Text> : null}
      <Text style={ats.meta}>{parts}</Text>

      {c.summary ? (<View style={ats.section}><Text style={[ats.h2, { color: accent }]}>Summary</Text><Text style={ats.summary}>{c.summary}</Text></View>) : null}
      {c.skills.length ? (<View style={ats.section}><Text style={[ats.h2, { color: accent }]}>Skills</Text><Text style={ats.summary}>{c.skills.join(", ")}</Text></View>) : null}
      {c.experiences.length ? (
        <View style={ats.section}>
          <Text style={[ats.h2, { color: accent }]}>Experience</Text>
          {c.experiences.map((e, i) => (
            <View key={i} style={ats.item} wrap={false}>
              <View style={ats.row}><Text style={[ats.itemTitle, { color: accent }]}>{e.role} — {e.company}</Text><Text style={ats.date}>{dateRange(e.start, e.end)}</Text></View>
              {e.bullets.map((b, j) => (<View key={j} style={ats.bullet}><Text style={[ats.bulletDot, { color: accent }]}>•</Text><Text style={ats.bulletText}>{b.text}</Text></View>))}
            </View>
          ))}
        </View>
      ) : null}
      {c.projects.length ? (
        <View style={ats.section}>
          <Text style={[ats.h2, { color: accent }]}>Projects</Text>
          {c.projects.map((project, index) => (
            <View key={index} style={ats.item}>
              <Text style={[ats.itemTitle, { color: accent }]}>{project.name}</Text>
              {project.tech.length ? <Text style={ats.itemSub}>{project.tech.join(", ")}</Text> : null}
              {project.bullets.map((bullet, bulletIndex) => (
                <View key={bulletIndex} style={ats.bullet}>
                  <Text style={[ats.bulletDot, { color: accent }]}>•</Text>
                  <Text style={ats.bulletText}>{bullet.text}</Text>
                </View>
              ))}
            </View>
          ))}
        </View>
      ) : null}
      {c.education.length ? (
        <View style={ats.section}>
          <Text style={[ats.h2, { color: accent }]}>Education</Text>
          {c.education.map((ed, i) => (
            <View key={i} style={ats.item}>
              <View style={ats.row}><Text style={[ats.itemTitle, { color: accent }]}>{ed.degree}{ed.field ? ` — ${ed.field}` : ""}</Text><Text style={ats.date}>{dateRange(ed.start, ed.end)}</Text></View>
              <Text style={ats.itemSub}>{ed.school}</Text>
            </View>
          ))}
        </View>
      ) : null}
      {c.languages.length ? (
        <View style={ats.section}>
          <Text style={[ats.h2, { color: accent }]}>Languages</Text>
          <Text style={ats.summary}>{c.languages.join(", ")}</Text>
        </View>
      ) : null}
      {c.certifications.length ? (
        <View style={ats.section}>
          <Text style={[ats.h2, { color: accent }]}>Certifications</Text>
          <Text style={ats.summary}>{c.certifications.join(", ")}</Text>
        </View>
      ) : null}
    </Page>
  );
}

export function ResumeDocument({ content, template }: { content: ResumeContent; template: string }) {
  return (
    <Document title={`${content.header.name} — CV`} author={content.header.name}>
      {template === "minimal" ? (
        <MinimalResume c={content} />
      ) : template === "ats" ? (
        <AtsResume c={content} />
      ) : (
        <ModernResume c={content} />
      )}
    </Document>
  );
}
