import {
  createPresignedDownloadUrl,
  getStorageStatus,
  headObject,
  storageNotConfiguredMessage,
} from "@/lib/storage";

type Ctx = { params: Promise<{ kind: string; file: string }> };

const CONTENT_TYPES: Record<string, string> = {
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".webp": "image/webp",
  ".gif": "image/gif",
  ".mp4": "video/mp4",
  ".webm": "video/webm",
  ".mov": "video/quicktime",
};

const ALLOWED_KINDS = new Set(["images", "videos"]);

/**
 * خدمة الوسائط العامة (صور الغلاف وفيديوهات العرض) من بادئة media/ فقط في Cloudflare R2.
 * يُعاد التوجيه إلى رابط موقّع لمدة ساعة، بحيث يتولى R2 نقل البيانات ودعم HTTP Range للفيديو مباشرة.
 * لا يمكن لهذا المسار الوصول أبداً إلى بادئة products/ الخاصة.
 */
export async function GET(_req: Request, { params }: Ctx) {
  const { kind, file } = await params;
  if (!ALLOWED_KINDS.has(kind) || !/^[a-z0-9-]+\.[a-z0-9]{2,5}$/i.test(file)) {
    return new Response("Not found", { status: 404 });
  }

  if (!getStorageStatus().enabled) {
    return new Response(storageNotConfiguredMessage(), { status: 503 });
  }

  const key = `media/${kind}/${file}`;
  let exists;
  try {
    exists = await headObject(key);
  } catch (error) {
    console.error("[r2] headObject media error", error);
    return new Response("Storage error", { status: 502 });
  }
  if (!exists) return new Response("Not found", { status: 404 });

  const ext = file.slice(file.lastIndexOf(".")).toLowerCase();
  const signedUrl = await createPresignedDownloadUrl(key, {
    expiresSeconds: 3600,
    contentType: CONTENT_TYPES[ext] ?? "application/octet-stream",
  });

  return new Response(null, {
    status: 302,
    headers: {
      Location: signedUrl,
      "Cache-Control": "private, max-age=1800",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
