import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { products, reservations } from "@/db/schema";

/**
 * حفظ حجز بريد لمنتج منشور. الحجز المكرر لنفس البريد والمنتج لا يُنشئ سجلاً جديداً.
 * لا يُنفَّذ أي خصم ولا يُعتبر الحجز شراءً.
 */
export async function saveReservation(productSlug: string, email: string) {
  const [product] = await db
    .select({ id: products.id, title: products.title })
    .from(products)
    .where(eq(products.slug, productSlug))
    .limit(1);
  if (!product) return null;

  await db
    .insert(reservations)
    .values({ productId: product.id, productTitle: product.title, email })
    .onConflictDoNothing({ target: [reservations.productId, reservations.email] });

  return { productTitle: product.title };
}

export async function listReservations(limit = 5000) {
  return db
    .select({
      id: reservations.id,
      email: reservations.email,
      productTitle: reservations.productTitle,
      productSlug: products.slug,
      createdAt: reservations.createdAt,
    })
    .from(reservations)
    .innerJoin(products, eq(products.id, reservations.productId))
    .orderBy(desc(reservations.createdAt))
    .limit(limit);
}

/** تحويل إلى CSV بترميز UTF-8 مع BOM ليقرأ Excel العربية بشكل صحيح */
export function reservationsToCsv(rows: Awaited<ReturnType<typeof listReservations>>): string {
  const escape = (value: string) => `"${value.replace(/"/g, '""')}"`;
  const header = ["البريد الإلكتروني", "المنتج", "المعرّف", "تاريخ الحجز"];
  const lines = rows.map((row) =>
    [row.email, row.productTitle, row.productSlug, row.createdAt.toISOString()].map(escape).join(","),
  );
  return "\uFEFF" + [header.map(escape).join(","), ...lines].join("\r\n") + "\r\n";
}
