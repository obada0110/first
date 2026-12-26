import type { Metadata } from "next";
import Link from "next/link";
import { Download, FileArchive, ShieldCheck } from "lucide-react";
import { resolveDownloadToken } from "@/lib/orders";
import { listProductFiles } from "@/lib/products";
import { getSetting } from "@/lib/settings";
import { formatBytes, formatDate } from "@/lib/utils";
import { SiteShell } from "@/components/site/SiteShell";
import { Notice } from "@/components/ui/Toast";

export const metadata: Metadata = { title: "تحميل الملفات", robots: { index: false, follow: false } };

const REASONS: Record<string, string> = {
  invalid: "رابط التحميل غير صالح.",
  revoked: "أُلغي هذا الرابط (ربما أُرسل إليك رابط أحدث).",
  expired: "انتهت صلاحية هذا الرابط.",
  exhausted: "استُنفد عدد مرات التحميل المسموح بها لهذا الرابط.",
  unpaid: "لم يُؤكَّد الدفع لهذا الطلب بعد.",
};

export default async function DownloadPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const [res, site] = await Promise.all([resolveDownloadToken(token), getSetting("site")]);

  return (
    <SiteShell nav={false} ctaHref="/" ctaLabel="الرئيسية">
      <div className="container-x max-w-2xl py-12 sm:py-20">
        {!res.ok ? (
          <div className="card p-8 text-center">
            <h1 className="text-2xl font-black">تعذّر فتح رابط التحميل</h1>
            <div className="mt-4"><Notice kind="error">{REASONS[res.reason]}</Notice></div>
            <p className="mt-6 text-sm leading-relaxed text-ink-muted">
              إن كنت قد اشتريت المنتج فتواصل مع الدعم مع ذكر رقم طلبك لإعادة إرسال رابط جديد
              {site.supportEmail ? <>: <a href={`mailto:${site.supportEmail}`} className="font-bold text-brand-700 underline" dir="ltr">{site.supportEmail}</a></> : "."}
            </p>
            <Link href="/" className="btn-secondary mt-8">العودة إلى الرئيسية</Link>
          </div>
        ) : (
          <DownloadList token={token} orderNumber={res.order.orderNumber} productId={res.order.productId} productName={res.order.productNameSnapshot} expiresAt={res.link.expiresAt} remaining={res.link.maxUses - res.link.useCount} />
        )}
      </div>
    </SiteShell>
  );
}

async function DownloadList(props: { token: string; orderNumber: string; productId: string; productName: string; expiresAt: Date; remaining: number }) {
  const files = await listProductFiles(props.productId);
  return (
    <div className="card p-6 sm:p-8">
      <span className="eyebrow"><ShieldCheck className="h-4 w-4" /> رابط آمن · طلب <span className="num">{props.orderNumber}</span></span>
      <h1 className="mt-4 text-2xl font-black sm:text-3xl">{props.productName}</h1>
      <p className="mt-2 text-sm text-ink-muted">
        صالح حتى {formatDate(props.expiresAt)} · المتبقي <span className="num">{props.remaining}</span> تحميلًا (كل ملف يُحسب مرة).
      </p>
      {files.length === 0 ? (
        <div className="mt-6"><Notice kind="warn">لم تُرفع ملفات لهذا المنتج بعد. تواصل مع الدعم مع ذكر رقم الطلب.</Notice></div>
      ) : (
        <ul className="mt-6 divide-y divide-paper-line rounded-2xl border border-paper-line">
          {files.map((f) => (
            <li key={f.id} className="flex items-center justify-between gap-4 p-4">
              <div className="flex min-w-0 items-center gap-3">
                <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-700"><FileArchive className="h-5 w-5" /></span>
                <div className="min-w-0">
                  <div className="truncate font-bold">{f.fileName}</div>
                  <div className="num text-xs text-ink-muted">{formatBytes(f.sizeBytes)}</div>
                </div>
              </div>
              <a href={`/download/${props.token}/${f.id}`} className="btn-primary btn-sm shrink-0" download>
                <Download className="h-4 w-4" /> تحميل
              </a>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
