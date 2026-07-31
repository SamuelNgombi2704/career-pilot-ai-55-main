import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { supabase } from "@/integrations/supabase/client";
import { PageHeader } from "@/components/page-header";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { EmptyState } from "@/components/empty-state";
import { ArrowLeft, Loader2, Save, Sparkles, Building2, MessageSquare, Trash2, Plus, CheckCircle2, AlertTriangle, Target, ExternalLink, CalendarPlus, Bell } from "lucide-react";
import { Progress } from "@/components/ui/progress";
import { useEffect, useMemo, useState } from "react";
import { toast } from "sonner";
import { simulateRecruiter } from "@/lib/recruiter.functions";
import { generateInterviewPrep, toggleInterviewItem } from "@/lib/interview.functions";
import { fetchCompanyIntel } from "@/lib/company-intel.functions";

export const Route = createFileRoute("/_authenticated/applications/$id")({
  head: () => ({ meta: [{ title: "Candidature — CareerOS" }] }),
  component: ApplicationWorkspace,
});

const STATUSES = [
  { key: "to_prepare", label: "À préparer" },
  { key: "ready", label: "Prête" },
  { key: "sent", label: "Envoyée" },
  { key: "interview_hr", label: "Entretien RH" },
  { key: "interview_tech", label: "Entretien technique" },
  { key: "offer", label: "Offre" },
  { key: "accepted", label: "Acceptée" },
  { key: "rejected", label: "Refus" },
  { key: "withdrawn", label: "Retirée" },
] as const;

type Checklist = { id: string; text: string; done: boolean }[];
type Contact = { name: string; role?: string; email?: string; phone?: string };
type Interview = { date: string; kind: string; notes?: string };

