import { notFound } from "next/navigation";
import { asc, eq } from "drizzle-orm";
import { db } from "@/db";
import { productFiles, productItems, products } from "@/db/schema";
import { PageHeader, Badge } from "@/components/admin/ui";
import { ProductForm } from "@/components/admin/ProductForm";
import { DeleteProductButton, FilesManager, ItemsManager } from "@/components/admin/ProductManagers";
import { isUuid } from "@/lib/utils";

export const dynamic = "force-dynamic";

export default async function EditProductPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!isUuid(id)) notFound();

  const [product] = await db.select().from(products).where(eq(products.id, id)).limit(1);
  if (!product) notFound();

  const [files, items] = await Promise.all([
    db.select().from(productFiles).where(eq(productFiles.productId, id)).orderBy(asc(productFiles.createdAt)),
    db
      .select()
      .from(productItems)
      .where(eq(productItems.productId, id))
      .orderBy(asc(productItems.sortOrder), asc(productItems.createdAt)),
  ]);

  return (
    <div className="space-y-8">
      <PageHeader
        title={product.title}
        description={`الرابط: /products/${product.slug}`}
        actions={
          <>
            <Badge tone={product.status === "published" ? "green" : "gray"}>
              {product.status === "published" ? "منشور" : "مخفي"}
            </Badge>
            <a href={`/products/${product.slug}`} target="_blank" rel="noopener noreferrer" className="inline-flex items-center rounded-xl border border-line bg-surface px-4 py-2 text-sm font-medium hover:border-brand">
              معاينة الصفحة
            </a>
          </>
        }
      />

      <ProductForm
        initial={{
          id: product.id,
          title: product.title,
          slug: product.slug,
          tagline: product.tagline,
          description: product.description,
          priceUsd: (product.priceCents / 100).toFixed(2),
          status: product.status,
          sortOrder: product.sortOrder,
          coverImageUrl: product.coverImageUrl,
          demoVideoUrl: product.demoVideoUrl,
        }}
      />

      <FilesManager
        productId={product.id}
        files={files.map((f) => ({
          id: f.id,
          originalName: f.originalName,
          sizeBytes: f.sizeBytes,
          mimeType: f.mimeType,
          createdAt: f.createdAt.toISOString(),
        }))}
      />

      <ItemsManager
        productId={product.id}
        items={items.map((i) => ({
          id: i.id,
          kind: i.kind,
          title: i.title,
          description: i.description,
          sortOrder: i.sortOrder,
        }))}
      />

      <div className="rounded-2xl border border-danger/20 bg-surface p-6">
        <p className="mb-4 text-sm text-muted">
          لا يمكن حذف منتج له طلبات. أخفِه بدلاً من حذفه للحفاظ على سجلات المبيعات.
        </p>
        <DeleteProductButton productId={product.id} title={product.title} />
      </div>
    </div>
  );
}
