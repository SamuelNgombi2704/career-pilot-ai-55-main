import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useMemo, useState } from "react";
import {
  CheckCircle2, Clock3, FileText, Loader2, MailPlus, MessageSquareReply,
  Paperclip, Pause, Play, Plus, Send, ShieldCheck, Trash2, Upload, XCircle,
} from "lucide-react";
import { toast } from "sonner";
import { supabase } from "@/integrations/supabase/client";
import { PageHeader } from "@/components/page-header";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  deleteCampaign, getCampaignWorkspace, importCampaignRecipients, saveCampaign,
  sendCampaignBatch, updateRecipientStatus,
} from "@/lib/campaigns.functions";

export const Route = createFileRoute("/_authenticated/campaigns")({
  head: () => ({ meta: [{ title: "Campagnes — CareerOS" }] }),
  component: CampaignsPage,
});

type Campaign = {
  id: string; name: string; subject: string; body: string; sender_name: string;
  sender_email: string; reply_to: string | null; status: string;
  attachment_paths: Array<{ path: string; name: string }>;
  no_reply_after_days: number; updated_at: string;
};
type Recipient = {
  id: string; company: string; contact_name: string | null; email: string; status: string;
  sent_at: string | null; replied_at: string | null; error: string | null;
};

const STATUS_LABELS: Record<string, string> = {
  pending: "À envoyer", sending: "En cours", sent: "Envoyé", replied: "Réponse",
  no_reply: "Sans réponse", failed: "Échec", unsubscribed: "Exclu",
};

