import { saveReservation } from "@/lib/reservations";
import { isValidEmail, jsonError } from "@/lib/utils";

/**
 * حجز نسخة بالبريد الإلكتروني. لا يُخصم أي مبلغ هنا، والحجز لا يساوي الشراء.
 */
export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as { productSlug?: string; email?: string } | null;
  const email = (body?.email ?? "").trim().toLowerCase();
  const slug = (body?.productSlug ?? "").trim();
  if (!isValidEmail(email)) return jsonError("أدخل بريداً إلكترونياً صحيحاً");
  if (!slug) return jsonError("المنتج غير محدد");

  const result = await saveReservation(slug, email);
  if (!result) return jsonError("المنتج غير متاح للحجز", 404);

  return Response.json({
    ok: true,
    message: "تم تسجيل بريدك. الدفع غير مفعّل بعد، ولم يُخصم أي مبلغ ولم يكتمل أي شراء.",
  });
}
