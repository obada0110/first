import { streamFileResponse } from "@/lib/http-stream";
import { mimeFromName } from "@/lib/storage";

/** الوسائط العامة فقط (صور/فيديو العرض). ملفات المنتجات في مخزن خاص آخر ولا تمر من هنا. */
export async function GET(req: Request, { params }: { params: Promise<{ path: string[] }> }) {
  const { path } = await params;
  const key = path.join("/");
  if (!/^[a-z0-9][a-z0-9/_\-.]{0,200}$/i.test(key) || key.includes("..")) return new Response("bad key", { status: 400 });
  return streamFileResponse({
    bucket: "public",
    key,
    mime: mimeFromName(key),
    rangeHeader: req.headers.get("range"),
    cacheControl: "public, max-age=3600, stale-while-revalidate=86400",
  });
}
