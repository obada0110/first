import "server-only";
import { resolveAppUrl } from "./app-url";
import { getPaymentProvider, paymentsEnabled } from "./payments";
import { getProductBySlug } from "./products";
import { createOrder, markOrderStatus, setOrderCheckout } from "./orders";
import { isValidEmail } from "./utils";

export type CheckoutStart =
  | { kind: "redirect"; url: string }
  | { kind: "payments_disabled"; orderId: string; accessToken: string }
  | { kind: "error"; message: string };

/* حدّ بسيط لإنشاء الطلبات لكل IP (في الذاكرة) لمنع الإغراق */
const buckets = new Map<string, number[]>();
function rateLimited(ip: string, max = 10, windowMs = 10 * 60_000) {
  const nowMs = Date.now();
  const arr = (buckets.get(ip) ?? []).filter((t) => nowMs - t < windowMs);
  arr.push(nowMs);
  buckets.set(ip, arr);
  return arr.length > max;
}

export async function startCheckout(args: { slug: string; email: string; ip: string | null }): Promise<CheckoutStart> {
  const email = args.email.trim().toLowerCase();
  if (!isValidEmail(email)) return { kind: "error", message: "أدخل بريدًا إلكترونيًا صحيحًا." };
  if (rateLimited(args.ip ?? "unknown")) return { kind: "error", message: "محاولات كثيرة. حاول مرة أخرى بعد قليل." };

  const product = await getProductBySlug(args.slug);
  if (!product) return { kind: "error", message: "المنتج غير متاح حاليًا." };

  const provider = getPaymentProvider();
  const enabled = paymentsEnabled();
  const { order, accessToken } = await createOrder({ productId: product.id, email, provider: enabled ? provider.id : "none" });

  if (!enabled) return { kind: "payments_disabled", orderId: order.id, accessToken };

  try {
    const appUrl = await resolveAppUrl();
    const session = await provider.createCheckout({
      order,
      product,
      successUrl: `${appUrl}/order/${order.id}?t=${accessToken}&from=gateway`,
      cancelUrl: `${appUrl}/order/${order.id}?t=${accessToken}&cancelled=1`,
    });
    await setOrderCheckout(order.id, session.providerCheckoutId);
    return { kind: "redirect", url: session.redirectUrl };
  } catch (e) {
    await markOrderStatus(order.id, "failed", `تعذّر إنشاء جلسة الدفع: ${e instanceof Error ? e.message : String(e)}`).catch(() => {});
    return { kind: "error", message: "تعذّر الاتصال ببوابة الدفع. حاول مرة أخرى أو تواصل مع الدعم." };
  }
}
