import { and, desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { products, reservations } from "@/db/schema";
import { buildReservationEmail, sendEmail, type SendEmailResult } from "@/lib/email";
import { getSettings } from "@/lib/settings";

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

  const [row] = await db
    .select({ id: reservations.id, confirmationSentAt: reservations.confirmationSentAt })
    .from(reservations)
    .where(and(eq(reservations.productId, product.id), eq(reservations.email, email)))
    .limit(1);
  if (!row) return null;

  return {
    reservationId: row.id,
    productTitle: product.title,
    /** true إذا لم تُرسل رسالة التأكيد بعد (حجز جديد أو إرسال سابق فشل) */
    needsConfirmation: row.confirmationSentAt === null,
  };
}

/**
 * يرسل للمشتري رسالة على بريده تؤكد تسجيل الحجز. يُسجَّل وقت الإرسال عند النجاح فقط،
 * فلا تُرسل الرسالة مرتين لنفس البريد، وتُعاد المحاولة عند فشل سابق.
 */
export async function sendReservationConfirmation(
  reservationId: string,
  email: string,
  productTitle: string,
): Promise<SendEmailResult> {
  const settings = await getSettings();
  const content = buildReservationEmail({
    brandName: settings["brand.name"],
    productTitle,
    supportEmail: settings["brand.supportEmail"],
  });
  const result = await sendEmail({ to: email, ...content });
  if (result.ok) {
    await db
      .update(reservations)
      .set({ confirmationSentAt: new Date() })
      .where(eq(reservations.id, reservationId));
  }
  return result;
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
