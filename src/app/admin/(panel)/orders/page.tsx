import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { orders, products } from "@/db/schema";
import { OrdersTable, type OrderRowView } from "@/components/admin/OrdersTable";
import { PageHeader } from "@/components/admin/ui";
import { formatDate, formatUsd } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function OrdersPage() {
  const rows = await db
    .select({
      id: orders.id,
      buyerEmail: orders.buyerEmail,
      productTitle: orders.productTitle,
      amountCents: orders.amountCents,
      status: orders.status,
      deliveryStatus: orders.deliveryStatus,
      deliveryError: orders.deliveryError,
      createdAt: orders.createdAt,
      productSlug: products.slug,
    })
    .from(orders)
    .innerJoin(products, eq(products.id, orders.productId))
    .orderBy(desc(orders.createdAt))
    .limit(300);

  const view: OrderRowView[] = rows.map((row) => ({
    id: row.id,
    createdAt: formatDate(row.createdAt),
    buyerEmail: row.buyerEmail,
    productTitle: row.productTitle,
    amountLabel: formatUsd(row.amountCents),
    status: row.status,
    deliveryStatus: row.deliveryStatus,
    deliveryError: row.deliveryError,
  }));

  return (
    <div className="space-y-8">
      <PageHeader
        title="الطلبات"
        description="كل الطلبات مع حالة الدفع وحالة التسليم. يمكن إعادة إرسال رابط التحميل للطلبات المدفوعة فقط."
      />
      <OrdersTable rows={view} />
    </div>
  );
}
