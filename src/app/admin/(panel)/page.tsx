import Link from "next/link";
import { desc, sql } from "drizzle-orm";
import { db } from "@/db";
import { orders, products } from "@/db/schema";
import { Badge, Card, Notice, PageHeader, StatCard } from "@/components/admin/ui";
import { PaymentBadge } from "@/components/admin/OrdersTable";
import { getPaymentStatus } from "@/lib/payments";
import { getEmailStatus } from "@/lib/email";
import { getStorageStatus } from "@/lib/storage";
import { formatDate, formatUsd } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function AdminDashboard() {
  // كل الأرقام من قاعدة البيانات مباشرة
  const [orderStats] = await db
    .select({
      total: sql<number>`count(*)::int`,
      paid: sql<number>`(count(*) filter (where ${orders.status} = 'paid'))::int`,
      pending: sql<number>`(count(*) filter (where ${orders.status} = 'pending'))::int`,
      failed: sql<number>`(count(*) filter (where ${orders.status} = 'failed'))::int`,
      revenueCents: sql<number>`(coalesce(sum(${orders.amountCents}) filter (where ${orders.status} = 'paid'), 0))::int`,
    })
    .from(orders);

  const [productStats] = await db
    .select({
      total: sql<number>`count(*)::int`,
      published: sql<number>`(count(*) filter (where ${products.status} = 'published'))::int`,
    })
    .from(products);

  const recent = await db
    .select({
      id: orders.id,
      buyerEmail: orders.buyerEmail,
      productTitle: orders.productTitle,
      amountCents: orders.amountCents,
      status: orders.status,
      createdAt: orders.createdAt,
    })
    .from(orders)
    .orderBy(desc(orders.createdAt))
    .limit(5);

  const payment = getPaymentStatus();
  const email = getEmailStatus();
  const storage = getStorageStatus();

  return (
    <div className="space-y-8">
      <PageHeader title="الإحصائيات" description="أرقام حقيقية محسوبة مباشرة من قاعدة البيانات." />

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="إجمالي الإيرادات (المدفوعة)" value={formatUsd(orderStats.revenueCents)} />
        <StatCard label="إجمالي المبيعات" value={String(orderStats.paid)} hint="طلبات مدفوعة ومؤكدة" />
        <StatCard label="عدد الطلبات" value={String(orderStats.total)} />
        <StatCard label="عدد المنتجات" value={String(productStats.total)} hint={`${productStats.published} منشور`} />
      </div>

      <Card title="حالة الطلبات">
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="flex items-center justify-between rounded-xl bg-mint/10 p-4">
            <span className="text-sm font-medium">ناجحة</span>
            <span className="text-xl font-bold">{orderStats.paid}</span>
          </div>
          <div className="flex items-center justify-between rounded-xl bg-gold/15 p-4">
            <span className="text-sm font-medium">معلّقة</span>
            <span className="text-xl font-bold">{orderStats.pending}</span>
          </div>
          <div className="flex items-center justify-between rounded-xl bg-danger/10 p-4">
            <span className="text-sm font-medium">فاشلة</span>
            <span className="text-xl font-bold">{orderStats.failed}</span>
          </div>
        </div>
      </Card>

      <div className="grid gap-6 xl:grid-cols-3">
        <Card title="تخزين الملفات (Cloudflare R2)">
          <div className="flex items-center gap-3">
            <Badge tone={storage.enabled ? "green" : "amber"}>{storage.enabled ? "مفعّل" : "غير مفعّل"}</Badge>
            <span className="text-sm">المزود: {storage.provider}</span>
          </div>
          {!storage.enabled && (
            <div className="mt-4">
              <Notice tone="warn">
                رفع الملفات والوسائط وتحميلها معطّل حتى ضبط Cloudflare R2 مع سياسة CORS.
                {storage.missing.length > 0 && (
                  <p className="mt-2 text-xs" dir="ltr">Missing: {storage.missing.join(", ")}</p>
                )}
              </Notice>
            </div>
          )}
        </Card>

        <Card title="بوابة الدفع">
          <div className="flex items-center gap-3">
            <Badge tone={payment.enabled ? "green" : "amber"}>{payment.enabled ? "مفعّلة" : "غير مفعّلة"}</Badge>
            <span className="text-sm">{payment.label}</span>
          </div>
          {!payment.enabled && (
            <div className="mt-4">
              <Notice tone="warn">
                الشراء معطّل حتى ربط مزود دفع حقيقي. الإعداد عبر متغيرات البيئة:
                <ul className="mt-2 list-disc ps-5 text-xs" dir="ltr">
                  <li>PAYMENT_PROVIDER=stripe</li>
                  <li>STRIPE_SECRET_KEY</li>
                  <li>STRIPE_WEBHOOK_SECRET (/api/payments/webhook/stripe)</li>
                </ul>
                {payment.missing.length > 0 && (
                  <p className="mt-2 text-xs">الناقص: {payment.missing.join("، ")}</p>
                )}
              </Notice>
            </div>
          )}
        </Card>

        <Card title="البريد الإلكتروني (التسليم)">
          <div className="flex items-center gap-3">
            <Badge tone={email.enabled ? "green" : "amber"}>{email.enabled ? "مفعّل" : "غير مفعّل"}</Badge>
            <span className="text-sm">مزود البريد: {email.provider}</span>
          </div>
          {!email.enabled && (
            <div className="mt-4">
              <Notice tone="warn">
                التسليم التلقائي عبر البريد غير مفعّل. يمكنك نسخ روابط التحميل يدوياً من صفحة الطلبات.
                {email.missing.length > 0 && <p className="mt-2 text-xs" dir="ltr">Missing: {email.missing.join(", ")}</p>}
              </Notice>
            </div>
          )}
        </Card>
      </div>

      <Card title="آخر الطلبات">
        {recent.length === 0 ? (
          <p className="text-sm text-muted">لا توجد طلبات بعد.</p>
        ) : (
          <ul className="divide-y divide-line">
            {recent.map((order) => (
              <li key={order.id} className="flex flex-col gap-2 py-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <p className="truncate text-sm font-medium" dir="ltr">{order.buyerEmail}</p>
                  <p className="text-xs text-muted">{order.productTitle} · {formatDate(order.createdAt)}</p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-sm font-semibold" dir="ltr">{formatUsd(order.amountCents)}</span>
                  <PaymentBadge status={order.status} />
                </div>
              </li>
            ))}
          </ul>
        )}
        <Link href="/admin/orders" className="mt-4 inline-block text-sm font-semibold text-brand">
          عرض كل الطلبات ←
        </Link>
      </Card>
    </div>
  );
}
