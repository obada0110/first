import { toEmbedUrl } from "@/lib/utils";
import { PlayCircle } from "lucide-react";

export function VideoPlayer({ url, title, placeholder }: { url: string | null; title: string; placeholder?: string }) {
  if (!url) {
    return (
      <div className="relative flex aspect-video w-full items-center justify-center overflow-hidden rounded-3xl border border-dashed border-paper-line bg-paper-soft text-center">
        <div className="bg-grid absolute inset-0" />
        <div className="relative px-6">
          <PlayCircle className="mx-auto mb-3 h-12 w-12 text-ink-muted/50" />
          <p className="text-base font-semibold text-ink-muted">{placeholder || "سيُضاف الفيديو التجريبي قريبًا."}</p>
        </div>
      </div>
    );
  }
  const embed = toEmbedUrl(url);
  if (embed) {
    return (
      <div className="aspect-video w-full overflow-hidden rounded-3xl border border-paper-line bg-ink shadow-card">
        <iframe
          src={embed}
          title={title}
          className="h-full w-full"
          loading="lazy"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          allowFullScreen
          referrerPolicy="strict-origin-when-cross-origin"
        />
      </div>
    );
  }
  return (
    <div className="aspect-video w-full overflow-hidden rounded-3xl border border-paper-line bg-ink shadow-card">
      <video src={url} controls playsInline preload="metadata" className="h-full w-full" title={title} />
    </div>
  );
}