function CampaignsPage() {
  const qc = useQueryClient();
  const [selectedId, setSelectedId] = useState<string>();
  const workspace = useQuery({
    queryKey: ["campaign-workspace", selectedId],
    queryFn: () => getCampaignWorkspace({ data: { campaign_id: selectedId } }),
  });
  const campaigns = (workspace.data?.campaigns ?? []) as Campaign[];
  const recipients = (workspace.data?.recipients ?? []) as Recipient[];
  const selected = campaigns.find((campaign) => campaign.id === selectedId);

  const remove = useMutation({
    mutationFn: (id: string) => deleteCampaign({ data: { id } }),
    onSuccess: () => { setSelectedId(undefined); qc.invalidateQueries({ queryKey: ["campaign-workspace"] }); },
    onError: (error: Error) => toast.error(error.message),
  });

  return (
    <div>
      <PageHeader
        title="Campagnes spontanées"
        subtitle="Envois groupés, pièces jointes et suivi des réponses."
        actions={<NewCampaignDialog onCreated={(id) => { setSelectedId(id); qc.invalidateQueries({ queryKey: ["campaign-workspace"] }); }} />}
      />
      <div className="grid min-h-[calc(100vh-3.5rem)] lg:grid-cols-[280px_1fr]">
        <aside className="border-r border-border p-3">
          <div className="mb-3 flex items-center gap-2 px-1 text-xs font-medium uppercase text-muted-foreground">
            <ShieldCheck className="h-3.5 w-3.5 text-primary" /> Premium
          </div>
          {workspace.isLoading ? <Loader2 className="m-3 h-4 w-4 animate-spin" /> : campaigns.length === 0 ? (
            <p className="px-2 py-8 text-center text-sm text-muted-foreground">Aucune campagne</p>
          ) : campaigns.map((campaign) => (
            <button
              key={campaign.id}
              onClick={() => setSelectedId(campaign.id)}
              className={`mb-1 w-full rounded-md px-3 py-2 text-left transition-colors ${selectedId === campaign.id ? "bg-sidebar-accent" : "hover:bg-muted"}`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="truncate text-sm font-medium">{campaign.name}</span>
                <StatusBadge status={campaign.status} />
              </div>
              <p className="mt-1 truncate text-xs text-muted-foreground">{campaign.subject}</p>
            </button>
          ))}
        </aside>

        <main className="min-w-0 p-5">
          {!selected ? (
            <div className="flex min-h-[60vh] items-center justify-center text-center">
              <div><MailPlus className="mx-auto h-8 w-8 text-muted-foreground" /><p className="mt-3 text-sm text-muted-foreground">Sélectionnez ou créez une campagne.</p></div>
            </div>
          ) : (
            <CampaignWorkspace
              campaign={selected}
              recipients={recipients}
              onRefresh={() => qc.invalidateQueries({ queryKey: ["campaign-workspace"] })}
              onDelete={() => confirm("Supprimer cette campagne et tous ses destinataires ?") && remove.mutate(selected.id)}
            />
          )}
        </main>
      </div>
    </div>
  );
}

function CampaignWorkspace({ campaign, recipients, onRefresh, onDelete }: {
  campaign: Campaign; recipients: Recipient[]; onRefresh: () => void; onDelete: () => void;
}) {
  const [filter, setFilter] = useState("all");
  const metrics = useMemo(() => ({
    total: recipients.length,
    sent: recipients.filter((item) => ["sent", "replied", "no_reply"].includes(item.status)).length,
    replied: recipients.filter((item) => item.status === "replied").length,
    noReply: recipients.filter((item) => item.status === "no_reply").length,
    failed: recipients.filter((item) => item.status === "failed").length,
    pending: recipients.filter((item) => item.status === "pending").length,
  }), [recipients]);
  const visible = filter === "all" ? recipients : recipients.filter((item) => item.status === filter);

  const send = useMutation({
    mutationFn: () => sendCampaignBatch({ data: { campaign_id: campaign.id } }),
    onSuccess: (result) => { toast.success(`${result.processed} message(s) traité(s), ${result.remaining} restant(s)`); onRefresh(); },
    onError: (error: Error) => toast.error(error.message),
  });
  const status = useMutation({
    mutationFn: (data: { id: string; status: "pending" | "replied" | "no_reply" | "unsubscribed" }) => updateRecipientStatus({ data }),
    onSuccess: onRefresh,
    onError: (error: Error) => toast.error(error.message),
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div><div className="flex items-center gap-2"><h1 className="text-xl font-semibold">{campaign.name}</h1><StatusBadge status={campaign.status} /></div><p className="mt-1 text-sm text-muted-foreground">{campaign.subject}</p></div>
        <div className="flex gap-2">
          <EditCampaignDialog campaign={campaign} onSaved={onRefresh} />
          <ImportRecipientsDialog campaignId={campaign.id} onImported={onRefresh} />
          <Button onClick={() => send.mutate()} disabled={send.isPending || metrics.pending === 0}>
            {send.isPending ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Send className="mr-2 h-4 w-4" />}
            Envoyer le prochain lot ({Math.min(20, metrics.pending)})
          </Button>
          <Button variant="ghost" size="icon" onClick={onDelete} title="Supprimer"><Trash2 className="h-4 w-4" /></Button>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 md:grid-cols-5">
        <Metric label="Destinataires" value={metrics.total} icon={MailPlus} />
        <Metric label="Envoyés" value={metrics.sent} icon={CheckCircle2} />
        <Metric label="Réponses" value={metrics.replied} icon={MessageSquareReply} />
        <Metric label="Sans réponse" value={metrics.noReply} icon={Clock3} />
        <Metric label="Échecs" value={metrics.failed} icon={XCircle} />
      </div>

      <Card className="overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b p-3">
          <div className="flex items-center gap-2 text-sm font-medium">Destinataires <Badge variant="outline">{visible.length}</Badge></div>
          <Select value={filter} onValueChange={setFilter}><SelectTrigger className="w-44"><SelectValue /></SelectTrigger><SelectContent>
            <SelectItem value="all">Tous les statuts</SelectItem>
            {Object.entries(STATUS_LABELS).map(([value, label]) => <SelectItem key={value} value={value}>{label}</SelectItem>)}
          </SelectContent></Select>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm"><thead className="bg-muted/40 text-left text-xs text-muted-foreground"><tr><th className="px-4 py-2">Entreprise</th><th className="px-4 py-2">Contact</th><th className="px-4 py-2">Statut</th><th className="px-4 py-2">Envoi</th><th className="px-4 py-2 text-right">Suivi</th></tr></thead>
          <tbody>{visible.map((recipient) => <tr key={recipient.id} className="border-t"><td className="px-4 py-3 font-medium">{recipient.company}<div className="text-xs font-normal text-muted-foreground">{recipient.email}</div></td><td className="px-4 py-3">{recipient.contact_name || "—"}</td><td className="px-4 py-3"><StatusBadge status={recipient.status} />{recipient.error && <p className="mt-1 max-w-xs truncate text-xs text-destructive" title={recipient.error}>{recipient.error}</p>}</td><td className="px-4 py-3 text-xs text-muted-foreground">{recipient.sent_at ? new Date(recipient.sent_at).toLocaleString("fr-FR") : "—"}</td><td className="px-4 py-3"><div className="flex justify-end gap-1">
            <Button size="sm" variant="ghost" onClick={() => status.mutate({ id: recipient.id, status: "replied" })}>Réponse</Button>
            <Button size="sm" variant="ghost" onClick={() => status.mutate({ id: recipient.id, status: "no_reply" })}>Aucune</Button>
            <Button size="sm" variant="ghost" onClick={() => status.mutate({ id: recipient.id, status: "unsubscribed" })}>Exclure</Button>
          </div></td></tr>)}</tbody></table>
          {visible.length === 0 && <p className="p-8 text-center text-sm text-muted-foreground">Aucun destinataire dans cette vue.</p>}
        </div>
      </Card>
    </div>
  );
}

function Metric({ label, value, icon: Icon }: { label: string; value: number; icon: typeof Send }) {
  return <div className="rounded-md border bg-card p-3"><div className="flex items-center justify-between text-xs text-muted-foreground"><span>{label}</span><Icon className="h-3.5 w-3.5" /></div><div className="mt-1 text-2xl font-semibold">{value}</div></div>;
}

function StatusBadge({ status }: { status: string }) {
  const label: Record<string, string> = { draft: "Brouillon", ready: "Prête", sending: "Envoi", paused: "Pause", completed: "Terminée", ...STATUS_LABELS };
  return <Badge variant="outline" className="whitespace-nowrap text-[10px]">{label[status] ?? status}</Badge>;
}

const EMPTY_FORM = { name: "", subject: "Candidature spontanée — {{company}}", body: "Bonjour {{name}},\n\nJe souhaite vous proposer ma candidature spontanée...", sender_name: "", sender_email: "", reply_to: "", no_reply_after_days: 7, attachment_paths: [] as Array<{ path: string; name: string }> };

function NewCampaignDialog({ onCreated }: { onCreated: (id: string) => void }) {
  const [open, setOpen] = useState(false);
  return <Dialog open={open} onOpenChange={setOpen}><DialogTrigger asChild><Button><Plus className="mr-2 h-4 w-4" /> Nouvelle campagne</Button></DialogTrigger><DialogContent className="max-w-2xl"><DialogHeader><DialogTitle>Nouvelle campagne</DialogTitle></DialogHeader><CampaignForm initial={EMPTY_FORM} onSaved={(campaign) => { setOpen(false); onCreated(campaign.id); }} /></DialogContent></Dialog>;
}

function EditCampaignDialog({ campaign, onSaved }: { campaign: Campaign; onSaved: () => void }) {
  const [open, setOpen] = useState(false);
  return <Dialog open={open} onOpenChange={setOpen}><DialogTrigger asChild><Button variant="outline"><FileText className="mr-2 h-4 w-4" /> Contenu</Button></DialogTrigger><DialogContent className="max-w-2xl"><DialogHeader><DialogTitle>Contenu et expéditeur</DialogTitle></DialogHeader><CampaignForm initial={{ ...campaign, reply_to: campaign.reply_to ?? "" }} onSaved={() => { setOpen(false); onSaved(); }} /></DialogContent></Dialog>;
}

function CampaignForm({ initial, onSaved }: { initial: typeof EMPTY_FORM & { id?: string }; onSaved: (campaign: any) => void }) {
  const [form, setForm] = useState(initial);
  const [uploading, setUploading] = useState(false);
  const save = useMutation({ mutationFn: () => saveCampaign({ data: form }), onSuccess: (campaign) => { toast.success("Campagne enregistrée"); onSaved(campaign); }, onError: (error: Error) => toast.error(error.message) });
  async function upload(file: File) {
    setUploading(true);
    try {
      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user) throw new Error("Non connecté");
      const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_");
      const path = `${auth.user.id}/${crypto.randomUUID()}-${safeName}`;
      const { error } = await supabase.storage.from("campaign-files").upload(path, file);
      if (error) throw error;
      setForm((current) => ({ ...current, attachment_paths: [...current.attachment_paths, { path, name: file.name }] }));
    } catch (error) { toast.error(error instanceof Error ? error.message : "Échec de l'envoi"); } finally { setUploading(false); }
  }
  return <div className="space-y-4"><div className="grid gap-3 sm:grid-cols-2"><div><Label>Nom de campagne</Label><Input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div><div><Label>Objet</Label><Input value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} /></div><div><Label>Nom expéditeur</Label><Input value={form.sender_name} onChange={(e) => setForm({ ...form, sender_name: e.target.value })} /></div><div><Label>Email expéditeur</Label><Input type="email" value={form.sender_email} onChange={(e) => setForm({ ...form, sender_email: e.target.value })} /></div><div><Label>Adresse de réponse</Label><Input type="email" value={form.reply_to ?? ""} onChange={(e) => setForm({ ...form, reply_to: e.target.value })} /></div><div><Label>Délai sans réponse (jours)</Label><Input type="number" min={1} max={90} value={form.no_reply_after_days} onChange={(e) => setForm({ ...form, no_reply_after_days: Number(e.target.value) })} /></div></div>
    <div><Label>Message</Label><Textarea rows={10} value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })} /><p className="mt-1 text-xs text-muted-foreground">Variables : {"{{company}}"} et {"{{name}}"}</p></div>
    <div><Label>Pièces jointes</Label><div className="mt-1 flex flex-wrap gap-2">{form.attachment_paths.map((file) => <Badge key={file.path} variant="outline"><Paperclip className="mr-1 h-3 w-3" />{file.name}</Badge>)}<label className="inline-flex cursor-pointer items-center rounded-md border px-3 py-1.5 text-xs hover:bg-muted"><Upload className="mr-1 h-3.5 w-3.5" />{uploading ? "Envoi…" : "Ajouter"}<input className="hidden" type="file" accept=".pdf,.doc,.docx" disabled={uploading || form.attachment_paths.length >= 5} onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])} /></label></div></div>
    <Button className="w-full" onClick={() => save.mutate()} disabled={save.isPending || uploading}>{save.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Enregistrer</Button></div>;
}

