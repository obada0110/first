import Link from "next/link";
import { Plus } from "lucide-react";
import { listAllProducts, listProductFiles } from "@/lib/products";
import { formatDate, formatUsd } from "@/lib/utils";
import { PageHeader } from "@/components/admin/PageHeader";
import { Flash } from "@/components/admin/Flash";
import { Pill } from "@/components/admin/StatusPill";

export default async function ProductsPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const sp = await searchParams;
  const products = await listAllProducts();
  const counts = Object.fromEntries(await Promise.all(products.map(async (p) => [p.id, (await listProductFiles(p.id)).length])));
  return (
    <>
      <PageHeader title="المنتجات" description="أضف منتجات جديدة دون أي تعديل في الكود؛ كل منتج منشور يحصل على صفحة بيع وصفحة شراء." actions={<Link href="/admin/products/new" className="btn-primary btn-sm"><Plus className="h-4 w-4" /> منتج جديد</Link>} />
      <Flash sp={sp} />
      <div className="card overflow-x-auto">
        <table className="admin-table">
          <thead><tr><th>المنتج</th><th>السعر</th><th>الحالة</th><th>الملفات</th><th>آخر تحديث</th><th></th></tr></thead>
          <tbody>
            {products.map((p) => (
              <tr key={p.id}>
                <td>
                  <div className="flex items-center gap-3">
                    <div className="h-10 w-14 shrink-0 overflow-hidden rounded-lg bg-gradient-to-br from-brand-100 to-glow-soft/60">
                      {p.coverUrl && /* eslint-disable-next-line @next/next/no-img-element */ <img src={p.coverUrl} alt="" className="h-full w-full object-cover" />}
                    </div>
                    <div className="min-w-0">
                      <Link href={`/admin/products/${p.id}`} className="font-bold hover:underline">{p.name}</Link>
                      <div className="truncate text-xs text-ink-muted" dir="ltr">/p/{p.slug}</div>
                    </div>
                  </div>
                </td>
                <td className="num font-bold">{formatUsd(p.priceCents)}</td>
                <td><Pill ok={p.status === "published"}>{p.status === "published" ? "منشور" : "مخفي"}</Pill></td>
                <td className="num">{counts[p.id]}</td>
                <td className="whitespace-nowrap text-xs text-ink-muted">{formatDate(p.updatedAt)}</td>
                <td className="text-end"><Link href={`/admin/products/${p.id}`} className="btn-ghost text-xs">تعديل</Link></td>
              </tr>
            ))}
            {products.length === 0 && <tr><td colSpan={6} className="py-10 text-center text-ink-muted">لا توجد منتجات بعد.</td></tr>}
          </tbody>
        </table>
      </div>
    </>
  );
}
