import { createHmac, randomBytes, scrypt as scryptCb, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { admins } from "@/db/schema";
import { jsonError } from "@/lib/utils";

export const SESSION_COOKIE = "admin_session";
const SESSION_TTL_MS = 12 * 60 * 60 * 1000;

function scryptAsync(password: string, salt: Buffer, keylen: number): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scryptCb(password, salt, keylen, (err, key) => (err ? reject(err) : resolve(key)));
  });
}

/** تجزئة كلمة المرور باستخدام scrypt */
export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  const key = await scryptAsync(password, salt, 64);
  return `scrypt$${salt.toString("hex")}$${key.toString("hex")}`;
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [algo, saltHex, hashHex] = stored.split("$");
  if (algo !== "scrypt" || !saltHex || !hashHex) return false;
  const expected = Buffer.from(hashHex, "hex");
  const actual = await scryptAsync(password, Buffer.from(saltHex, "hex"), expected.length);
  return actual.length === expected.length && timingSafeEqual(actual, expected);
}

export function getSessionSecret(): string | null {
  const secret = process.env.ADMIN_SESSION_SECRET?.trim();
  return secret && secret.length >= 32 ? secret : null;
}

function sign(payload: string, secret: string): string {
  return createHmac("sha256", secret).update(payload).digest("base64url");
}

/** إنشاء قيمة الجلسة الموقّعة */
export function createSessionValue(adminId: string): string | null {
  const secret = getSessionSecret();
  if (!secret) return null;
  const payload = Buffer.from(
    JSON.stringify({ sub: adminId, exp: Date.now() + SESSION_TTL_MS }),
  ).toString("base64url");
  return `${payload}.${sign(payload, secret)}`;
}

function readSessionValue(value: string): { sub: string } | null {
  const secret = getSessionSecret();
  if (!secret) return null;
  const [payload, signature] = value.split(".");
  if (!payload || !signature) return null;
  const expected = Buffer.from(sign(payload, secret));
  const given = Buffer.from(signature);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as {
      sub: string;
      exp: number;
    };
    if (typeof data.exp !== "number" || data.exp < Date.now()) return null;
    return { sub: data.sub };
  } catch {
    return null;
  }
}

/** المدير الحالي إن كانت الجلسة صالحة وحسابه ما زال موجوداً */
export async function getCurrentAdmin(): Promise<{ id: string; email: string } | null> {
  const store = await cookies();
  const raw = store.get(SESSION_COOKIE)?.value;
  if (!raw) return null;
  const session = readSessionValue(raw);
  if (!session) return null;
  const [admin] = await db
    .select({ id: admins.id, email: admins.email })
    .from(admins)
    .where(eq(admins.id, session.sub))
    .limit(1);
  return admin ?? null;
}

/** حماية مسارات الـ API الخاصة بالمدير */
export async function requireAdminApi(): Promise<{ id: string; email: string } | Response> {
  const admin = await getCurrentAdmin();
  if (!admin) return jsonError("غير مصرح. يرجى تسجيل الدخول كمدير.", 401);
  return admin;
}

export function sessionCookieHeader(value: string, maxAgeSeconds: number): string {
  const siteUrl = process.env.APP_URL?.trim() || process.env.URL?.trim() || "";
  const secure = siteUrl.startsWith("https://") ? "; Secure" : "";
  return `${SESSION_COOKIE}=${value}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAgeSeconds}${secure}`;
}

const attempts = new Map<string, { count: number; resetAt: number }>();

/** حد بسيط لمحاولات تسجيل الدخول: 5 محاولات كل 15 دقيقة لكل بريد */
export function checkLoginRateLimit(key: string): boolean {
  const now = Date.now();
  const entry = attempts.get(key);
  if (!entry || entry.resetAt < now) {
    attempts.set(key, { count: 0, resetAt: now + 15 * 60 * 1000 });
    return true;
  }
  return entry.count < 5;
}

export function recordFailedLogin(key: string) {
  const entry = attempts.get(key);
  if (entry) entry.count += 1;
}

export function clearLoginAttempts(key: string) {
  attempts.delete(key);
}
