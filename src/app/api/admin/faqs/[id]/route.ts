import { eq } from "drizzle-orm";
import { db } from "@/db";
import { faqs } from "@/db/schema";
import { requireAdminApi } from "@/lib/auth";
import { normalizeFaqInput } from "@/lib/faq-input";
import { isUuid, jsonError } from "@/lib/utils";

type Ctx = { params: Promise<{ id: string }> };

export async function PATCH(req: Request, { params }: Ctx) {
  const admin = await requireAdminApi();
  if (admin instanceof Response) return admin;
  const { id } = await params;
  if (!isUuid(id)) return jsonError("معرّف غير صالح", 400);

  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return jsonError("بيانات غير صالحة");
  const input = normalizeFaqInput(body);
  if (!input.question) return jsonError("نص السؤال مطلوب");

  const updated = await db.update(faqs).set(input).where(eq(faqs.id, id)).returning({ id: faqs.id });
  if (updated.length === 0) return jsonError("السؤال غير موجود", 404);
  return Response.json({ ok: true });
}

export async function DELETE(_req: Request, { params }: Ctx) {
  const admin = await requireAdminApi();
  if (admin instanceof Response) return admin;
  const { id } = await params;
  if (!isUuid(id)) return jsonError("معرّف غير صالح", 400);
  await db.delete(faqs).where(eq(faqs.id, id));
  return Response.json({ ok: true });
}
