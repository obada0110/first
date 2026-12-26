import { saveReservation, sendReservationConfirmation } from "@/lib/reservations";
import { isValidEmail, jsonError } from "@/lib/utils";

/**
 * حجز نسخة بالبريد الإلكتروني. لا يُخصم أي مبلغ هنا، والحجز لا يساوي الشراء.
 * يُرسل للمشتري رسالة تأكيد على بريده، ويُعلَن النجاح في الواجهة فقط إذا أُرسلت فعلاً.
 */
export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as { productSlug?: string; email?: string } | null;
  const email = (body?.email ?? "").trim().toLowerCase();
  const slug = (body?.productSlug ?? "").trim();
  if (!isValidEmail(email)) return jsonError("أدخل بريداً إلكترونياً صحيحاً");
  if (!slug) return jsonError("المنتج غير محدد");

  const reservation = await saveReservation(slug, email);
  if (!reservation) return jsonError("المنتج غير متاح للحجز", 404);

  let emailSent = !reservation.needsConfirmation;
  let emailReason: "sent" | "not_configured" | "provider_error" | "already_sent" = emailSent ? "already_sent" : "sent";
  if (reservation.needsConfirmation) {
    const result = await sendReservationConfirmation(reservation.reservationId, email, reservation.productTitle);
    emailSent = result.ok;
    emailReason = result.ok ? "sent" : result.reason;
    if (!result.ok) console.error("[reservations] confirmation email failed:", result.error);
  }

  const message = emailSent
    ? "تم تسجيل بريدك، وأرسلنا إليك رسالة تأكيد على بريدك. الدفع غير مفعّل بعد، ولم يُخصم أي مبلغ ولم يكتمل أي شراء. سنخبرك على بريدك في حال توفرت وسيلة الدفع."
    : emailReason === "not_configured"
      ? "تم تسجيل بريدك، لكن إرسال رسالة التأكيد غير مفعّل على الموقع حالياً. الدفع غير مفعّل بعد، ولم يُخصم أي مبلغ."
      : "تم تسجيل بريدك، لكن تعذّر إرسال رسالة التأكيد الآن. أعد إرسال النموذج لإعادة المحاولة. لم يُخصم أي مبلغ.";

  return Response.json({ ok: true, emailSent, message });
}
