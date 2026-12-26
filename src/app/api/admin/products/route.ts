import { db } from "@/db";
import { products } from "@/db/schema";
import { requireAdminApi } from "@/lib/auth";
import { isUniqueViolation, jsonError } from "@/lib/utils";
import { validateProductInput } from "@/lib/validation";

export async function POST(req: Request) {
  const admin = await requireAdminApi();
  if (admin instanceof Response) return admin;

  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return jsonError("بيانات غير صالحة");
  const parsed = validateProductInput(body);
  if (!parsed.ok) return jsonError(parsed.error);

  try {
    const [row] = await db
      .insert(products)
      .values({ ...parsed.data, currency: "usd" })
      .returning({ id: products.id });
    return Response.json({ ok: true, id: row.id });
  } catch (error) {
    if (isUniqueViolation(error)) return jsonError("الرابط المختصر (slug) مستخدم بالفعل", 409);
    throw error;
  }
}
