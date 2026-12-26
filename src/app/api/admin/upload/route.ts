import { NextResponse } from "next/server";
import { getCurrentAdmin } from "@/lib/auth/session";
import { addProductFile, getProductById, setProductMedia } from "@/lib/products";
import { IMAGE_MIME, VIDEO_MIME, UploadTooLargeError, makeStorageKey, mimeFromName, storage } from "@/lib/storage";
import { env } from "@/lib/env";
import { revalidatePath } from "next/cache";

export const runtime = "nodejs";
export const maxDuration = 300;

/**
 * رفع بالبث: الجسم الخام هو الملف نفسه (لا multipart) حتى لا يُحمَّل في الذاكرة.
 * ?productId=&kind=file|cover|video&name=&type=
 */
export async function POST(req: Request) {
  const admin = await getCurrentAdmin();
  if (!admin) return NextResponse.json({ error: "غير مصرح" }, { status: 401 });

  const u = new URL(req.url);
  const productId = u.searchParams.get("productId") || "";
  const kind = u.searchParams.get("kind") || "file";
  const name = (u.searchParams.get("name") || "file").replace(/[\\/:*?"<>|]/g, "_").slice(0, 150);
  const declared = u.searchParams.get("type") || "";
  const mime = declared || mimeFromName(name);
  const product = await getProductById(productId);
  if (!product) return NextResponse.json({ error: "المنتج غير موجود" }, { status: 404 });
  if (!req.body) return NextResponse.json({ error: "لا يوجد ملف" }, { status: 400 });

  try {
    if (kind === "file") {
      const key = makeStorageKey(`products/${product.id}`, name);
      const { size } = await storage().put("private", key, req.body, { maxBytes: env.maxUploadBytes });
      if (size === 0) {
        await storage().delete("private", key);
        return NextResponse.json({ error: "الملف فارغ" }, { status: 400 });
      }
      const id = await addProductFile(product.id, { fileName: name, storageKey: key, sizeBytes: size, mimeType: mime });
      revalidatePath(`/admin/products/${product.id}`);
      return NextResponse.json({ ok: true, id, size });
    }
    if (kind === "cover") {
      if (!IMAGE_MIME.has(mime)) return NextResponse.json({ error: "الملف ليس صورة مدعومة (JPG/PNG/WebP/GIF/SVG)" }, { status: 400 });
      const key = makeStorageKey(`covers/${product.id}`, name);
      await storage().put("public", key, req.body, { maxBytes: 10 * 1024 * 1024 });
      await setProductMedia(product.id, { coverImageKey: key });
      revalidatePath("/", "layout");
      return NextResponse.json({ ok: true, key });
    }
    if (kind === "video") {
      if (!VIDEO_MIME.has(mime)) return NextResponse.json({ error: "الملف ليس فيديو مدعومًا (MP4/WebM)" }, { status: 400 });
      const key = makeStorageKey(`videos/${product.id}`, name);
      await storage().put("public", key, req.body, { maxBytes: env.maxUploadBytes });
      await setProductMedia(product.id, { demoVideoKey: key });
      revalidatePath("/", "layout");
      return NextResponse.json({ ok: true, key });
    }
    return NextResponse.json({ error: "نوع غير معروف" }, { status: 400 });
  } catch (e) {
    if (e instanceof UploadTooLargeError) return NextResponse.json({ error: e.message }, { status: 413 });
    return NextResponse.json({ error: e instanceof Error ? e.message : "فشل الرفع" }, { status: 500 });
  }
}
