import { createServerFn } from "@tanstack/react-start";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import nodemailer from "nodemailer";
import { z } from "zod";

const CampaignInput = z.object({
  id: z.string().uuid().optional(),
  name: z.string().min(2).max(120),
  subject: z.string().min(2).max(200),
  body: z.string().min(20).max(20000),
  sender_name: z.string().min(2).max(120),
  sender_email: z.string().email(),
  reply_to: z.string().email().optional().or(z.literal("")),
  no_reply_after_days: z.number().int().min(1).max(90).default(7),
  attachment_paths: z.array(z.object({ path: z.string(), name: z.string() })).max(5).default([]),
});

const RecipientInput = z.object({
  company: z.string().min(1).max(200),
  contact_name: z.string().max(200).optional().default(""),
  email: z.string().email(),
});

async function requirePremium(db: any, userId: string) {
  if (process.env.NODE_ENV !== "production" && process.env.PREMIUM_DEV_MODE === "true") return;
  const { data, error } = await db.from("profiles").select("plan").eq("id", userId).single();
  if (error) throw error;
  if (data?.plan !== "premium") throw new Error("Cette fonctionnalité nécessite le forfait Premium.");
}

export const getCampaignWorkspace = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ campaign_id: z.string().uuid().optional() }).parse(input ?? {}))
  .handler(async ({ data, context }) => {
    const db = context.supabase as any;
    await requirePremium(db, context.userId);
    await db
      .from("campaign_recipients")
      .update({ status: "no_reply" })
      .eq("user_id", context.userId)
      .eq("status", "sent")
      .lte("no_reply_at", new Date().toISOString());

    const { data: campaigns, error } = await db
      .from("email_campaigns")
      .select("*")
      .eq("user_id", context.userId)
      .order("updated_at", { ascending: false });
    if (error) throw error;

    let recipients: Array<{
      id: string; company: string; contact_name: string | null; email: string; status: string;
      sent_at: string | null; replied_at: string | null; error: string | null;
    }> = [];
    if (data.campaign_id) {
      const result = await db
        .from("campaign_recipients")
        .select("*")
        .eq("campaign_id", data.campaign_id)
        .eq("user_id", context.userId)
        .order("created_at");
      if (result.error) throw result.error;
      recipients = (result.data ?? []).map((item: any) => ({
        id: item.id,
        company: item.company,
        contact_name: item.contact_name,
        email: item.email,
        status: item.status,
        sent_at: item.sent_at,
        replied_at: item.replied_at,
        error: item.error,
      }));
    }
    return {
      campaigns: (campaigns ?? []).map((item: any) => ({
        id: item.id,
        name: item.name,
        subject: item.subject,
        body: item.body,
        sender_name: item.sender_name,
        sender_email: item.sender_email,
        reply_to: item.reply_to,
        status: item.status,
        attachment_paths: item.attachment_paths as Array<{ path: string; name: string }>,
        no_reply_after_days: item.no_reply_after_days,
        updated_at: item.updated_at,
      })),
      recipients,
    };
  });

export const saveCampaign = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => CampaignInput.parse(input))
  .handler(async ({ data, context }) => {
    const db = context.supabase as any;
    await requirePremium(db, context.userId);
    const payload = { ...data, reply_to: data.reply_to || null, user_id: context.userId };
    const query = data.id
      ? db.from("email_campaigns").update(payload).eq("id", data.id).eq("user_id", context.userId)
      : db.from("email_campaigns").insert(payload);
    const { data: campaign, error } = await query.select("*").single();
    if (error) throw error;
    return campaign;
  });

export const importCampaignRecipients = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({
    campaign_id: z.string().uuid(),
    recipients: z.array(RecipientInput).min(1).max(1000),
  }).parse(input))
  .handler(async ({ data, context }) => {
    const db = context.supabase as any;
    await requirePremium(db, context.userId);
    const normalized = Array.from(new Map(data.recipients.map((recipient) => [
      recipient.email.trim().toLowerCase(),
      { ...recipient, email: recipient.email.trim().toLowerCase() },
    ])).values());
    const { data: suppressed } = await db
      .from("email_suppressions")
      .select("email")
      .eq("user_id", context.userId)
      .in("email", normalized.map((recipient) => recipient.email));
    const blocked = new Set((suppressed ?? []).map((item: { email: string }) => item.email));
    const rows = normalized.map((recipient) => ({
      ...recipient,
      campaign_id: data.campaign_id,
      user_id: context.userId,
      status: blocked.has(recipient.email) ? "unsubscribed" : "pending",
    }));
    const { error } = await db.from("campaign_recipients").upsert(rows, { onConflict: "campaign_id,email" });
    if (error) throw error;
    return { imported: rows.length, suppressed: rows.filter((row) => row.status === "unsubscribed").length };
  });

function personalize(value: string, recipient: { company: string; contact_name: string | null }) {
  return value
    .replaceAll("{{company}}", recipient.company)
    .replaceAll("{{name}}", recipient.contact_name || "Madame, Monsieur");
}

