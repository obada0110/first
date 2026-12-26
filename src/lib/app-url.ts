import "server-only";
import { headers } from "next/headers";

/**
 * العنوان العام للموقع المستخدم في روابط البريد والعودة من بوابة الدفع.
 * - في الإنتاج: اضبط APP_URL صراحةً (لا تعتمد على ترويسة Host).
 * - في التطوير/المعاينة: يُشتق من ترويسات الطلب تلقائيًا.
 */
export async function resolveAppUrl(): Promise<string> {
  const fixed = (process.env.APP_URL || "").trim().replace(/\/+$/, "");
  if (fixed) return fixed;
  try {
    const h = await headers();
    const host = h.get("x-forwarded-host")?.split(",")[0].trim() || h.get("host");
    if (host) {
      const proto = h.get("x-forwarded-proto")?.split(",")[0].trim() || (/^(localhost|127\.0\.0\.1)(:|$)/.test(host) ? "http" : "https");
      return `${proto}://${host}`;
    }
  } catch {
    /* خارج سياق طلب */
  }
  return "http://localhost:3000";
}

export const appUrlIsConfigured = () => Boolean((process.env.APP_URL || "").trim());
