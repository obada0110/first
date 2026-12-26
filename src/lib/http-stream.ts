import "server-only";
import { Readable } from "node:stream";
import { storage, type Bucket } from "./storage";

/** بثّ ملف من التخزين مع دعم Range (ضروري لتشغيل الفيديو والتحميلات المستأنَفة) */
export async function streamFileResponse(args: {
  bucket: Bucket;
  key: string;
  mime: string;
  rangeHeader: string | null;
  downloadName?: string;
  cacheControl?: string;
}) {
  const st = await storage().stat(args.bucket, args.key);
  if (!st) return new Response("not found", { status: 404 });
  const size = st.size;
  const headers = new Headers({
    "Content-Type": args.mime,
    "Accept-Ranges": "bytes",
    "X-Content-Type-Options": "nosniff",
    "Cache-Control": args.cacheControl ?? "private, no-store",
  });
  if (args.downloadName) {
    const ascii = args.downloadName.replace(/[^\x20-\x7e]/g, "_").replace(/"/g, "");
    headers.set("Content-Disposition", `attachment; filename="${ascii}"; filename*=UTF-8''${encodeURIComponent(args.downloadName)}`);
  }

  let start = 0,
    end = size - 1,
    status = 200;
  const m = args.rangeHeader?.match(/^bytes=(\d*)-(\d*)$/);
  if (m && size > 0) {
    if (m[1]) start = Number(m[1]);
    if (m[2]) end = Number(m[2]);
    if (!m[1] && m[2]) {
      start = Math.max(0, size - Number(m[2]));
      end = size - 1;
    }
    if (start > end || start >= size) return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${size}` } });
    end = Math.min(end, size - 1);
    status = 206;
    headers.set("Content-Range", `bytes ${start}-${end}/${size}`);
  }
  headers.set("Content-Length", String(end - start + 1));
  const nodeStream = storage().stream(args.bucket, args.key, { start, end });
  const web = Readable.toWeb(nodeStream) as unknown as ReadableStream<Uint8Array>;
  return new Response(web, { status, headers });
}
