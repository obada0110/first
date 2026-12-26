"use server";

import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { startCheckout } from "@/lib/checkout";
import { clientIp } from "@/lib/utils";

export type CheckoutState = { error?: string } | undefined;

export async function checkoutAction(_prev: CheckoutState, formData: FormData): Promise<CheckoutState> {
  const slug = String(formData.get("slug") || "");
  const email = String(formData.get("email") || "");
  const agree = formData.get("agree") === "on";
  // حقل فخ للروبوتات: يجب أن يبقى فارغًا
  if (String(formData.get("website") || "")) return { error: "تعذّر إرسال الطلب." };
  if (!agree) return { error: "يجب الموافقة على شروط الاستخدام وسياسة الاسترداد للمتابعة." };

  const h = await headers();
  const result = await startCheckout({ slug, email, ip: clientIp(h) });
  if (result.kind === "error") return { error: result.message };
  if (result.kind === "redirect") redirect(result.url);
  redirect(`/order/${result.orderId}?t=${result.accessToken}`);
}
