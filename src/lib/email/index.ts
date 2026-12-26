import "server-only";
import { env } from "../env";
import { db, schema } from "../db";
import { newId } from "../utils";

export type EmailMessage = { to: string; subject: string; html: string; text: string };
export type SendResult = { ok: true; messageId?: string } | { ok: false; error: string };

export interface EmailProvider {
  readonly id: string;
  readonly displayName: string;
  isConfigured(): boolean;
  setupNotes(): string[];
  send(msg: EmailMessage): Promise<SendResult>;
}

const noneEmail: EmailProvider = {
  id: "none",
  displayName: "غير مفعّل",
  isConfigured: () => false,
  setupNotes: () => ["لم تُضبط خدمة بريد. الرسائل تُسجَّل في قاعدة البيانات بحالة «لم تُرسل» ويمكن إعادة إرسالها بعد التفعيل.", "اختر EMAIL_PROVIDER=resend أو smtp واملأ المفاتيح في ملف البيئة."],
  async send() {
    return { ok: false, error: "EMAIL_NOT_CONFIGURED" };
  },
};

const resendEmail: EmailProvider = {
  id: "resend",
  displayName: "Resend",
  isConfigured: () => Boolean(env.resend.apiKey && env.emailFrom),
  setupNotes: () => ["اضبط RESEND_API_KEY و EMAIL_FROM (يجب أن يكون النطاق موثّقًا في Resend)."],
  async send(msg) {
    try {
      const res = await fetch("https://api.resend.com/emails", {
        method: "POST",
        headers: { Authorization: `Bearer ${env.resend.apiKey}`, "Content-Type": "application/json" },
        body: JSON.stringify({ from: env.emailFrom, to: [msg.to], subject: msg.subject, html: msg.html, text: msg.text }),
      });
      const json = (await res.json().catch(() => ({}))) as { id?: string; message?: string };
      if (!res.ok) return { ok: false, error: json.message || `Resend HTTP ${res.status}` };
      return { ok: true, messageId: json.id };
    } catch (e) {
      return { ok: false, error: e instanceof Error ? e.message : String(e) };
    }
  },
};

const smtpEmail: EmailProvider = {
  id: "smtp",
  displayName: "SMTP",
  isConfigured: () => Boolean(env.smtp.host && env.emailFrom),
  setupNotes: () => ["اضبط SMTP_HOST و SMTP_PORT و SMTP_USER و SMTP_PASS و EMAIL_FROM."],
  async send(msg) {
    try {
      const nodemailer = await import("nodemailer");
      const transport = nodemailer.createTransport({
        host: env.smtp.host,
        port: env.smtp.port,
        secure: env.smtp.secure,
        auth: env.smtp.user ? { user: env.smtp.user, pass: env.smtp.pass } : undefined,
      });
      const info = await transport.sendMail({ from: env.emailFrom, to: msg.to, subject: msg.subject, html: msg.html, text: msg.text });
      return { ok: true, messageId: info.messageId };
    } catch (e) {
      return { ok: false, error: e instanceof Error ? e.message : String(e) };
    }
  },
};

const PROVIDERS: Record<string, EmailProvider> = { none: noneEmail, resend: resendEmail, smtp: smtpEmail };

export function getEmailProvider(id = env.emailProvider): EmailProvider {
  return PROVIDERS[id] ?? noneEmail;
}
export function listEmailProviders() {
  return Object.values(PROVIDERS);
}
export function emailEnabled() {
  const p = getEmailProvider();
  return p.id !== "none" && p.isConfigured();
}

/** إرسال مع تسجيل النتيجة في email_log (sent / failed / skipped) */
export async function sendEmail(msg: EmailMessage, meta: { template: string; orderId?: string | null }) {
  const provider = getEmailProvider();
  const d = await db();
  const configured = provider.id !== "none" && provider.isConfigured();
  const result: SendResult = configured ? await provider.send(msg) : { ok: false, error: "EMAIL_NOT_CONFIGURED" };
  await d.insert(schema.emailLog).values({
    id: newId(),
    orderId: meta.orderId ?? null,
    toEmail: msg.to,
    subject: msg.subject,
    template: meta.template,
    provider: provider.id,
    status: result.ok ? "sent" : configured ? "failed" : "skipped",
    providerMessageId: result.ok ? (result.messageId ?? null) : null,
    error: result.ok ? null : result.error,
  });
  return result;
}
