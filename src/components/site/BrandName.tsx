/**
 * اسم الموقع بتنسيق بارز. الجزء بعد كلمة «قناة» يُعرض باسم القناة بتدرج لوني،
 * والباقي بلون فاتح. تُزال أي علامات «» إن وُجدت في الإعداد المحفوظ.
 */
export function BrandName({ name, className = "" }: { name: string; className?: string }) {
  const clean = name.replace(/[«»]/g, "").replace(/\s+/g, " ").trim();
  const channelStyle =
    "font-brand bg-gradient-to-l from-gold via-[#ffb3d9] to-[#b9a8ff] bg-clip-text font-bold text-transparent";

  const match = /^(.*?قناة)\s+(.+)$/.exec(clean);
  if (!match) {
    return <span className={`${channelStyle} ${className}`}>{clean}</span>;
  }

  const [, before, channel] = match;
  return (
    <span className={`inline-flex flex-wrap items-baseline gap-x-1.5 ${className}`}>
      <span className="font-semibold text-white/90">{before}</span>
      <span className={channelStyle}>{channel}</span>
    </span>
  );
}
