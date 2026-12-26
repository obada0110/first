/**
 * مشغل فيديو العرض. يدعم: YouTube، Vimeo، ملفات mp4/webm/mov (مرفوعة أو مباشرة).
 * إذا لم يكن هناك رابط فعلي يُعرض تنبيه صريح بدلاً من أي فيديو وهمي.
 */
export function VideoPlayer({
  url,
  title,
  className = "",
  aspect = "video",
}: {
  url: string;
  title: string;
  className?: string;
  /** video: أفقي 16:9 - portrait: عمودي 9:16 يناسب فيديوهات الجوال */
  aspect?: "video" | "portrait";
}) {
  const shape = aspect === "portrait" ? "mx-auto aspect-[9/16] w-full max-w-sm" : "aspect-video w-full";
  const frameClass = `relative ${shape} overflow-hidden rounded-[28px] bg-stage ${className}`;

  if (!url) {
    return (
      <div className={`${frameClass} grid place-items-center stage-dark`}>
        <div className="max-w-sm px-6 text-center text-white">
          <div className="mx-auto grid size-14 place-items-center rounded-full bg-white/10 text-2xl">▶</div>
          <p className="mt-4 text-base font-medium">فيديو العرض التجريبي سيُضاف قريباً</p>
          <p className="mt-2 text-sm text-white/60">يُضاف الفيديو الحقيقي من لوحة التحكم عند جاهزيته.</p>
        </div>
      </div>
    );
  }

  const youtube = /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([\w-]{6,})/.exec(url);
  if (youtube) {
    return (
      <div className={frameClass}>
        <iframe
          className="absolute inset-0 size-full"
          src={`https://www.youtube-nocookie.com/embed/${youtube[1]}`}
          title={title}
          allow="accelerometer; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
          loading="lazy"
        />
      </div>
    );
  }

  const vimeo = /vimeo\.com\/(?:video\/)?(\d+)/.exec(url);
  if (vimeo) {
    return (
      <div className={frameClass}>
        <iframe
          className="absolute inset-0 size-full"
          src={`https://player.vimeo.com/video/${vimeo[1]}`}
          title={title}
          allow="autoplay; fullscreen; picture-in-picture"
          allowFullScreen
          loading="lazy"
        />
      </div>
    );
  }

  if (/\.(mp4|webm|mov)(\?.*)?$/i.test(url) || url.startsWith("/uploads/")) {
    return (
      <div className={frameClass}>
        {/* eslint-disable-next-line jsx-a11y/media-has-caption */}
        <video className="absolute inset-0 size-full bg-black object-contain" controls playsInline preload="metadata" src={url} aria-label={title} />
      </div>
    );
  }

  return (
    <div className={`${frameClass} grid place-items-center stage-dark`}>
      <a href={url} target="_blank" rel="noopener noreferrer" className="text-white underline underline-offset-4">
        فتح فيديو العرض
      </a>
    </div>
  );
}
