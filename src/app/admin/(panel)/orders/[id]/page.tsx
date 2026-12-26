import Link from "next/link";
import { notFound } from "next/navigation";
import { Mail, RefreshCw } from "lucide-react";
import { activeDownloadLink, orderDetails } from "@/lib/orders";
import { formatDate, formatUsd } from "@/lib/utils";
import { PageHeader, Panel } from "@/components/admin/PageHeader";
import { Flash } from "@/components/admin/Flash";
import { StatusPill } from "@/components/admin/StatusPill";
import { ConfirmSubmit, SubmitButton } from "@/components/admin/SubmitButton";
import { Notice } from "@/components/ui/Toast";
import { CopyButton } from "@/app/order/[id]/CopyButton";
import { markPaidAction, markStatusAction, resendDownloadAction } from "../../../actions";

export default async function OrderDetailPage({ params, searchParams }: { params: Promise<{ id: string }>; searchParams: Promise<Record<string, string | undefined>> }) {
  const { id } = await params;
  const sp = await searchParams;
  const det = await orderDetails(id);
  if (!det) notFound();
  const { order, payments, links, emails, product } = det;
  const active = order.status === "paid" ? await activeDownloadLink(order.id) : null;

  return (
    <>
      <PageHeader title={`طلب ${order.orderNumber}`} description={`${formatDate(order.createdAt)} · ${order.productNameSnapshot}`} actions={<StatusPill status={order.status} />} />
      <Flash sp={sp} />
      <div className="grid gap-6 lg:grid-cols-[1.2fr_.8fr]">
        <div className="space-y-6">
          <Panel title="بيانات الطلب">
            <dl className="grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2">
              <Row k="البريد الإلكتروني"><span dir="ltr">{order.email}</span></Row>
              <Row k="المبلغ"><span className="num font-bold">{formatUsd(order.amountCents)} {order.currency}</span></Row>
              <Row k="المنتج">{product ? <Link href={`/admin/products/${product.id}`} className="text-brand-700 hover:underline">{order.productNameSnapshot}</Link> : order.productNameSnapshot}</Row>
              <Row k="مزوّد الدفع">{order.paymentProvider}</Row>
              <Row k="معرّف الجلسة لدى البوابة"><span dir="ltr" className="break-all text-xs">{order.providerCheckoutId ?? "—"}</span></Row>
              <Row k="معرّف الدفعة"><span dir="ltr" className="break-all text-xs">{order.providerPaymentId ?? "—"}</span></Row>
              <Row k="تاريخ الدفع">{formatDate(order.paidAt)}</Row>
              <Row k="آخر تحديث">{formatDate(order.updatedAt)}</Row>
            </dl>
            {order.notes && <pre className="mt-4 whitespace-pre-wrap rounded-xl bg-paper-soft p-3 text-xs leading-relaxed">{order.notes}</pre>}
          </Panel>

          <Panel title="التسليم" description="روابط التحميل الصادرة لهذا الطلب.">
            {order.status !== "paid" ? (
              <Notice kind="info">لا يُنشأ رابط تحميل إلا بعد تأكيد الدفع.</Notice>
            ) : (
              <>
                {active?.url ? (
                  <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4">
                    <div className="text-xs font-bold text-emerald-900">الرابط الفعّال الحالي</div>
                    <div className="mt-1 break-all font-mono text-xs" dir="ltr">{active.url}</div>
                    <div className="mt-2 flex flex-wrap items-center gap-2 text-xs text-emerald-900/80">
                      <span>ينتهي {formatDate(active.link.expiresAt)}</span>·<span className="num">المتبقي {active.remaining} / {active.link.maxUses}</span>
                      <CopyButton text={active.url} />
                    </div>
                  </div>
                ) : (
                  <Notice kind="warn">لا يوجد رابط فعّال (منتهٍ أو ملغى). أنشئ رابطًا جديدًا.</Notice>
                )}
                <form action={resendDownloadAction} className="mt-4">
                  <input type="hidden" name="orderId" value={order.id} />
                  <SubmitButton className="btn-primary btn-sm" pendingText="جارٍ الإنشاء…"><RefreshCw className="h-4 w-4" /> إنشاء رابط جديد وإرساله بالبريد</SubmitButton>
                  <p className="help">يُلغي الرابط السابق ويُنشئ رابطًا جديدًا بصلاحية كاملة. إن كانت خدمة البريد غير مفعّلة فانسخ الرابط وأرسله يدويًا.</p>
                </form>
              </>
            )}
            {links.length > 0 && (
              <table className="admin-table mt-5">
                <thead><tr><th>أُنشئ</th><th>ينتهي</th><th>الاستخدام</th><th>الحالة</th></tr></thead>
                <tbody>
                  {links.map((l) => (
                    <tr key={l.id}>
                      <td className="text-xs">{formatDate(l.createdAt)}</td>
                      <td className="text-xs">{formatDate(l.expiresAt)}</td>
                      <td className="num text-xs">{l.useCount} / {l.maxUses}</td>
                      <td className="text-xs">{l.revokedAt ? "ملغى" : l.expiresAt.getTime() < Date.now() ? "منتهٍ" : "فعّال"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </Panel>

          <Panel title="سجل البريد">
            {emails.length === 0 ? (
              <p className="text-sm text-ink-muted">لم تُرسل رسائل لهذا الطلب.</p>
            ) : (
              <ul className="space-y-2 text-sm">
                {emails.map((e) => (
                  <li key={e.id} className="flex flex-wrap items-center gap-2 rounded-xl bg-paper-soft px-3 py-2">
                    <Mail className="h-4 w-4 text-ink-muted" />
                    <span className="font-semibold">{e.subject}</span>
                    <span className={`status-pill ${e.status === "sent" ? "bg-emerald-100 text-emerald-800" : e.status === "failed" ? "bg-red-100 text-red-800" : "bg-amber-100 text-amber-800"}`}>
                      {e.status === "sent" ? "أُرسلت" : e.status === "failed" ? "فشلت" : "لم تُرسل (البريد غير مفعّل)"}
                    </span>
                    <span className="text-xs text-ink-muted">{formatDate(e.createdAt)} · {e.provider}</span>
                    {e.error && e.error !== "EMAIL_NOT_CONFIGURED" && <span className="w-full text-xs text-red-700">{e.error}</span>}
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>

        <div className="space-y-6">
          {order.status === "pending" && (
            <Panel title="تأكيد الدفع يدويًا" description="استخدمه فقط إذا استلمت المبلغ فعلًا خارج البوابة (تحويل بنكي مثلًا) وتحققت منه. يُسجَّل باسمك مع الملاحظة.">
              <form action={markPaidAction} className="space-y-3">
                <input type="hidden" name="orderId" value={order.id} />
                <textarea name="note" required minLength={5} rows={3} placeholder="مثال: استلمت تحويلًا بقيمة 10$ عبر … بتاريخ … مرجع رقم …" className="input text-sm" />
                <ConfirmSubmit message={`تأكيد استلام ${formatUsd(order.amountCents)} من ${order.email}؟ سيُنشأ رابط تحميل ويُرسل للمشتري.`} className="btn-brand btn-sm w-full">تأكيد الدفع وتسليم المنتج</ConfirmSubmit>
              </form>
            </Panel>
          )}
          <Panel title="تغيير الحالة">
            <div className="flex flex-wrap gap-2">
              {order.status === "pending" && (
                <>
                  <form action={markStatusAction}><input type="hidden" name="orderId" value={order.id} /><input type="hidden" name="status" value="cancelled" /><ConfirmSubmit message="إلغاء هذا الطلب؟" className="btn-secondary btn-sm">إلغاء الطلب</ConfirmSubmit></form>
                  <form action={markStatusAction}><input type="hidden" name="orderId" value={order.id} /><input type="hidden" name="status" value="failed" /><ConfirmSubmit message="تعليم الطلب فاشلًا؟" className="btn-secondary btn-sm">تعليم كفاشل</ConfirmSubmit></form>
                </>
              )}
              {order.status === "paid" && (
                <form action={markStatusAction}><input type="hidden" name="orderId" value={order.id} /><input type="hidden" name="status" value="refunded" /><ConfirmSubmit message="تعليم الطلب مستردًا؟ ستُلغى روابط التحميل. (الاسترداد المالي نفسه يتم من لوحة بوابة الدفع.)" className="btn-danger">تعليم كمسترد</ConfirmSubmit></form>
              )}
              {["failed", "cancelled", "refunded"].includes(order.status) && <p className="text-sm text-ink-muted">لا توجد إجراءات إضافية لهذه الحالة.</p>}
            </div>
          </Panel>
          <Panel title="سجل الدفع">
            {payments.length === 0 ? (
              <p className="text-sm text-ink-muted">لا توجد دفعات مسجّلة.</p>
            ) : (
              <ul className="space-y-2 text-sm">
                {payments.map((p) => (
                  <li key={p.id} className="rounded-xl bg-paper-soft px-3 py-2">
                    <div className="flex items-center justify-between"><span className="font-semibold">{p.provider} · {p.status}</span><span className="num">{formatUsd(p.amountCents)}</span></div>
                    <div className="text-xs text-ink-muted">{formatDate(p.createdAt)}{p.providerRef ? ` · ${p.providerRef}` : ""}{p.confirmedByAdminId ? " · تأكيد يدوي" : ""}</div>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>
      </div>
    </>
  );
}

function Row({ k, children }: { k: string; children: React.ReactNode }) {
  return (
    <div>
      <dt className="text-xs font-semibold text-ink-muted">{k}</dt>
      <dd className="mt-0.5">{children}</dd>
    </div>
  );
}
