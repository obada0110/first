import { SiteHeader } from "@/components/site/SiteHeader";
import { SiteFooter } from "@/components/site/SiteFooter";
import { checkDownloadToken, getFilesForProduct } from "@/lib/downloads";
import { getSettings } from "@/lib/settings";
import { formatDate, formatBytes } from "@/lib/format";
import { Download, Lock } from "lucide-react";

export const dynamic = "force-dynamic";
export const metadata = { title: "تحميل المنتج" };

const REASONS: Record<string, string> = {
  invalid: "رابط التحميل غير صالح. تأكد من نسخه كاملاً من البريد الإلكتروني.",
  expired: "انتهت صلاحية رابط التحميل. تواصل مع الدعم لإعادة إرساله.",
  revoked: "تم إلغاء هذا الرابط. استخدم أحدث رابط وصلك بالبريد.",
  limit_reached: "تم استنفاد عدد التحميلات المسموح بها لهذا الرابط. تواصل مع الدعم.",
  not_paid: "لم يتم تأكيد الدفع لهذا الطلب بعد.",
};

export default async function DownloadPage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const settings = await getSettings();
  const check = await checkDownloadToken(token);

  return (
    <>
      <SiteHeader brandName={settings["brand.name"]} tagline={settings["brand.tagline"]} />
      <main className="px-5 py-20">
        <div className="mx-auto max-w-2xl">
          {!check.ok ? (
            <div className="box-pop card-glow reveal rounded-[32px] border border-line bg-surface p-10 text-center">
              <Lock className="mx-auto text-danger" size={36} />
              <h1 className="mt-6 text-2xl font-bold">لا يمكن فتح الرابط</h1>
              <p className="mt-3 text-muted">{REASONS[check.reason] ?? "رابط غير متاح."}</p>
            </div>
          ) : (
            <DownloadList token={token} productId={check.productId} productTitle={check.productTitle} expiresAt={check.expiresAt} />
          )}
        </div>
      </main>
      <SiteFooter brandName={settings["brand.name"]} ownerName={settings["brand.owner"]} supportEmail={settings["brand.supportEmail"]} supportUrl={settings["brand.supportUrl"]} />
    </>
  );
}

async function DownloadList({
  token,
  productId,
  productTitle,
  expiresAt,
}: {
  token: string;
  productId: string;
  productTitle: string;
  expiresAt: Date;
}) {
  const files = await getFilesForProduct(productId);
  return (
    <div className="box-pop card-glow reveal rounded-[32px] border border-line bg-surface p-8 md:p-10">
      <p className="text-sm font-medium text-brand">تحميل آمن</p>
      <h1 className="mt-2 text-2xl font-bold">{productTitle}</h1>
      <p className="mt-3 text-sm text-muted">
        صالح حتى {formatDate(expiresAt)}. الروابط شخصية، لا تشاركها مع غيرك.
      </p>

      {files.length === 0 ? (
        <p className="box-pop mt-8 rounded-2xl bg-paper p-5 text-sm text-muted">
          ملفات المنتج قيد الإعداد. تواصل مع الدعم إذا لزم الأمر.
        </p>
      ) : (
        <ul className="mt-8 divide-y divide-line rounded-2xl border border-line">
          {files.map((file) => (
            <li key={file.id} className="flex flex-col gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <p className="truncate font-semibold" dir="auto">{file.originalName}</p>
                <p className="text-xs text-muted">{formatBytes(file.sizeBytes)}</p>
              </div>
              <a
                href={`/api/download/${encodeURIComponent(token)}/${file.id}`}
                className="gold-edge btn-primary focus-ring inline-flex shrink-0 items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold text-white"
              >
                <Download size={16} /> تحميل
              </a>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
