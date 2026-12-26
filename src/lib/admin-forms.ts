import "server-only";
import { z } from "zod";

/** أدوات مشتركة لقراءة نماذج لوحة التحكم */
export const str = (fd: FormData, k: string) => String(fd.get(k) ?? "").trim();
export const num = (fd: FormData, k: string, d = 0) => {
  const n = Number(String(fd.get(k) ?? "").replace(/[^\d.-]/g, ""));
  return Number.isFinite(n) ? n : d;
};
export function json<S extends z.ZodTypeAny>(fd: FormData, k: string, schema: S, fallback: z.output<S>): z.output<S> {
  const raw = String(fd.get(k) ?? "");
  if (!raw) return fallback;
  try {
    const parsed = schema.safeParse(JSON.parse(raw));
    return parsed.success ? (parsed.data as z.output<S>) : fallback;
  } catch {
    return fallback;
  }
}
/** تحويل الدولارات (نص) إلى سنتات بدقة */
export function dollarsToCents(s: string) {
  const clean = s.replace(/[^\d.]/g, "");
  if (!clean) return NaN;
  const [whole, frac = ""] = clean.split(".");
  return Number(whole || "0") * 100 + Number((frac + "00").slice(0, 2));
}
export function flash(path: string, kind: "ok" | "err", msg: string) {
  const u = new URL(path, "http://x");
  u.searchParams.set(kind, msg);
  return u.pathname + u.search;
}
