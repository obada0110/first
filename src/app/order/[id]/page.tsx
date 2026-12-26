import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { CheckCircle2, Clock, Download, Mail, XCircle } from "lucide-react";
import { activeDownloadLink, getOrderByAccessToken } from "@/lib/orders";
import { getProductById, listProductFiles } from "@/lib/products";
import { getSetting } from "@/lib/settings";
import { db, schema } from "@/lib/db";
import { and, desc, eq } from "drizzle-orm";
import { formatBytes, formatDate, formatUsd } from "@/lib/utils";
import { SiteShell } from "@/components/site/SiteShell";
import { Notice } from "@/components/ui/Toast";
import { StatusPoller } from "./StatusPoller";
import { CopyButton } from "./CopyButton";

export const metadata: Metadata = { title: "طلبك", robots: { index: false, follow: false } };

export default async function OrderPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | undefined>> }) {
  const { id } = await params;
  const sp = await searchParams;
  const order = await getOrderByAccessToken(id, sp.t);
  if (!order) notFound();
  const [product, site] = await Promise.all([getProductById(order.productId), getSetting("site")]);
  const token = sp.t!;

  const paid = order.status === "paid";
  const link = paid ? await activeDownloadLink(order.id) : null;
  const files = paid ? await listProductFiles(order.productId) : [];
  const d = await db();
  const lastEmail = paid
    ? await d
        .select()
        .from(schema.emailLog)
        .where(and(eq(schema.emailLog.orderId, order.id), eq(schema.emailLog.template, "purchase")))
        .orderBy(desc(schema.emailLog.createdAt))
        .get()
    : null;

  const waitingGateway = order.status === "pending" && order.paymentProvider !== "none" && !sp.cancelled;

  return (
    <SiteShell nav={false} ctaHref="/" ctaLabel="الرئيسية">
      <div className="container-x max-w-3xl py-10 sm:py-16">
        {waitingGateway && <StatusPoller orderId={order.id} token={token} current={order.status} />}

        {paid && (
          <>
            <div className="text-center">
              <span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-emerald-100 text-emerald-700">
                <CheckCircle2 className="h-9 w-9" />
              </span>
              <h1 className="mt-5 text-3xl font-black">تم تأكيد الدفع، شكرًا لك!</h1>
              <p className="mt-2 text-ink-muted">
                رقم طلبك <b className="num">{order.orderNumber}</b> · {formatDate(order.paidAt)}
              </p>
            </div>

            <div className="card mt-8 p-6 sm:p-8">
              <div className="flex items-start justify-between gap-4">
                <div>
                  <div className="text-xs font-semibold text-ink-muted">المنتج</div>
                  <div className="mt-1 text-lg font-extrabold">{order.productNameSnapshot}</div>
                </div>
                <div className="num font-heading text-2xl font-black">{formatUsd(order.amountCents)}</div>
              </div>

              {link?.url ? (
                <div className="mt-6 rounded-2xl bg-ink p-5 text-white">
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <div className="font-extrabold">رابط التحميل الخاص بك</div>
                      <div className="mt-1 text-xs text-white/60">
                        صالح حتى {formatDate(link.link.expiresAt)} · المتبقي <span className="num">{link.remaining}</span> تحميلًا
                      </div>
                    </div>
                    <div className="flex gap-2">
                      <CopyButton text={link.url} />
                      <a href={link.url} className="btn-brand btn-sm">
                        <Download className="h-4 w-4" /> فتح صفحة التحميل
                      </a>
                    </div>
                  </div>
                  {files.length > 0 && (
                    <ul className="mt-4 divide-y divide-white/10 border-t border-white/10 pt-2 text-sm">
                      {files.map((f) => (
                        <li key={f.id} className="flex items-center justify-between py-2">
                          <span className="truncate">{f.fileName}</span>
                          <span className="num text-xs text-white/50">{formatBytes(f.sizeBytes)}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              ) : (
                <div className="mt-6">
                  <Notice kind="warn">لا يوجد رابط تحميل فعّال حاليًا. تواصل مع الدعم مع ذكر رقم الطلب لإعادة إرساله.</Notice>
                </div>
              )}

              <div className="mt-5">
                {lastEmail?.status === "sent" ? (
                  <Notice kind="success">
                    <Mail className="me-1 inline h-4 w-4" /> أرسلنا نسخة من هذا الرابط إلى <b dir="ltr">{order.email}</b>. إن لم تصلك خلال دقائق فتفقّد مجلد الرسائل غير المرغوبة.
                  </Notice>
                ) : (
                  <Notice kind="info">
                    احتفظ بهذا الرابط أو انسخه الآن{site.supportEmail ? <>، وللمساعدة راسلنا على <a href={`mailto:${site.supportEmail}`} className="font-bold underline" dir="ltr">{site.supportEmail}</a></> : null}.
                  </Notice>
                )}
              </div>
            </div>
          </>
        )}

        {order.status === "pending" && order.paymentProvider === "none" && (
          <div className="card p-6 text-center sm:p-10">
            <span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-amber-100 text-amber-700">
              <Clock className="h-9 w-9" />
            </span>
            <h1 className="mt-5 text-3xl font-black">سجّلنا طلبك</h1>
            <p className="mx-auto mt-3 max-w-md leading-relaxed text-ink-muted">
              الدفع الإلكتروني غير متاح حاليًا، لذلك <b>لم يُخصم منك أي مبلغ ولم يكتمل الشراء بعد</b>. سنراسلك على <b dir="ltr">{order.email}</b> فور توفر الدفع.
            </p>
            <div className="mt-6 inline-block rounded-2xl bg-paper-soft px-5 py-3 text-sm">
              رقم الطلب: <b className="num">{order.orderNumber}</b> · {order.productNameSnapshot} · <span className="num">{formatUsd(order.amountCents)}</span>
            </div>
            {site.supportEmail && (
              <p className="mt-6 text-sm text-ink-muted">
                تريد إتمام الشراء الآن؟ راسلنا على <a href={`mailto:${site.supportEmail}`} className="font-bold text-brand-700 underline" dir="ltr">{site.supportEmail}</a> مع ذكر رقم الطلب.
              </p>
            )}
            <Link href="/" className="btn-secondary mt-8">العودة إلى الرئيسية</Link>
          </div>
        )}

        {waitingGateway && (
          <div className="card p-6 text-center sm:p-10">
            <span className="mx-auto grid h-16 w-16 animate-pulseDot place-items-center rounded-full bg-brand-100 text-brand-700">
              <Clock className="h-9 w-9" />
            </span>
            <h1 className="mt-5 text-3xl font-black">بانتظار تأكيد الدفع</h1>
            <p className="mx-auto mt-3 max-w-md leading-relaxed text-ink-muted">
              {sp.from === "gateway"
                ? "عدت من بوابة الدفع. ننتظر تأكيد العملية من البوابة؛ تتحدث هذه الصفحة تلقائيًا خلال ثوانٍ."
                : "لم يكتمل الدفع بعد. يمكنك إعادة المحاولة من صفحة المنتج."}
            </p>
            <div className="mt-6 inline-block rounded-2xl bg-paper-soft px-5 py-3 text-sm">
              رقم الطلب: <b className="num">{order.orderNumber}</b>
            </div>
            <div className="mt-8">
              <Link href={product ? `/checkout/${product.slug}` : "/"} className="btn-secondary">إعادة المحاولة</Link>
            </div>
          </div>
        )}

        {(order.status === "failed" || order.status === "cancelled" || (order.status === "pending" && sp.cancelled && order.paymentProvider !== "none")) && (
          <div className="card p-6 text-center sm:p-10">
            <span className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-red-100 text-red-700">
              <XCircle className="h-9 w-9" />
            </span>
            <h1 className="mt-5 text-3xl font-black">لم يكتمل الدفع</h1>
            <p className="mx-auto mt-3 max-w-md leading-relaxed text-ink-muted">لم يُخصم أي مبلغ. يمكنك إعادة المحاولة في أي وقت.</p>
            <Link href={product ? `/checkout/${product.slug}` : "/"} className="btn-primary mt-8">إعادة المحاولة</Link>
          </div>
        )}

        {order.status === "refunded" && (
          <div className="card p-6 text-center sm:p-10">
            <h1 className="text-3xl font-black">تم استرداد هذا الطلب</h1>
            <p className="mt-3 text-ink-muted">أُلغيت روابط التحميل الخاصة به. للاستفسار تواصل مع الدعم.</p>
          </div>
        )}
      </div>
    </SiteShell>
  );
}
