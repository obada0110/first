import { db } from "@/db";
import { payments, orders } from "@/db/schema";
import { eq } from "drizzle-orm";
import { getActiveProvider } from "@/lib/payments";
import { createPendingOrder } from "@/lib/orders";
import { getPublishedProductBySlug } from "@/lib/catalog";
import { getAppUrl, isValidEmail, jsonError } from "@/lib/utils";

/**
 * بدء عملية الشراء:
 * 1) التحقق من مزود الدفع المفعّل (لا يوجد دفع وهمي).
 * 2) إنشاء طلب معلّق، ثم إنشاء جلسة دفع لدى المزود.
 * 3) إرجاع رابط الدفع. الطلب لا يُعتمد إلا بحدث webhook موقّع من المزود.
 */
export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as { productSlug?: string; email?: string } | null;
  const email = (body?.email ?? "").trim().toLowerCase();
  const slug = (body?.productSlug ?? "").trim();
  if (!isValidEmail(email)) return jsonError("أدخل بريداً إلكترونياً صحيحاً لإرسال رابط التحميل إليه");
  if (!slug) return jsonError("المنتج غير محدد");

  const provider = getActiveProvider();
  if (!provider) {
    return jsonError(
      "بوابة الدفع غير مفعّلة حالياً. لن يتم تنفيذ أي عملية شراء حتى يتم ربط مزود دفع حقيقي.",
      503,
      { paymentsEnabled: false },
    );
  }

  const product = await getPublishedProductBySlug(slug);
  if (!product) return jsonError("المنتج غير متاح للشراء", 404);
  if (product.fileCount === 0) {
    return jsonError("ملفات هذا المنتج قيد الإعداد ولا يمكن شراؤه بعد", 409);
  }

  const orderId = await createPendingOrder({
    productId: product.id,
    productTitle: product.title,
    buyerEmail: email,
    amountCents: product.priceCents,
    currency: product.currency,
  });

  const origin = getAppUrl();
  try {
    const session = await provider.createCheckout({
      orderId,
      productTitle: product.title,
      amountCents: product.priceCents,
      currency: product.currency,
      buyerEmail: email,
      successUrl: `${origin}/checkout/success?order=${orderId}`,
      cancelUrl: `${origin}/products/${product.slug}?canceled=1`,
    });

    await db.insert(payments).values({
      orderId,
      provider: provider.id,
      providerSessionId: session.providerSessionId,
      status: "pending",
      amountCents: product.priceCents,
      currency: product.currency,
    });

    return Response.json({ ok: true, url: session.redirectUrl, orderId });
  } catch (error) {
    await db.update(orders).set({ status: "failed", updatedAt: new Date() }).where(eq(orders.id, orderId));
    console.error("[checkout] provider error", error);
    return jsonError("تعذّر بدء الدفع مع مزود الدفع. حاول مرة أخرى لاحقاً.", 502);
  }
}
