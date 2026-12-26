import { ChevronDown } from "lucide-react";

/** أكورديون بلا JavaScript (details/summary) — يعمل حتى قبل تحميل السكربتات */
export function Accordion({ items }: { items: { q: string; a: string }[] }) {
  return (
    <div className="divide-y divide-paper-line rounded-3xl border border-paper-line bg-white">
      {items.map((it, i) => (
        <details key={i} className="group px-6 py-1 open:bg-paper/60">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-5 text-start text-lg font-bold [&::-webkit-details-marker]:hidden">
            <span>{it.q}</span>
            <ChevronDown className="h-5 w-5 shrink-0 text-ink-muted transition-transform duration-300 group-open:rotate-180" />
          </summary>
          <p className="pb-6 pe-10 leading-relaxed text-ink-muted">{it.a}</p>
        </details>
      ))}
    </div>
  );
}
