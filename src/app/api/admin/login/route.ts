import { eq } from "drizzle-orm";
import { db } from "@/db";
import { admins } from "@/db/schema";
import {
  checkLoginRateLimit,
  clearLoginAttempts,
  createSessionValue,
  recordFailedLogin,
  sessionCookieHeader,
  verifyPassword,
} from "@/lib/auth";
import { isValidEmail, jsonError } from "@/lib/utils";

export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as { email?: string; password?: string } | null;
  const email = (body?.email ?? "").trim().toLowerCase();
  const password = body?.password ?? "";
  if (!isValidEmail(email) || !password) return jsonError("أدخل البريد الإلكتروني وكلمة المرور");

  if (!checkLoginRateLimit(email)) {
    return jsonError("محاولات كثيرة. حاول مرة أخرى بعد 15 دقيقة.", 429);
  }

  const [admin] = await db.select().from(admins).where(eq(admins.email, email)).limit(1);
  const valid = admin ? await verifyPassword(password, admin.passwordHash) : false;
  if (!admin || !valid) {
    recordFailedLogin(email);
    return jsonError("بيانات الدخول غير صحيحة", 401);
  }

  const session = createSessionValue(admin.id);
  if (!session) {
    return jsonError("لوحة التحكم غير مفعّلة: يجب ضبط ADMIN_SESSION_SECRET (32 حرفاً على الأقل)", 500);
  }

  clearLoginAttempts(email);
  const maxAge = 12 * 60 * 60;
  return new Response(JSON.stringify({ ok: true }), {
    status: 200,
    headers: {
      "Content-Type": "application/json",
      "Set-Cookie": sessionCookieHeader(session, maxAge),
    },
  });
}
