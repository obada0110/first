"use server";

import { redirect } from "next/navigation";
import { headers } from "next/headers";
import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db, schema } from "@/lib/db";
import { adminCount, clearLoginFailures, createSession, destroySession, loginRateLimited, recordLoginFailure, requireAdmin } from "@/lib/auth/session";
import { hashPassword, passwordPolicyError, verifyPassword } from "@/lib/auth/password";
import { createProduct, deleteProduct, deleteProductFile, getProductById, setProductMedia, updateProduct, type ProductInput } from "@/lib/products";
import { deliverOrder, getOrder, markOrderPaid, markOrderStatus } from "@/lib/orders";
import { getSetting, setSetting } from "@/lib/settings";
import { homeSchema, includedItemSchema, policiesSchema, requirementItemSchema, siteSchema } from "@/lib/settings/schema";
import { sendEmail } from "@/lib/email";
import { clientIp, isValidEmail, newId } from "@/lib/utils";
import { dollarsToCents, flash, json, num, str } from "@/lib/admin-forms";

/* ================= المصادقة ================= */
export type AuthState = { error?: string } | undefined;

export async function setupAction(_p: AuthState, fd: FormData): Promise<AuthState> {
  if ((await adminCount()) > 0) return { error: "تم إعداد حساب المدير مسبقًا." };
  const name = str(fd, "name") || "المدير";
  const email = str(fd, "email").toLowerCase();
  const password = String(fd.get("password") ?? "");
  if (!isValidEmail(email)) return { error: "أدخل بريدًا إلكترونيًا صحيحًا." };
  const pe = passwordPolicyError(password);
  if (pe) return { error: pe };
  const d = await db();
  const id = newId();
  await d.insert(schema.admins).values({ id, email, name, passwordHash: await hashPassword(password) });
  await createSession(id);
  redirect("/admin");
}

export async function loginAction(_p: AuthState, fd: FormData): Promise<AuthState> {
  const email = str(fd, "email").toLowerCase();
  const password = String(fd.get("password") ?? "");
  const h = await headers();
  const key = `${clientIp(h) ?? "ip"}:${email}`;
  if (loginRateLimited(key)) return { error: "محاولات كثيرة فاشلة. انتظر 15 دقيقة ثم حاول مجددًا." };
  const d = await db();
  const admin = await d.select().from(schema.admins).where(eq(schema.admins.email, email)).get();
  const ok = admin ? await verifyPassword(password, admin.passwordHash) : await verifyPassword(password, "scrypt$16384$8$1$AAAAAAAAAAAAAAAAAAAAAA==$AA==");
  if (!admin || !ok) {
    recordLoginFailure(key);
    return { error: "البريد أو كلمة المرور غير صحيحة." };
  }
  clearLoginFailures(key);
  await d.update(schema.admins).set({ lastLoginAt: new Date() }).where(eq(schema.admins.id, admin.id));
  await createSession(admin.id);
  redirect("/admin");
}

export async function logoutAction() {
  await destroySession();
  redirect("/admin/login");
}

export async function changePasswordAction(fd: FormData) {
  const admin = await requireAdmin();
  const current = String(fd.get("current") ?? "");
  const next = String(fd.get("next") ?? "");
  if (!(await verifyPassword(current, admin.passwordHash))) redirect(flash("/admin/settings", "err", "كلمة المرور الحالية غير صحيحة"));
  const pe = passwordPolicyError(next);
  if (pe) redirect(flash("/admin/settings", "err", pe));
  const d = await db();
  await d.update(schema.admins).set({ passwordHash: await hashPassword(next) }).where(eq(schema.admins.id, admin.id));
  redirect(flash("/admin/settings", "ok", "تم تغيير كلمة المرور"));
}