function ImportRecipientsDialog({ campaignId, onImported }: { campaignId: string; onImported: () => void }) {
  const [open, setOpen] = useState(false);
  const [raw, setRaw] = useState("");
  const importer = useMutation({
    mutationFn: () => {
      const lines = raw.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);
      const rows = lines.filter((_, index) => index > 0 || !lines[0]?.toLowerCase().includes("email")).map((line) => {
        const [email, company, contact_name = ""] = line.split(/[,;\t]/).map((value) => value.trim());
        return { email, company, contact_name };
      });
      return importCampaignRecipients({ data: { campaign_id: campaignId, recipients: rows } });
    },
    onSuccess: (result) => { toast.success(`${result.imported} contacts importés, ${result.suppressed} exclus`); setOpen(false); setRaw(""); onImported(); },
    onError: (error: Error) => toast.error(error.message),
  });
  return <Dialog open={open} onOpenChange={setOpen}><DialogTrigger asChild><Button variant="outline"><Upload className="mr-2 h-4 w-4" /> Destinataires</Button></DialogTrigger><DialogContent><DialogHeader><DialogTitle>Importer des destinataires</DialogTitle></DialogHeader><div className="space-y-3"><p className="text-sm text-muted-foreground">Une ligne par contact : email, entreprise, nom. Collez directement les lignes d'un CSV.</p><Textarea rows={12} value={raw} onChange={(e) => setRaw(e.target.value)} placeholder={"email,company,name\nrecrutement@acme.fr,Acme,Marie Dupont"} /><Button className="w-full" onClick={() => importer.mutate()} disabled={importer.isPending || !raw.trim()}>{importer.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}Importer</Button></div></DialogContent></Dialog>;
}
