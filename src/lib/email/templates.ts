import { formatDate, formatUsd } from "../utils";

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c] as string);

export function purchaseEmail(args: {
  siteName: string;
  supportEmail: string;
  productName: string;
  orderNumber: string;
  amountCents: number;
  paidAt: Date;
  downloadUrl: string;
  orderUrl: string;
  expiresAt: Date;
  maxUses: number;
}) {
  const subject = `تأكيد شراء ${args.productName} — طلب ${args.orderNumber}`;
  const text = [
    `شكرًا لشرائك من ${args.siteName}.`,
    ``,
    `المنتج: ${args.productName}`,
    `رقم الطلب: ${args.orderNumber}`,
    `المبلغ: ${formatUsd(args.amountCents)}`,
    `تاريخ الدفع: ${formatDate(args.paidAt)}`,
    ``,
    `رابط التحميل الآمن (صالح حتى ${formatDate(args.expiresAt)}، ولعدد ${args.maxUses} تحميلات):`,
    args.downloadUrl,
    ``,
    `صفحة طلبك: ${args.orderUrl}`,
    ``,
    args.supportEmail ? `للمساعدة راسلنا على ${args.supportEmail} مع ذكر رقم الطلب.` : ``,
  ].join("\n");

  const html = `<!doctype html><html lang="ar" dir="rtl"><body style="margin:0;background:#f6f5f1;font-family:Tahoma,Arial,sans-serif;color:#0f1115">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:32px 16px">
<table role="presentation" width="100%" style="max-width:560px;background:#fff;border-radius:16px;border:1px solid #e6e1d6" cellpadding="0" cellspacing="0">
<tr><td style="padding:28px 28px 8px;font-size:22px;font-weight:bold">شكرًا لشرائك من ${esc(args.siteName)} 🎉</td></tr>
<tr><td style="padding:0 28px 16px;font-size:15px;line-height:1.8;color:#3c404b">تم تأكيد دفعك بنجاح. هذه تفاصيل طلبك ورابط التحميل الخاص بك.</td></tr>
<tr><td style="padding:0 28px">
<table role="presentation" width="100%" style="background:#faf8f3;border-radius:12px;font-size:14px;line-height:1.9" cellpadding="16" cellspacing="0"><tr><td>
<div><b>المنتج:</b> ${esc(args.productName)}</div>
<div><b>رقم الطلب:</b> ${esc(args.orderNumber)}</div>
<div><b>المبلغ:</b> ${formatUsd(args.amountCents)}</div>
<div><b>تاريخ الدفع:</b> ${esc(formatDate(args.paidAt))}</div>
</td></tr></table></td></tr>
<tr><td align="center" style="padding:24px 28px 8px">
<a href="${esc(args.downloadUrl)}" style="display:inline-block;background:#5a33f7;color:#fff;text-decoration:none;font-weight:bold;font-size:16px;padding:14px 28px;border-radius:12px">تحميل الملفات</a>
</td></tr>
<tr><td style="padding:0 28px 20px;font-size:13px;line-height:1.8;color:#5b6070;text-align:center">
الرابط صالح حتى ${esc(formatDate(args.expiresAt))} ولعدد ${args.maxUses} تحميلات. إن انتهت صلاحيته يمكنك طلب إعادة إرساله.<br>
<a href="${esc(args.orderUrl)}" style="color:#5a33f7">صفحة طلبك</a>
</td></tr>
${args.supportEmail ? `<tr><td style="padding:0 28px 28px;font-size:13px;color:#5b6070;border-top:1px solid #eee;padding-top:16px">للمساعدة راسلنا على <a href="mailto:${esc(args.supportEmail)}" style="color:#5a33f7">${esc(args.supportEmail)}</a> مع ذكر رقم الطلب.</td></tr>` : `<tr><td style="padding:0 0 20px"></td></tr>`}
</table></td></tr></table></body></html>`;

  return { subject, text, html };
}
