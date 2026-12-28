import { db } from "@/db";
import { siteSettings } from "@/db/schema";
import { requireAdminApi } from "@/lib/auth";
import { isAllowedSettingKey } from "@/lib/settings";
import { jsonError } from "@/lib/utils";

/** تحديث إعدادات الموقع والنصوص (المفاتيح المسموحة فقط) */
export async function PUT(req: Request) {
  const admin = await requireAdminApi();
  if (admin instanceof Response) return admin;

  const body = (await req.json().catch(() => null)) as { values?: Record<string, unknown> } | null;
  if (!body?.values || typeof body.values !== "object") return jsonError("بيانات غير صالحة");

  const entries = Object.entries(body.values).filter(([key]) => isAllowedSettingKey(key));
  for (const [, value] of entries) {
    if (typeof value !== "string" || value.length > 20000) {
      return jsonError("قيمة أحد الحقول غير صالحة أو طويلة جداً");
    }
  }

  await db.transaction(async (tx) => {
    for (const [key, value] of entries) {
      await tx
        .insert(siteSettings)
        .values({ key, value: value as string, updatedAt: new Date() })
        .onConflictDoUpdate({
          target: siteSettings.key,
          set: { value: value as string, updatedAt: new Date() },
        });
    }
  });

  return Response.json({ ok: true, saved: entries.length });
}
