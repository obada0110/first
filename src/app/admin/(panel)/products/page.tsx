import Link from "next/link";
import { asc, sql } from "drizzle-orm";
import { db } from "@/db";
import { orders, productFiles, products } from "@/db/schema";
import { Badge, btnPrimary, Card, PageHeader } from "@/components/admin/ui";
import { formatUsd } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function ProductsPage() {
  const rows = await db.select().from(products).orderBy(asc(products.sortOrder), asc(products.createdAt));
  const fileCounts = await db
    .select({ productId: productFiles.productId, count: sql<number>`count(*)::int` })
    .from(productFiles)
    .groupBy(productFiles.productId);
  const orderCounts = await db
    .select({ productId: orders.productId, count: sql<number>`count(*)::int` })
    .from(orders)
    .groupBy(orders.productId);
  const filesMap = new Map(fileCounts.map((r) => [r.productId, r.count]));
  const ordersMap = new Map(orderCounts.map((r) => [r.productId, r.count]));

  return (
    <div className="space-y-8">
      <PageHeader
        title="المنتجات"
        description="أضف منتجات جديدة، وعدّل الأسعار والملفات والمحتوى وحالة النشر."
        actions={
          <Link href="/admin/products/new" className={btnPrimary}>
            + منتج جديد
          </Link>
        }
      />

      <Card>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-sm">
            <thead className="text-xs text-muted">
              <tr>
                <th className="pb-3 text-start font-semibold">المنتج</th>
                <th className="pb-3 text-start font-semibold">السعر</th>
                <th className="pb-3 text-start font-semibold">الحالة</th>
                <th className="pb-3 text-start font-semibold">الملفات</th>
                <th className="pb-3 text-start font-semibold">الطلبات</th>
                <th className="pb-3 text-start font-semibold">إجراء</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {rows.length === 0 && (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-muted">لا توجد منتجات بعد.</td>
                </tr>
              )}
              {rows.map((product) => (
                <tr key={product.id}>
                  <td className="py-4">
                    <p className="font-semibold">{product.title}</p>
                    <p className="text-xs text-muted" dir="ltr">/products/{product.slug}</p>
                  </td>
                  <td className="py-4 font-semibold" dir="ltr">{formatUsd(product.priceCents)}</td>
                  <td className="py-4">
                    <Badge tone={product.status === "published" ? "green" : "gray"}>
                      {product.status === "published" ? "منشور" : "مخفي"}
                    </Badge>
                  </td>
                  <td className="py-4">{filesMap.get(product.id) ?? 0}</td>
                  <td className="py-4">{ordersMap.get(product.id) ?? 0}</td>
                  <td className="py-4">
                    <Link href={`/admin/products/${product.id}`} className="font-semibold text-brand">
                      تعديل
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
