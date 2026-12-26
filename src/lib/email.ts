/**
 * خدمة البريد الإلكتروني. التنفيذ الحالي: Resend عبر REST API.
 * إذا لم تكن المفاتيح مضبوطة فلن يُدّعى الإرسال، وتظهر الحالة "غير مفعّلة" في لوحة التحكم.
 */

export interface EmailStatus {
  enabled: boolean;
  provider: string;
  missing: string[];
}

export function getEmailStatus(): EmailStatus {
  const missing: string[] = [];
  if (!process.env.RESEND_API_KEY?.trim()) missing.push("RESEND_API_KEY");
  if (!process.env.EMAIL_FROM?.trim()) missing.push("EMAIL_FROM");
  return { enabled: missing.length === 0, provider: "Resend", missing };
}

export type SendEmailResult =
  | { ok: true; id: string }
  | { ok: false; reason: "not_configured" | "provider_error"; error: string };

export async function sendEmail(input: {
  to: string;
  subject: string;
  html: string;
  text: string;
}): Promise<SendEmailResult> {
  const status = getEmailStatus();
  if (!status.enabled) {
    return {
      ok: false,
      reason: "not_configured",
      error: `خدمة البريد غير مفعّلة. المتغيرات الناقصة: ${status.missing.join(", ")}`,
    };
  }

  try {
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${process.env.RESEND_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: process.env.EMAIL_FROM,
        to: [input.to],
        subject: input.subject,
        html: input.html,
        text: input.text,
      }),
      cache: "no-store",
    });
    const data = (await response.json().catch(() => ({}))) as { id?: string; message?: string };
    if (!response.ok || !data.id) {
      return {
        ok: false,
        reason: "provider_error",
        error: data.message ?? `Email provider responded with ${response.status}`,
      };
    }
    return { ok: true, id: data.id };
  } catch (error) {
    return {
      ok: false,
      reason: "provider_error",
      error: error instanceof Error ? error.message : "Unknown email error",
    };
  }
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function buildReservationEmail(input: { brandName: string; productTitle: string; supportEmail: string }) {
  const product = escapeHtml(input.productTitle);
  const brand = escapeHtml(input.brandName);
  const subject = `تم تسجيل بريدك لمنتج: ${input.productTitle}`;
  const support = input.supportEmail
    ? `<p style="margin:16px 0 0;font-size:13px;color:#555">للاستفسار: ${escapeHtml(input.supportEmail)}</p>`
    : "";
  const html = `<!doctype html><html lang="ar" dir="rtl"><body style="margin:0;background:#f7f5f1;font-family:Tahoma,Arial,sans-serif;color:#0c0b14">
  <div style="max-width:560px;margin:0 auto;padding:32px 20px">
    <div style="background:#0c0b14;color:#fff;border-radius:16px;padding:28px">
      <p style="margin:0;font-size:13px;color:#b9b3cc">${brand}</p>
      <h1 style="margin:12px 0 0;font-size:22px;line-height:1.5">تم تسجيل بريدك</h1>
    </div>
    <div style="background:#fff;border-radius:16px;padding:28px;margin-top:16px;line-height:1.9">
      <p style="margin:0">المنتج: <strong>${product}</strong></p>
      <p style="margin:16px 0 0">شكراً لاهتمامك. تم تسجيل بريدك لهذا المنتج.</p>
      <p style="margin:16px 0 0"><strong>الدفع غير مفعّل بعد</strong>، لذلك لم يُخصم أي مبلغ ولم يكتمل أي شراء.</p>
      <p style="margin:16px 0 0">سنخبرك على هذا البريد في حال توفرت وسيلة الدفع.</p>
      ${support}
    </div>
  </div></body></html>`;
  const text = [
    `تم تسجيل بريدك لمنتج: ${input.productTitle}.`,
    "شكراً لاهتمامك. الدفع غير مفعّل بعد، لذلك لم يُخصم أي مبلغ ولم يكتمل أي شراء.",
    "سنخبرك على هذا البريد في حال توفرت وسيلة الدفع.",
    input.supportEmail ? `للاستفسار: ${input.supportEmail}` : "",
  ]
    .filter(Boolean)
    .join("\n");
  return { subject, html, text };
}

export function buildDeliveryEmail(input: {
  projectName: string;
  productTitle: string;
  downloadUrl: string;
  expiresAt: Date;
  supportEmail: string;
}) {
  const expires = new Intl.DateTimeFormat("ar", {
    dateStyle: "medium",
    numberingSystem: "latn",
  }).format(input.expiresAt);
  const project = escapeHtml(input.projectName);
  const product = escapeHtml(input.productTitle);
  const url = escapeHtml(input.downloadUrl);

  const subject = `تأكيد الشراء: ${input.productTitle}`;
  const html = `<!doctype html><html lang="ar" dir="rtl"><body style="margin:0;background:#f7f5f1;font-family:Tahoma,Arial,sans-serif;color:#0c0b14">
  <div style="max-width:560px;margin:0 auto;padding:32px 20px">
    <div style="background:#0c0b14;color:#fff;border-radius:16px;padding:28px">
      <p style="margin:0;font-size:13px;color:#b9b3cc">${project}</p>
      <h1 style="margin:12px 0 0;font-size:22px;line-height:1.5">شكراً لشرائك! تم تأكيد طلبك</h1>
    </div>
    <div style="background:#fff;border-radius:16px;padding:28px;margin-top:16px;line-height:1.9">
      <p style="margin:0">المنتج: <strong>${product}</strong></p>
      <p style="margin:16px 0 0">يمكنك تحميل الملفات من الرابط الآمن التالي:</p>
      <p style="margin:20px 0;text-align:center">
        <a href="${url}" style="display:inline-block;background:#6d4aff;color:#fff;text-decoration:none;padding:14px 28px;border-radius:12px;font-weight:bold">تحميل المنتج</a>
      </p>
      <p style="margin:0;font-size:13px;color:#555">هذا الرابط شخصي وصالح حتى ${expires}، ويسمح بعدد محدود من التحميلات. لا تشاركه مع غيرك.</p>
      <p style="margin:16px 0 0;font-size:13px;color:#555">إذا واجهت مشكلة، تواصل معنا${input.supportEmail ? ` عبر ${escapeHtml(input.supportEmail)}` : ""}.</p>
    </div>
  </div></body></html>`;

  const text = [
    `شكراً لشرائك من ${input.projectName}.`,
    `المنتج: ${input.productTitle}`,
    `رابط التحميل (صالح حتى ${expires}): ${input.downloadUrl}`,
    "لا تشارك هذا الرابط مع غيرك.",
  ].join("\n");

  return { subject, html, text };
}
