import { db } from "@/db";
import { faqs } from "@/db/schema";
import { requireAdminApi } from "@/lib/auth";
import { jsonError } from "@/lib/utils";
import { normalizeFaqInput } from "@/lib/faq-input";

export async function POST(req: Request) {
  const admin = await requireAdminApi();
  if (admin instanceof Response) return admin;

  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return jsonError("بيانات غير صالحة");
  const input = normalizeFaqInput(body);
  if (!input.question) return jsonError("نص السؤال مطلوب");

  const [row] = await db.insert(faqs).values(input).returning({ id: faqs.id });
  return Response.json({ ok: true, id: row.id });
}
