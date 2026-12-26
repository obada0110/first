/**
 * اسم الموقع بتنسيق بارز. النص داخل «» يُعرض كاسم القناة بتدرج لوني،
 * والباقي بلون فاتح. إن لم تكن هناك «» يُعرض الاسم كله بالتدرج.
 */
export function BrandName({ name, className = "" }: { name: string; className?: string }) {
  const match = /^(.*?)«([^»]+)»(.*)$/.exec(name);
  const channelStyle =
    "font-brand bg-gradient-to-l from-gold via-[#ffb3d9] to-[#b9a8ff] bg-clip-text font-bold text-transparent";

  if (!match) {
    return <span className={`${channelStyle} ${className}`}>{name}</span>;
  }

  const [, before, channel, after] = match;
  return (
    <span className={`inline-flex flex-wrap items-baseline gap-x-1.5 ${className}`}>
      {before.trim() && <span className="font-semibold text-white/90">{before.trim()}</span>}
      <span className="flex items-baseline gap-0.5">
        <span className="text-gold">«</span>
        <span className={channelStyle}>{channel}</span>
        <span className="text-gold">»</span>
      </span>
      {after.trim() && <span className="font-semibold text-white/90">{after.trim()}</span>}
    </span>
  );
}
