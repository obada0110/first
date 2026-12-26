import Link from "next/link";
import { AlertTriangle, ArrowLeft, CheckCircle2 } from "lucide-react";
import { getStats } from "@/lib/orders";
import { getSetting } from "@/lib/settings";
import { getPaymentProvider, paymentsEnabled } from "@/lib/payments";
import { emailEnabled, getEmailProvider } from "@/lib/email";
import { listAllProducts, listProductFiles } from "@/lib/products";
import { formatDate, formatUsd } from "@/lib/utils";
import { appUrlIsConfigured } from "@/lib/app-url";
import { env } from "@/lib/env";
import { PageHeader, Panel } from "@/components/admin/PageHeader";
import { StatusPill } from "@/components/admin/StatusPill";

export default async function DashboardPage() {
  const [stats, site, products] = await Promise.all([getStats(), getSetting("site"), listAllProducts()]);
  const published = products.filter((p) => p.status === "published");
  const filesPerProduct = await Promise.all(published.map(async (p) => ({ p, n: (await listProductFiles(p.id)).length })));
  const withoutFiles = filesPerProduct.filter((x) => x.n === 0);

  const checklist = [
    { ok: paymentsEnabled(), label: paymentsEnabled() ? `الدفع مفعّل عبر ${getPaymentProvider().displayName}` : "الدفع غير مفعّل — لا يمكن للزوار الشراء بعد", href: "/admin/integrations" },
    { ok: emailEnabled(), label: emailEnabled() ? `البريد مفعّل عبر ${getEmailProvider().displayName}` : "خدمة البريد غير مفعّلة — روابط التحميل لن تُرسل تلقائيًا", href: "/admin/integrations" },
    { ok: Boolean(site.supportEmail), label: site.supportEmail ? `بريد الدعم: ${site.supportEmail}` : "لم يُضبط بريد الدعم", href: "/admin/settings" },
    { ok: !site.name.includes("مؤقت"), label: site.name.includes("مؤقت") ? "اسم المشروع ما زال مؤقتًا" : `اسم المشروع: ${site.name}`, href: "/admin/settings" },
    ...(env.isProd ? [{ ok: appUrlIsConfigured(), label: appUrlIsConfigured() ? "APP_URL مضبوط" : "APP_URL غير مضبوط — روابط البريد قد تكون خاطئة", href: "/admin/integrations" }] : []),
    { ok: withoutFiles.length === 0 && published.length > 0, label: published.length === 0 ? "لا توجد منتجات منشورة" : withoutFiles.length ? `منتجات منشورة بلا ملفات: ${withoutFiles.map((x) => x.p.name).join("، ")}` : "كل المنتجات المنشورة لديها ملفات", href: "/admin/products" },
  ];

  const cards = [
    { label: "إجمالي الإيرادات", value: formatUsd(stats.revenueCents), sub: stats.refundedCents ? `مسترد: ${formatUsd(stats.refundedCents)}` : "من الطلبات المدفوعة" },
    { label: "المبيعات الناجحة", value: String(stats.paid), sub: `${stats.customers} مشترٍ` },
    { label: "إجمالي الطلبات", value: String(stats.orders), sub: `معلّق ${stats.pending} · فاشل ${stats.failed} · مسترد ${stats.refunded}` },
    { label: "المنتجات", value: String(stats.products), sub: `${stats.publishedProducts} منشور` },
  ];

  return (
    <>
      <PageHeader title="نظرة عامة" description="أرقام حقيقية من قاعدة البيانات." />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map((c) => (
          <div key={c.label} className="card p-5">
            <div className="text-xs font-semibold text-ink-muted">{c.label}</div>
            <div className="num mt-1 font-heading text-3xl font-black">{c.value}</div>
            <div className="mt-1 text-xs text-ink-muted">{c.sub}</div>
          </div>
        ))}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_1.4fr]">
        <Panel title="جاهزية الإطلاق" description="ما يلزم قبل البيع الفعلي.">
          <ul className="space-y-2">
            {checklist.map((c) => (
              <li key={c.label}>
                <Link href={c.href} className={`flex items-start gap-3 rounded-2xl border p-3 text-sm transition hover:bg-paper ${c.ok ? "border-emerald-100" : "border-amber-200 bg-amber-50/50"}`}>
                  {c.ok ? <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" /> : <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />}
                  <span className="flex-1">{c.label}</span>
                  <ArrowLeft className="mt-0.5 h-4 w-4 shrink-0 text-ink-muted" />
                </Link>
              </li>
            ))}
          </ul>
        </Panel>
        <Panel title="أحدث الطلبات">
          {stats.recent.length === 0 ? (
            <p className="text-sm text-ink-muted">لا توجد طلبات بعد.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="admin-table">
                <thead><tr><th>الطلب</th><th>البريد</th><th>المبلغ</th><th>الحالة</th><th>التاريخ</th></tr></thead>
                <tbody>
                  {stats.recent.map((o) => (
                    <tr key={o.id}>
                      <td><Link href={`/admin/orders/${o.id}`} className="num font-bold text-brand-700 hover:underline">{o.orderNumber}</Link></td>
                      <td dir="ltr" className="text-start">{o.email}</td>
                      <td className="num">{formatUsd(o.amountCents)}</td>
                      <td><StatusPill status={o.status} /></td>
                      <td className="whitespace-nowrap text-xs text-ink-muted">{formatDate(o.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          <Link href="/admin/orders" className="btn-ghost mt-3 text-xs">كل الطلبات ←</Link>
        </Panel>
      </div>
    </>
  );
}