function createTransport() {
  const port = Number(process.env.SMTP_PORT ?? 54325);
  return nodemailer.createTransport({
    host: process.env.SMTP_HOST ?? "127.0.0.1",
    port,
    secure: process.env.SMTP_SECURE === "true",
    auth: process.env.SMTP_USER
      ? { user: process.env.SMTP_USER, pass: process.env.SMTP_PASSWORD ?? "" }
      : undefined,
    pool: true,
    maxConnections: Number(process.env.SMTP_MAX_CONNECTIONS ?? 3),
    rateLimit: Number(process.env.SMTP_RATE_LIMIT ?? 10),
  });
}

export const sendCampaignBatch = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ campaign_id: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    const db = context.supabase as any;
    await requirePremium(db, context.userId);
    const { data: campaign, error: campaignError } = await db
      .from("email_campaigns")
      .select("*")
      .eq("id", data.campaign_id)
      .eq("user_id", context.userId)
      .single();
    if (campaignError) throw campaignError;

    const { data: recipients, error: recipientError } = await db
      .from("campaign_recipients")
      .select("*")
      .eq("campaign_id", data.campaign_id)
      .eq("status", "pending")
      .limit(20);
    if (recipientError) throw recipientError;
    if (!recipients?.length) {
      await db.from("email_campaigns").update({ status: "completed", completed_at: new Date().toISOString() }).eq("id", data.campaign_id);
      return { processed: 0, remaining: 0 };
    }

    await db.from("email_campaigns").update({ status: "sending", started_at: campaign.started_at ?? new Date().toISOString() }).eq("id", campaign.id);
    await db.from("campaign_recipients").update({ status: "sending", error: null }).in("id", recipients.map((recipient: any) => recipient.id));

    const attachments = await Promise.all((campaign.attachment_paths ?? []).map(async (file: { path: string; name: string }) => {
      const { data: blob, error } = await db.storage.from("campaign-files").download(file.path);
      if (error) throw error;
      return { filename: file.name, content: Buffer.from(await blob.arrayBuffer()) };
    }));
    const transporter = createTransport();
    const results = await Promise.allSettled(recipients.map(async (recipient: any) => {
      const sent = await transporter.sendMail({
        from: { name: campaign.sender_name, address: campaign.sender_email },
        replyTo: campaign.reply_to || campaign.sender_email,
        to: recipient.email,
        subject: personalize(campaign.subject, recipient),
        text: `${personalize(campaign.body, recipient)}\n\n---\nVous ne souhaitez plus recevoir de messages de cette campagne ? Répondez STOP.`,
        attachments,
        headers: { "X-CareerOS-Campaign": campaign.id, "X-CareerOS-Recipient": recipient.id },
      });
      const sentAt = new Date();
      const noReplyAt = new Date(sentAt.getTime() + campaign.no_reply_after_days * 86400000);
      await db.from("campaign_recipients").update({
        status: "sent",
        provider_message_id: sent.messageId,
        sent_at: sentAt.toISOString(),
        no_reply_at: noReplyAt.toISOString(),
      }).eq("id", recipient.id);
      return recipient.id;
    }));
    transporter.close();

    await Promise.all(results.map(async (result, index) => {
      if (result.status === "rejected") {
        await db.from("campaign_recipients").update({ status: "failed", error: String(result.reason).slice(0, 1000) }).eq("id", recipients[index].id);
      }
    }));
    const { count } = await db.from("campaign_recipients").select("id", { count: "exact", head: true }).eq("campaign_id", campaign.id).eq("status", "pending");
    if (!count) await db.from("email_campaigns").update({ status: "completed", completed_at: new Date().toISOString() }).eq("id", campaign.id);
    return { processed: recipients.length, remaining: count ?? 0 };
  });

export const updateRecipientStatus = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({
    id: z.string().uuid(),
    status: z.enum(["pending", "replied", "no_reply", "unsubscribed"]),
  }).parse(input))
  .handler(async ({ data, context }) => {
    const db = context.supabase as any;
    await requirePremium(db, context.userId);
    const patch: Record<string, unknown> = { status: data.status };
    if (data.status === "replied") patch.replied_at = new Date().toISOString();
    const { data: recipient, error } = await db.from("campaign_recipients").update(patch).eq("id", data.id).eq("user_id", context.userId).select("email").single();
    if (error) throw error;
    if (data.status === "unsubscribed") {
      await db.from("email_suppressions").upsert({ user_id: context.userId, email: recipient.email, reason: "unsubscribed" }, { onConflict: "user_id,email" });
    }
    return { ok: true };
  });

export const deleteCampaign = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => z.object({ id: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    const db = context.supabase as any;
    await requirePremium(db, context.userId);
    const { error } = await db.from("email_campaigns").delete().eq("id", data.id).eq("user_id", context.userId);
    if (error) throw error;
    return { ok: true };
  });