/* ================= المنتجات ================= */
function readProductForm(fd: FormData): { input: ProductInput } | { error: string } {
  const name = str(fd, "name");
  if (!name) return { error: "اسم المنتج مطلوب" };
  const cents = dollarsToCents(str(fd, "price"));
  if (!Number.isFinite(cents) || cents < 50) return { error: "السعر غير صالح (الحد الأدنى 0.50 دولار)" };
  const status = str(fd, "status") === "published" ? "published" : "draft";
  const demoVideoUrl = str(fd, "demoVideoUrl");
  if (demoVideoUrl && !/^https?:\/\//i.test(demoVideoUrl)) return { error: "رابط الفيديو يجب أن يبدأ بـ http(s)://" };
  return {
    input: {
      name,
      slug: str(fd, "slug") || undefined,
      tagline: str(fd, "tagline"),
      description: String(fd.get("description") ?? "").trim(),
      priceCents: cents,
      status,
      demoVideoUrl: demoVideoUrl || null,
      badge: str(fd, "badge") || null,
      sortOrder: num(fd, "sortOrder", 0),
      included: json(fd, "included", z.array(includedItemSchema), []),
      requirements: json(fd, "requirements", z.array(requirementItemSchema), []),
    },
  };
}

export async function createProductAction(fd: FormData) {
  await requireAdmin();
  const r = readProductForm(fd);
  if ("error" in r) redirect(flash("/admin/products/new", "err", r.error));
  const id = await createProduct(r.input);
  revalidatePath("/", "layout");
  redirect(flash(`/admin/products/${id}`, "ok", "تم إنشاء المنتج"));
}

export async function updateProductAction(fd: FormData) {
  await requireAdmin();
  const id = str(fd, "id");
  const r = readProductForm(fd);
  if ("error" in r) redirect(flash(`/admin/products/${id}`, "err", r.error));
  try {
    await updateProduct(id, r.input);
  } catch (e) {
    redirect(flash(`/admin/products/${id}`, "err", e instanceof Error ? e.message : "تعذّر الحفظ"));
  }
  revalidatePath("/", "layout");
  redirect(flash(`/admin/products/${id}`, "ok", "تم حفظ التعديلات"));
}

export async function deleteProductAction(fd: FormData) {
  await requireAdmin();
  const id = str(fd, "id");
  try {
    await deleteProduct(id);
  } catch (e) {
    redirect(flash(`/admin/products/${id}`, "err", e instanceof Error ? e.message : "تعذّر الحذف"));
  }
  revalidatePath("/", "layout");
  redirect(flash("/admin/products", "ok", "تم حذف المنتج"));
}

export async function deleteProductFileAction(fd: FormData) {
  await requireAdmin();
  const productId = str(fd, "productId");
  await deleteProductFile(str(fd, "fileId"));
  revalidatePath(`/admin/products/${productId}`);
  redirect(flash(`/admin/products/${productId}`, "ok", "تم حذف الملف"));
}

export async function removeMediaAction(fd: FormData) {
  await requireAdmin();
  const productId = str(fd, "productId");
  const kind = str(fd, "kind");
  if (kind === "cover") await setProductMedia(productId, { coverImageKey: null });
  if (kind === "video") await setProductMedia(productId, { demoVideoKey: null });
  revalidatePath("/", "layout");
  redirect(flash(`/admin/products/${productId}`, "ok", "تمت الإزالة"));
}

/* ================= الطلبات ================= */
export async function resendDownloadAction(fd: FormData) {
  await requireAdmin();
  const id = str(fd, "orderId");
  const order = await getOrder(id);
  if (!order) redirect(flash("/admin/orders", "err", "الطلب غير موجود"));
  if (order.status !== "paid") redirect(flash(`/admin/orders/${id}`, "err", "لا يمكن إرسال رابط لطلب غير مدفوع"));
  const r = await deliverOrder(id);
  const msg = r.emailResult.ok ? "أُنشئ رابط جديد وأُرسل بالبريد" : `أُنشئ رابط جديد لكن البريد لم يُرسل (${r.emailResult.error === "EMAIL_NOT_CONFIGURED" ? "خدمة البريد غير مفعّلة" : r.emailResult.error}). انسخ الرابط من الأسفل وأرسله يدويًا.`;
  redirect(flash(`/admin/orders/${id}`, r.emailResult.ok ? "ok" : "err", msg));
}

export async function markPaidAction(fd: FormData) {
  const admin = await requireAdmin();
  const id = str(fd, "orderId");
  const note = str(fd, "note");
  if (note.length < 5) redirect(flash(`/admin/orders/${id}`, "err", "اكتب ملاحظة توضح كيف تحققت من الدفع (مرجع التحويل مثلًا)"));
  try {
    const r = await markOrderPaid(id, { type: "manual", adminId: admin.id, note });
    if (r.alreadyPaid) redirect(flash(`/admin/orders/${id}`, "ok", "الطلب مدفوع مسبقًا"));
    const emailOk = "emailResult" in r && r.emailResult.ok;
    redirect(flash(`/admin/orders/${id}`, emailOk ? "ok" : "err", emailOk ? "تم تأكيد الدفع يدويًا وإرسال رابط التحميل" : "تم تأكيد الدفع وإنشاء الرابط، لكن البريد لم يُرسل — انسخ الرابط وأرسله يدويًا"));
  } catch (e) {
    if (isRedirect(e)) throw e;
    redirect(flash(`/admin/orders/${id}`, "err", e instanceof Error ? e.message : "تعذّر التأكيد"));
  }
}

export async function markStatusAction(fd: FormData) {
  await requireAdmin();
  const id = str(fd, "orderId");
  const status = str(fd, "status");
  if (!["failed", "cancelled", "refunded"].includes(status)) redirect(flash(`/admin/orders/${id}`, "err", "حالة غير صالحة"));
  try {
    await markOrderStatus(id, status as "failed" | "cancelled" | "refunded", `تغيير يدوي للحالة إلى ${status}`);
  } catch (e) {
    if (isRedirect(e)) throw e;
    redirect(flash(`/admin/orders/${id}`, "err", e instanceof Error ? e.message : "تعذّر التحديث"));
  }
  redirect(flash(`/admin/orders/${id}`, "ok", "تم تحديث الحالة"));
}

/* ================= الإعدادات والمحتوى ================= */
export async function saveSiteSettingsAction(fd: FormData) {
  await requireAdmin();
  const current = await getSetting("site");
  const parsed = siteSchema.safeParse({
    ...current,
    name: str(fd, "name"),
    tagline: str(fd, "tagline"),
    supportEmail: str(fd, "supportEmail"),
    disclaimer: str(fd, "disclaimer"),
    seoDescription: str(fd, "seoDescription"),
    downloadTtlHours: num(fd, "downloadTtlHours", 168),
    downloadMaxUses: num(fd, "downloadMaxUses", 20),
    socialLinks: json(fd, "socialLinks", z.array(z.object({ label: z.string(), url: z.string() })), []).filter((l) => l.label && l.url),
  });
  if (!parsed.success) redirect(flash("/admin/settings", "err", firstIssue(parsed.error)));
  await setSetting("site", parsed.data);
  revalidatePath("/", "layout");
  redirect(flash("/admin/settings", "ok", "تم حفظ الإعدادات"));
}

export async function savePoliciesAction(fd: FormData) {
  await requireAdmin();
  const current = await getSetting("policies");
  const next = { ...current };
  for (const k of ["privacy", "terms", "refund"] as const) {
    next[k] = { title: str(fd, `${k}.title`) || current[k].title, body: String(fd.get(`${k}.body`) ?? "").trim(), updatedLabel: str(fd, `${k}.updatedLabel`) };
  }
  const parsed = policiesSchema.safeParse(next);
  if (!parsed.success) redirect(flash("/admin/settings#policies", "err", firstIssue(parsed.error)));
  await setSetting("policies", parsed.data);
  revalidatePath("/", "layout");
  redirect(flash("/admin/settings#policies", "ok", "تم حفظ السياسات"));
}

const itemList = z.array(z.object({ title: z.string(), description: z.string().default(""), icon: z.string().default("check") }));

export async function saveHomeSectionAction(fd: FormData) {
  await requireAdmin();
  const section = str(fd, "section");
  const home = structuredClone(await getSetting("home"));
  const lines = (k: string) => String(fd.get(k) ?? "").split("\n").map((s) => s.trim()).filter(Boolean);
  switch (section) {
    case "hero":
      home.hero = {
        eyebrow: str(fd, "eyebrow"),
        title: str(fd, "title"),
        subtitle: str(fd, "subtitle"),
        primaryCta: str(fd, "primaryCta"),
        secondaryCta: str(fd, "secondaryCta"),
        highlights: json(fd, "highlights", z.array(z.object({ value: z.string(), label: z.string() })), []).filter((x) => x.value && x.label),
      };
      break;
    case "demo":
      home.demo = { title: str(fd, "title"), subtitle: str(fd, "subtitle"), placeholder: str(fd, "placeholder") };
      break;
    case "problem":
      home.problem = {
        title: str(fd, "title"),
        subtitle: str(fd, "subtitle"),
        items: json(fd, "items", itemList, []).filter((x) => x.title) as typeof home.problem.items,
        solutionTitle: str(fd, "solutionTitle"),
        solutionText: str(fd, "solutionText"),
        solutionPoints: lines("solutionPoints"),
      };
      break;
    case "steps":
    case "audience":
      home[section] = { title: str(fd, "title"), subtitle: str(fd, "subtitle"), items: json(fd, "items", itemList, []).filter((x) => x.title) as typeof home.steps.items };
      break;
    case "included":
    case "requirements":
      home[section] = { title: str(fd, "title"), subtitle: str(fd, "subtitle") };
      break;
    case "pricing":
      home.pricing = { title: str(fd, "title"), subtitle: str(fd, "subtitle"), digitalNote: str(fd, "digitalNote"), deliveryNote: str(fd, "deliveryNote"), buttonLabel: str(fd, "buttonLabel") };
      break;
    case "faq":
      home.faq = { title: str(fd, "title"), subtitle: str(fd, "subtitle"), items: json(fd, "items", z.array(z.object({ q: z.string(), a: z.string() })), []).filter((x) => x.q && x.a) };
      break;
    case "finalCta":
      home.finalCta = { title: str(fd, "title"), subtitle: str(fd, "subtitle") };
      break;
    default:
      redirect(flash("/admin/content", "err", "قسم غير معروف"));
  }
  const parsed = homeSchema.safeParse(home);
  if (!parsed.success) redirect(flash(`/admin/content#${section}`, "err", firstIssue(parsed.error)));
  await setSetting("home", parsed.data);
  revalidatePath("/", "layout");
  redirect(flash(`/admin/content#${section}`, "ok", "تم حفظ القسم"));
}

/* ================= التكاملات ================= */
export async function sendTestEmailAction(fd: FormData) {
  const admin = await requireAdmin();
  const to = str(fd, "to") || admin.email;
  if (!isValidEmail(to)) redirect(flash("/admin/integrations", "err", "بريد غير صالح"));
  const site = await getSetting("site");
  const r = await sendEmail(
    { to, subject: `رسالة اختبار من ${site.name}`, text: "إذا وصلتك هذه الرسالة فخدمة البريد تعمل بشكل صحيح.", html: "<p dir=\"rtl\">إذا وصلتك هذه الرسالة فخدمة البريد تعمل بشكل صحيح.</p>" },
    { template: "test" },
  );
  redirect(flash("/admin/integrations", r.ok ? "ok" : "err", r.ok ? `أُرسلت رسالة الاختبار إلى ${to}` : `فشل الإرسال: ${r.error === "EMAIL_NOT_CONFIGURED" ? "خدمة البريد غير مفعّلة" : r.error}`));
}

/* ================= مساعدات ================= */
function firstIssue(err: z.ZodError) {
  const i = err.issues[0];
  return i ? `${i.path.join(".")}: ${i.message}` : "بيانات غير صالحة";
}
function isRedirect(e: unknown) {
  return typeof e === "object" && e !== null && "digest" in e && String((e as { digest: unknown }).digest).startsWith("NEXT_REDIRECT");
}
