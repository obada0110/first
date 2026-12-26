import "server-only";
import { cookies, headers } from "next/headers";
import { and, eq, gt, lt, sql } from "drizzle-orm";
import { redirect } from "next/navigation";
import { cache } from "react";
import { db, schema } from "../db";
import { randomToken, sha256, clientIp } from "../utils";
import { env } from "../env";

export const SESSION_COOKIE = "ds_admin";
const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 7; // أسبوع

export async function createSession(adminId: string) {
  const d = await db();
  const token = randomToken(32);
  const h = await headers();
  await d.insert(schema.adminSessions).values({
    id: sha256(token),
    adminId,
    expiresAt: new Date(Date.now() + SESSION_TTL_MS),
    ip: clientIp(h),
    userAgent: h.get("user-agent")?.slice(0, 255) ?? null,
  });
  // تنظيف الجلسات المنتهية
  await d.delete(schema.adminSessions).where(lt(schema.adminSessions.expiresAt, new Date()));
  const jar = await cookies();
  jar.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: env.isProd,
    path: "/",
    maxAge: SESSION_TTL_MS / 1000,
  });
}

export async function destroySession() {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (token) {
    const d = await db();
    await d.delete(schema.adminSessions).where(eq(schema.adminSessions.id, sha256(token)));
  }
  jar.delete(SESSION_COOKIE);
}

/** المدير الحالي أو null — مُخزَّن مؤقتًا ضمن الطلب الواحد */
export const getCurrentAdmin = cache(async () => {
  const jar = await cookies();
  const token = jar.get(SESSION_COOKIE)?.value;
  if (!token) return null;
  const d = await db();
  const row = await d
    .select({ admin: schema.admins, session: schema.adminSessions })
    .from(schema.adminSessions)
    .innerJoin(schema.admins, eq(schema.admins.id, schema.adminSessions.adminId))
    .where(and(eq(schema.adminSessions.id, sha256(token)), gt(schema.adminSessions.expiresAt, new Date())))
    .get();
  return row?.admin ?? null;
});

export async function requireAdmin() {
  const admin = await getCurrentAdmin();
  if (!admin) redirect("/admin/login");
  return admin;
}

export async function adminCount() {
  const d = await db();
  const r = await d.select({ n: sql<number>`count(*)` }).from(schema.admins).get();
  return r?.n ?? 0;
}

/* ---------- حدّ محاولات تسجيل الدخول (في الذاكرة، لكل عملية خادم) ---------- */
const attempts = new Map<string, { count: number; first: number }>();
const WINDOW_MS = 15 * 60 * 1000;
const MAX_ATTEMPTS = 8;

export function loginRateLimited(key: string) {
  const nowMs = Date.now();
  const a = attempts.get(key);
  if (!a || nowMs - a.first > WINDOW_MS) return false;
  return a.count >= MAX_ATTEMPTS;
}
export function recordLoginFailure(key: string) {
  const nowMs = Date.now();
  const a = attempts.get(key);
  if (!a || nowMs - a.first > WINDOW_MS) attempts.set(key, { count: 1, first: nowMs });
  else a.count++;
}
export function clearLoginFailures(key: string) {
  attempts.delete(key);
}