function ApplicationWorkspace() {
  const { id } = Route.useParams();
  const qc = useQueryClient();

  const { data, isLoading } = useQuery({
    queryKey: ["application-workspace", id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("applications")
        .select("*, job_offers(*)")
        .eq("id", id)
        .single();
      if (error) throw error;
      return data;
    },
  });

  const offerId = data?.offer_id ?? null;
  const { data: resumes = [] } = useQuery({
    queryKey: ["app-resumes", id, offerId],
    queryFn: async () => {
      const filters = offerId
        ? `application_id.eq.${id},offer_id.eq.${offerId}`
        : `application_id.eq.${id}`;
      const { data: rows } = await supabase.from("resumes").select("id, name").or(filters);
      return rows ?? [];
    },
    enabled: !!data,
  });

  const { data: covers = [] } = useQuery({
    queryKey: ["app-covers", id],
    queryFn: async () => {
      const { data } = await supabase
        .from("cover_letters")
        .select("id, name")
        .eq("application_id", id);
      return data ?? [];
    },
  });

  const [status, setStatus] = useState<string>("to_prepare");
  const [notes, setNotes] = useState("");
  const [checklist, setChecklist] = useState<Checklist>([]);
  const [contacts, setContacts] = useState<Contact[]>([]);
  const [interviews, setInterviews] = useState<Interview[]>([]);
  const [newTask, setNewTask] = useState("");

  useEffect(() => {
    if (!data) return;
    setStatus(data.status);
    setNotes(data.notes ?? "");
    setChecklist(Array.isArray(data.checklist) ? (data.checklist as Checklist) : []);
    setContacts(Array.isArray(data.contacts) ? (data.contacts as Contact[]) : []);
    setInterviews(Array.isArray(data.interview_dates) ? (data.interview_dates as Interview[]) : []);
  }, [data]);

  const save = useMutation({
    mutationFn: async () => {
      const now = new Date().toISOString();
      const patch: Record<string, unknown> = {
        status,
        notes,
        checklist: checklist as never,
        contacts: contacts as never,
        interview_dates: interviews as never,
      };
      if (status === "sent" && !data?.sent_at) patch.sent_at = now;
      if (["interview_hr", "interview_tech", "rejected", "offer", "accepted"].includes(status) && !data?.responded_at) {
        patch.responded_at = now;
      }
      const { error } = await supabase.from("applications").update(patch as never).eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => {
      toast.success("Enregistré");
      qc.invalidateQueries({ queryKey: ["application-workspace", id] });
      qc.invalidateQueries({ queryKey: ["applications-full"] });
    },
    onError: (e: Error) => toast.error(e.message),
  });

  if (isLoading || !data) {
    return (
      <div>
        <PageHeader title="Chargement…" />
        <div className="p-6 flex items-center gap-2 text-sm text-muted-foreground">
          <Loader2 className="h-4 w-4 animate-spin" /> Chargement…
        </div>
      </div>
    );
  }

  const offer = data.job_offers;
  const title = offer ? `${offer.title} — ${offer.company}` : "Candidature";

  return (
    <div>
      <PageHeader
        title={title}
        subtitle="Workspace complet : suivi, checklist, entretiens, simulation recruteur, prep entretien, intel entreprise."
        actions={
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="sm" asChild>
              <Link to="/applications"><ArrowLeft className="h-4 w-4 mr-1" /> Retour</Link>
            </Button>
            <Button size="sm" onClick={() => save.mutate()} disabled={save.isPending}>
              {save.isPending ? <Loader2 className="h-4 w-4 mr-1 animate-spin" /> : <Save className="h-4 w-4 mr-1" />}
              Enregistrer
            </Button>
          </div>
        }
      />

      <div className="p-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <div className="space-y-6 min-w-0">
          <Tabs defaultValue="overview">
            <TabsList className="w-full justify-start overflow-x-auto">
              <TabsTrigger value="overview">Vue d'ensemble</TabsTrigger>
              <TabsTrigger value="checklist">Checklist</TabsTrigger>
              <TabsTrigger value="documents">Documents</TabsTrigger>
              <TabsTrigger value="contacts">Contacts</TabsTrigger>
              <TabsTrigger value="interviews">Entretiens</TabsTrigger>
              <TabsTrigger value="recruiter">Simulation recruteur</TabsTrigger>
              <TabsTrigger value="prep">Prep entretien</TabsTrigger>
              <TabsTrigger value="company">Intel entreprise</TabsTrigger>
            </TabsList>

            <TabsContent value="overview" className="mt-4 space-y-4">
              {offer && <OfferSynthesisCard offer={offer} />}
              <div className="grid sm:grid-cols-3 gap-3">
                <StatCard label="Statut" value={STATUSES.find((s) => s.key === status)?.label ?? status} />
                <StatCard label="CVs liés" value={String(resumes.length)} />
                <StatCard label="Lettres liées" value={String(covers.length)} />
              </div>
              <Card className="p-4">
                <Label>Notes</Label>
                <Textarea rows={8} value={notes} onChange={(e) => setNotes(e.target.value)}
                  placeholder="Vos observations, insights recruteur, décisions…" />
              </Card>
            </TabsContent>

            <TabsContent value="checklist" className="mt-4">
              <Card className="p-4 space-y-3">
                <div className="flex gap-2">
                  <Input value={newTask} onChange={(e) => setNewTask(e.target.value)}
                    placeholder="Nouvelle tâche…"
                    onKeyDown={(e) => {
                      if (e.key === "Enter" && newTask.trim()) {
                        setChecklist([...checklist, { id: crypto.randomUUID(), text: newTask.trim(), done: false }]);
                        setNewTask("");
                      }
                    }} />
                  <Button size="sm" onClick={() => {
                    if (!newTask.trim()) return;
                    setChecklist([...checklist, { id: crypto.randomUUID(), text: newTask.trim(), done: false }]);
                    setNewTask("");
                  }}><Plus className="h-4 w-4" /></Button>
                </div>
                <div className="space-y-1.5">
                  {checklist.length === 0 && <p className="text-sm text-muted-foreground">Aucune tâche.</p>}
                  {checklist.map((t) => (
                    <div key={t.id} className="flex items-center gap-2 py-1">
                      <Checkbox checked={t.done}
                        onCheckedChange={(v) => setChecklist(checklist.map((x) => x.id === t.id ? { ...x, done: !!v } : x))} />
                      <span className={`flex-1 text-sm ${t.done ? "line-through text-muted-foreground" : ""}`}>{t.text}</span>
                      <button onClick={() => setChecklist(checklist.filter((x) => x.id !== t.id))}
                        className="text-muted-foreground hover:text-destructive" aria-label="Supprimer">
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ))}
                </div>
              </Card>
            </TabsContent>

            <TabsContent value="documents" className="mt-4 space-y-3">
              <Card className="p-4">
                <h3 className="font-medium mb-2">CVs liés</h3>
                {resumes.length === 0 ? (
                  <p className="text-sm text-muted-foreground">Aucun CV lié à cette offre.</p>
                ) : (
                  <ul className="space-y-1.5">
                    {resumes.map((r) => (
                      <li key={r.id}>
                        <Link to="/resumes/$id" params={{ id: r.id }} className="text-sm text-primary hover:underline">
                          {r.name}
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </Card>
              <Card className="p-4">
                <h3 className="font-medium mb-2">Lettres liées</h3>
                {covers.length === 0 ? (
                  <p className="text-sm text-muted-foreground">Aucune lettre liée.</p>
                ) : (
                  <ul className="space-y-1.5">
                    {covers.map((c) => (
                      <li key={c.id}>
                        <Link to="/cover-letters/$id" params={{ id: c.id }} className="text-sm text-primary hover:underline">
                          {c.name}
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </Card>
            </TabsContent>

            <TabsContent value="contacts" className="mt-4">
              <ContactsEditor value={contacts} onChange={setContacts} />
            </TabsContent>

            <TabsContent value="interviews" className="mt-4">
              <InterviewsEditor value={interviews} onChange={setInterviews} applicationTitle={title} />
            </TabsContent>

            <TabsContent value="recruiter" className="mt-4">
              <RecruiterPanel offerId={data.offer_id} />
            </TabsContent>

            <TabsContent value="prep" className="mt-4">
              <PrepPanel offerId={data.offer_id} appId={id} />
            </TabsContent>

            <TabsContent value="company" className="mt-4">
              <CompanyPanel company={offer?.company ?? ""} offerId={data.offer_id ?? undefined} />
            </TabsContent>
          </Tabs>
        </div>

        <aside className="space-y-4">
          <ReminderPanel applicationId={id} />
          <Card className="p-4 space-y-3">
            <Label>Statut</Label>
            <Select value={status} onValueChange={setStatus}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {STATUSES.map((s) => <SelectItem key={s.key} value={s.key}>{s.label}</SelectItem>)}
              </SelectContent>
            </Select>
          </Card>
          <Card className="p-4">
            <h3 className="text-xs font-semibold uppercase text-muted-foreground mb-2">Chronologie</h3>
            <ul className="text-xs space-y-1.5">
              <li>Créée : {new Date(data.created_at).toLocaleDateString("fr-FR")}</li>
              {data.sent_at && <li>Envoyée : {new Date(data.sent_at).toLocaleDateString("fr-FR")}</li>}
              {data.responded_at && <li>Réponse : {new Date(data.responded_at).toLocaleDateString("fr-FR")}</li>}
            </ul>
          </Card>
        </aside>
      </div>
    </div>
  );
}

function ContactsEditor({ value, onChange }: { value: Contact[]; onChange: (v: Contact[]) => void }) {
  return (
    <Card className="p-4 space-y-3">
      <div className="flex justify-between items-center">
        <h3 className="font-medium">Contacts</h3>
        <Button size="sm" variant="outline" onClick={() => onChange([...value, { name: "" }])}>
          <Plus className="h-4 w-4 mr-1" /> Ajouter
        </Button>
      </div>
      {value.length === 0 && <p className="text-sm text-muted-foreground">Aucun contact.</p>}
      {value.map((c, i) => (
        <Card key={i} className="p-3 space-y-2">
          <div className="grid grid-cols-2 gap-2">
            <Input placeholder="Nom" value={c.name} onChange={(e) => {
              const arr = [...value]; arr[i] = { ...arr[i], name: e.target.value }; onChange(arr);
            }} />
            <Input placeholder="Rôle" value={c.role ?? ""} onChange={(e) => {
              const arr = [...value]; arr[i] = { ...arr[i], role: e.target.value }; onChange(arr);
            }} />
            <Input placeholder="Email" value={c.email ?? ""} onChange={(e) => {
              const arr = [...value]; arr[i] = { ...arr[i], email: e.target.value }; onChange(arr);
            }} />
            <Input placeholder="Téléphone" value={c.phone ?? ""} onChange={(e) => {
              const arr = [...value]; arr[i] = { ...arr[i], phone: e.target.value }; onChange(arr);
            }} />
          </div>
          <button className="text-xs text-destructive" onClick={() => onChange(value.filter((_, j) => j !== i))}>
            Supprimer
          </button>
        </Card>
      ))}
    </Card>
  );
}

function InterviewsEditor({ value, onChange, applicationTitle }: { value: Interview[]; onChange: (v: Interview[]) => void; applicationTitle: string }) {
  return (
    <Card className="p-4 space-y-3">
      <div className="flex justify-between items-center">
        <h3 className="font-medium">Entretiens</h3>
        <Button size="sm" variant="outline" onClick={() => onChange([...value, { date: "", kind: "HR" }])}>
          <Plus className="h-4 w-4 mr-1" /> Ajouter
        </Button>
      </div>
      {value.length === 0 && <p className="text-sm text-muted-foreground">Aucun entretien.</p>}
      {value.map((iv, i) => (
        <Card key={i} className="p-3 space-y-2">
          <div className="grid grid-cols-2 gap-2">
            <Input type="datetime-local" value={iv.date} onChange={(e) => {
              const arr = [...value]; arr[i] = { ...arr[i], date: e.target.value }; onChange(arr);
            }} />
            <Input placeholder="Type (RH, Tech, Final…)" value={iv.kind} onChange={(e) => {
              const arr = [...value]; arr[i] = { ...arr[i], kind: e.target.value }; onChange(arr);
            }} />
          </div>
          <Textarea rows={2} placeholder="Notes" value={iv.notes ?? ""} onChange={(e) => {
            const arr = [...value]; arr[i] = { ...arr[i], notes: e.target.value }; onChange(arr);
          }} />
          {iv.date && (
            <Button type="button" size="sm" variant="outline" onClick={() => downloadCalendarEvent(iv, applicationTitle)}>
              <CalendarPlus className="mr-1 h-4 w-4" /> Ajouter au calendrier
            </Button>
          )}
          <button className="text-xs text-destructive" onClick={() => onChange(value.filter((_, j) => j !== i))}>
            Supprimer
          </button>
        </Card>
      ))}
    </Card>
  );
}

function ReminderPanel({ applicationId }: { applicationId: string }) {
  const qc = useQueryClient();
  const [title, setTitle] = useState("Relancer le recruteur");
  const [dueAt, setDueAt] = useState("");
  const { data: reminders = [] } = useQuery({
    queryKey: ["application-reminders", applicationId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from("application_reminders")
        .select("*")
        .eq("application_id", applicationId)
        .order("due_at");
      if (error) throw error;
      return data ?? [];
    },
  });
  const create = useMutation({
    mutationFn: async () => {
      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user || !dueAt) throw new Error("Date de rappel requise");
      const { error } = await supabase.from("application_reminders").insert({
        user_id: auth.user.id,
        application_id: applicationId,
        kind: "follow_up",
        title,
        due_at: new Date(dueAt).toISOString(),
      });
      if (error) throw error;
    },
    onSuccess: () => {
      setDueAt("");
      toast.success("Rappel planifié");
      qc.invalidateQueries({ queryKey: ["application-reminders", applicationId] });
    },
    onError: (error: Error) => toast.error(error.message),
  });
  const complete = useMutation({
    mutationFn: async (id: string) => {
      const { error } = await supabase
        .from("application_reminders")
        .update({ completed_at: new Date().toISOString() })
        .eq("id", id);
      if (error) throw error;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: ["application-reminders", applicationId] }),
  });

  return (
    <Card className="p-4 space-y-3">
      <h3 className="flex items-center gap-1.5 text-sm font-medium"><Bell className="h-4 w-4 text-primary" /> Relances</h3>
      <Input value={title} onChange={(event) => setTitle(event.target.value)} placeholder="Objet du rappel" />
      <Input type="datetime-local" value={dueAt} onChange={(event) => setDueAt(event.target.value)} />
      <Button size="sm" className="w-full" onClick={() => create.mutate()} disabled={!dueAt || create.isPending}>Planifier</Button>
      <div className="space-y-2 border-t pt-3">
        {reminders.length === 0 && <p className="text-xs text-muted-foreground">Aucune relance planifiée.</p>}
        {reminders.map((reminder) => (
          <button key={reminder.id} className="flex w-full items-start gap-2 text-left text-xs" onClick={() => !reminder.completed_at && complete.mutate(reminder.id)}>
            <CheckCircle2 className={`mt-0.5 h-3.5 w-3.5 ${reminder.completed_at ? "text-success" : "text-muted-foreground"}`} />
            <span className={reminder.completed_at ? "line-through text-muted-foreground" : ""}>{reminder.title}<br /><span className="text-muted-foreground">{new Date(reminder.due_at).toLocaleString("fr-FR")}</span></span>
          </button>
        ))}
      </div>
    </Card>
  );
}

function downloadCalendarEvent(interview: Interview, applicationTitle: string) {
  const start = new Date(interview.date);
  const end = new Date(start.getTime() + 60 * 60 * 1000);
  const format = (date: Date) => date.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}Z$/, "Z");
  const escape = (value: string) => value.replace(/[\\,;]/g, "\\$&").replace(/\n/g, "\\n");
  const ics = [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//CareerOS//Interview//FR", "BEGIN:VEVENT",
    `UID:${crypto.randomUUID()}@careeros`, `DTSTAMP:${format(new Date())}`, `DTSTART:${format(start)}`,
    `DTEND:${format(end)}`, `SUMMARY:${escape(`${interview.kind} - ${applicationTitle}`)}`,
    `DESCRIPTION:${escape(interview.notes ?? "")}`, "END:VEVENT", "END:VCALENDAR",
  ].join("\r\n");
  const url = URL.createObjectURL(new Blob([ics], { type: "text/calendar;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = "entretien-careeros.ics";
  link.click();
  URL.revokeObjectURL(url);
}

function RecruiterPanel({ offerId }: { offerId: string | null }) {
  const { data: reviews = [], refetch } = useQuery({
    queryKey: ["recruiter-reviews", offerId],
    queryFn: async () => {
      if (!offerId) return [];
      const { data } = await supabase
        .from("recruiter_reviews")
        .select("*")
        .eq("offer_id", offerId)
        .order("created_at", { ascending: false });
      return data ?? [];
    },
    enabled: !!offerId,
  });

  const run = useMutation({
    mutationFn: () => simulateRecruiter({ data: { offer_id: offerId! } }),
    onSuccess: () => { toast.success("Analyse recruteur générée"); refetch(); },
    onError: (e: Error) => toast.error(e.message),
  });

  if (!offerId) return <EmptyState icon={MessageSquare} title="Aucune offre liée" description="Ajoutez une offre pour lancer la simulation." />;

  return (
    <div className="space-y-4">
      <Button onClick={() => run.mutate()} disabled={run.isPending}>
        {run.isPending ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Sparkles className="h-4 w-4 mr-2" />}
        {reviews.length ? "Régénérer l'analyse" : "Lancer l'analyse recruteur"}
      </Button>
      {reviews.length === 0 && !run.isPending && (
        <EmptyState icon={MessageSquare} title="Pas encore d'analyse" description="L'IA joue un recruteur senior et évalue votre profil face à l'offre." />
      )}
      {reviews.map((r) => (
        <Card key={r.id} className="p-4 space-y-3">
          <div className="flex items-center gap-2">
            <Badge className="text-sm">{r.interview_probability}% chance d'entretien</Badge>
            <span className="text-xs text-muted-foreground">
              {new Date(r.created_at).toLocaleString("fr-FR")}
            </span>
          </div>
          <p className="text-sm">{r.recommendation}</p>
          <Sub title="Forces" items={r.strengths as { point: string; why: string }[]} accent="text-green-500" />
          <Sub title="Faiblesses" items={r.weaknesses as { point: string; why: string }[]} accent="text-amber-500" />
          <Sub title="Préoccupations" items={r.concerns as { concern: string; why: string }[]} accent="text-red-500" keyField="concern" />
          <div>
            <h4 className="text-xs font-semibold uppercase text-muted-foreground mb-1">Actions recommandées</h4>
            <ul className="space-y-1 text-sm">
              {(r.improvements as { action: string; impact: string }[]).map((im, i) => (
                <li key={i}>• <b>{im.action}</b> — <span className="text-muted-foreground">{im.impact}</span></li>
              ))}
            </ul>
          </div>
        </Card>
      ))}
    </div>
  );
}

function Sub({ title, items, accent, keyField = "point" }: {
  title: string;
  items: (Record<string, string> & { why: string })[];
  accent?: string;
  keyField?: string;
}) {
  if (!items?.length) return null;
  return (
    <div>
      <h4 className={`text-xs font-semibold uppercase mb-1 ${accent}`}>{title}</h4>
      <ul className="space-y-1 text-sm">
        {items.map((it, i) => (
          <li key={i}>
            <b>{it[keyField]}</b> — <span className="text-muted-foreground">{it.why}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}

function PrepPanel({ offerId, appId }: { offerId: string | null; appId: string }) {
  const { data: prep, refetch } = useQuery({
    queryKey: ["prep", offerId],
    queryFn: async () => {
      if (!offerId) return null;
      const { data } = await supabase
        .from("interview_prep")
        .select("*")
        .eq("offer_id", offerId)
        .maybeSingle();
      return data;
    },
    enabled: !!offerId,
  });

  const run = useMutation({
    mutationFn: () => generateInterviewPrep({ data: { offer_id: offerId!, application_id: appId } }),
    onSuccess: () => { toast.success("Kit d'entretien généré"); refetch(); },
    onError: (e: Error) => toast.error(e.message),
  });

  const toggle = useMutation({
    mutationFn: (args: { key: string; done: boolean }) =>
      toggleInterviewItem({ data: { id: prep!.id, key: args.key, done: args.done } }),
    onSuccess: () => refetch(),
  });

  const questions = useMemo(() => (prep?.questions ?? []) as { category: string; question: string; why: string; tip: string }[], [prep]);
  const checklist = useMemo(() => (prep?.checklist ?? []) as { item: string; category: string }[], [prep]);
  const plan = useMemo(() => (prep?.study_plan ?? []) as { day: number; focus: string; resources: string[] }[], [prep]);
  const progress = (prep?.progress ?? {}) as Record<string, boolean>;

  if (!offerId) return <EmptyState icon={MessageSquare} title="Aucune offre liée" />;

  return (
    <div className="space-y-4">
      <Button onClick={() => run.mutate()} disabled={run.isPending}>
        {run.isPending ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Sparkles className="h-4 w-4 mr-2" />}
        {prep ? "Regénérer le kit" : "Générer le kit d'entretien"}
      </Button>
      {!prep && !run.isPending && (
        <EmptyState icon={MessageSquare} title="Pas de kit encore" description="25 questions personnalisées + plan d'étude 7 jours + checklist logistique." />
      )}
      {prep && (
        <>
          <Card className="p-4">
            <h3 className="font-medium mb-2">Plan d'étude</h3>
            <div className="space-y-2">
              {plan.map((d) => (
                <div key={d.day} className="rounded-md border border-border p-2">
                  <div className="text-xs font-semibold">Jour {d.day} — {d.focus}</div>
                  <ul className="mt-1 text-xs text-muted-foreground list-disc pl-4">
                    {d.resources.map((r, i) => <li key={i}>{r}</li>)}
                  </ul>
                </div>
              ))}
            </div>
          </Card>

          <Card className="p-4">
            <h3 className="font-medium mb-2">Questions ({questions.length})</h3>
            <div className="space-y-2">
              {questions.map((q, i) => {
                const key = `q-${i}`;
                return (
                  <div key={i} className="rounded-md border border-border p-3 space-y-1">
                    <div className="flex items-center gap-2">
                      <Checkbox checked={!!progress[key]}
                        onCheckedChange={(v) => toggle.mutate({ key, done: !!v })} />
                      <Badge variant="outline" className="text-[10px]">{q.category}</Badge>
                    </div>
                    <p className="text-sm font-medium">{q.question}</p>
                    <p className="text-xs text-muted-foreground">Pourquoi : {q.why}</p>
                    <p className="text-xs"><b>Conseil :</b> {q.tip}</p>
                  </div>
                );
              })}
            </div>
          </Card>

          <Card className="p-4">
            <h3 className="font-medium mb-2">Checklist logistique</h3>
            <div className="space-y-1.5">
              {checklist.map((c, i) => {
                const key = `c-${i}`;
                return (
                  <label key={i} className="flex items-center gap-2 text-sm">
                    <Checkbox checked={!!progress[key]}
                      onCheckedChange={(v) => toggle.mutate({ key, done: !!v })} />
                    <span className={progress[key] ? "line-through text-muted-foreground" : ""}>
                      {c.item}
                    </span>
                    <Badge variant="outline" className="ml-auto text-[10px]">{c.category}</Badge>
                  </label>
                );
              })}
            </div>
          </Card>
        </>
      )}
    </div>
  );
}

function CompanyPanel({ company, offerId }: { company: string; offerId?: string }) {
  const { data: intel, refetch } = useQuery({
    queryKey: ["company-intel", company],
    queryFn: async () => {
      const { data } = await supabase
        .from("company_intel")
        .select("*")
        .eq("company", company)
        .maybeSingle();
      return data;
    },
    enabled: !!company,
  });

  const run = useMutation({
    mutationFn: () => fetchCompanyIntel({ data: { company, offer_id: offerId } }),
    onSuccess: () => { toast.success("Fiche entreprise générée"); refetch(); },
    onError: (e: Error) => toast.error(e.message),
  });

  if (!company) return <EmptyState icon={Building2} title="Entreprise inconnue" />;

  return (
    <div className="space-y-4">
      <Button onClick={() => run.mutate()} disabled={run.isPending}>
        {run.isPending ? <Loader2 className="h-4 w-4 mr-2 animate-spin" /> : <Sparkles className="h-4 w-4 mr-2" />}
        {intel ? "Régénérer la fiche" : `Générer la fiche ${company}`}
      </Button>
      {intel && (
        <Card className="p-4 space-y-3">
          <div>
            <h3 className="font-medium">{company}</h3>
            {intel.industry && <p className="text-xs text-muted-foreground">{intel.industry}</p>}
          </div>
          <p className="text-sm">{intel.overview}</p>
          <Chips title="Produits" items={intel.products as string[]} />
          <Chips title="Tech" items={intel.technologies ?? []} />
          <Chips title="Valeurs" items={intel.values as string[]} />
          <div>
            <h4 className="text-xs font-semibold uppercase text-muted-foreground mb-1">Culture</h4>
            <p className="text-sm">{(intel.culture as { work_style?: string })?.work_style}</p>
            <div className="mt-1 flex flex-wrap gap-1">
              {((intel.culture as { pillars?: string[] })?.pillars ?? []).map((p, i) => (
                <Badge key={i} variant="outline" className="text-[10px]">{p}</Badge>
              ))}
            </div>
          </div>
          <div>
            <h4 className="text-xs font-semibold uppercase text-muted-foreground mb-1">Sujets à évoquer</h4>
            <ul className="space-y-1 text-sm">
              {((intel.talking_points ?? []) as { point: string; why: string }[]).map((t, i) => (
                <li key={i}>• <b>{t.point}</b> — <span className="text-muted-foreground">{t.why}</span></li>
              ))}
            </ul>
          </div>
        </Card>
      )}
    </div>
  );
}

function Chips({ title, items }: { title: string; items: string[] }) {
  if (!items?.length) return null;
  return (
    <div>
      <h4 className="text-xs font-semibold uppercase text-muted-foreground mb-1">{title}</h4>
      <div className="flex flex-wrap gap-1">
        {items.map((s, i) => <Badge key={i} variant="outline" className="text-[10px]">{s}</Badge>)}
      </div>
    </div>
  );
}

function StatCard({ label, value }: { label: string; value: string }) {
  return (
    <Card className="p-3">
      <div className="text-[10px] uppercase tracking-wider text-muted-foreground">{label}</div>
      <div className="mt-1 text-sm font-medium truncate">{value}</div>
    </Card>
  );
}

type MatchDetails = {
  overall?: number;
  technical?: number;
  experience?: number;
  education?: number;
  soft?: number;
  strengths?: string[];
  weaknesses?: string[];
  missing_skills?: string[];
  reasoning?: string;
};

function OfferSynthesisCard({ offer }: { offer: Record<string, unknown> & { id: string } }) {
  const md = ((offer.match_details as MatchDetails | null) ?? {}) as MatchDetails;
  const score = (offer.match_score as number | null) ?? md.overall ?? 0;
  const tone = score >= 80 ? "text-success" : score >= 60 ? "text-primary" : "text-warning";
  return (
    <Card className="p-5 warm-shadow">
      <div className="flex items-start gap-4">
        <div className="shrink-0 h-16 w-16 rounded-full border-4 border-border flex items-center justify-center">
          <span className={`text-lg font-semibold ${tone}`}>{score}%</span>
        </div>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <Building2 className="h-4 w-4 text-muted-foreground" />
            <span className="font-medium truncate">{String(offer.company ?? "")}</span>
            <Link to="/offers/$id" params={{ id: offer.id }} className="ml-auto text-xs text-primary hover:underline flex items-center gap-1">
              Rapport complet <ExternalLink className="h-3 w-3" />
            </Link>
          </div>
          <p className="text-sm mt-0.5 text-foreground/80">{String(offer.title ?? "")}</p>
          {md.reasoning && <p className="mt-2 text-xs text-muted-foreground leading-relaxed">{md.reasoning}</p>}
        </div>
      </div>

      <div className="mt-4 grid grid-cols-2 sm:grid-cols-4 gap-3">
        {(["technical", "experience", "education", "soft"] as const).map((k) => (
          <div key={k}>
            <div className="flex items-center justify-between text-[11px] mb-1">
              <span className="text-muted-foreground capitalize">{k === "soft" ? "soft skills" : k}</span>
              <span className="font-medium">{md[k] ?? 0}%</span>
            </div>
            <Progress value={md[k] ?? 0} className="h-1.5" />
          </div>
        ))}
      </div>

      {((md.strengths?.length ?? 0) + (md.weaknesses?.length ?? 0) + (md.missing_skills?.length ?? 0)) > 0 && (
        <div className="mt-4 grid md:grid-cols-3 gap-3 text-xs">
          {(md.strengths?.length ?? 0) > 0 && (
            <div>
              <div className="flex items-center gap-1 text-success mb-1"><CheckCircle2 className="h-3 w-3" /><span className="font-medium">Forces</span></div>
              <ul className="space-y-0.5 text-foreground/75">
                {md.strengths!.slice(0, 4).map((s, i) => <li key={i}>• {s}</li>)}
              </ul>
            </div>
          )}
          {(md.weaknesses?.length ?? 0) > 0 && (
            <div>
              <div className="flex items-center gap-1 text-warning mb-1"><AlertTriangle className="h-3 w-3" /><span className="font-medium">Faiblesses</span></div>
              <ul className="space-y-0.5 text-foreground/75">
                {md.weaknesses!.slice(0, 4).map((s, i) => <li key={i}>• {s}</li>)}
              </ul>
            </div>
          )}
          {(md.missing_skills?.length ?? 0) > 0 && (
            <div>
              <div className="flex items-center gap-1 text-primary mb-1"><Target className="h-3 w-3" /><span className="font-medium">À combler</span></div>
              <div className="flex flex-wrap gap-1">
                {md.missing_skills!.slice(0, 6).map((s) => (
                  <Badge key={s} variant="outline" className="text-[10px] border-primary/30 text-primary">{s}</Badge>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </Card>
  );
}
