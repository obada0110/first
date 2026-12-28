"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";

export type ShowcaseItem = { src: string; title: string };

/**
 * عرض الفيديوهات داخل إطار هاتف. الفيديو النشط في المقدمة، والبقية تدور إلى الخلف.
 * النقر على أي فيديو خلفي يحضره للمقدمة. الفيديوهات الخلفية متوقفة دائماً.
 */
export function PhoneShowcase({ items }: { items: ShowcaseItem[] }) {
  const list = items.filter((item) => item.src);
  const count = list.length;
  const [active, setActive] = useState(0);
  const videoRefs = useRef<(HTMLVideoElement | null)[]>([]);

  useEffect(() => {
    videoRefs.current.forEach((video, index) => {
      if (video && index !== active) video.pause();
    });
  }, [active]);

  if (count === 0) {
    return (
      <div className="mx-auto grid aspect-[9/16] max-w-sm place-items-center rounded-[28px] border border-dashed border-line p-8 text-center text-muted">
        فيديوهات العرض ستُضاف من لوحة التحكم.
      </div>
    );
  }

  const go = (step: number) => setActive((current) => (current + step + count) % count);

  /** موقع كل فيديو نسبةً للفيديو النشط: 0 في المقدمة، ±1 على الجانبين، والباقي مخفي */
  function offsetOf(index: number) {
    let delta = (index - active) % count;
    if (delta < 0) delta += count;
    if (delta > count / 2) delta -= count;
    return delta;
  }

  function cardStyle(delta: number): React.CSSProperties {
    if (delta === 0) {
      return { transform: "translate(-50%, 0) translateZ(0) rotateY(0deg) scale(1)", zIndex: 30, opacity: 1 };
    }
    if (delta === 1) {
      return {
        transform: "translate(calc(-50% + 62%), 0) translateZ(-260px) rotateY(-32deg) rotateZ(5deg) scale(0.8)",
        zIndex: 20,
        opacity: 0.7,
      };
    }
    if (delta === -1) {
      return {
        transform: "translate(calc(-50% - 62%), 0) translateZ(-260px) rotateY(32deg) rotateZ(-5deg) scale(0.8)",
        zIndex: 20,
        opacity: 0.7,
      };
    }
    return { transform: "translate(-50%, 0) translateZ(-520px) scale(0.6)", zIndex: 1, opacity: 0 };
  }

  return (
    <div className="mx-auto w-full max-w-3xl">
      <div className="relative mx-auto h-[600px] w-full [perspective:1400px] md:h-[660px]">
        {list.map((item, index) => {
          const delta = offsetOf(index);
          const isActive = delta === 0;
          return (
            <div
              key={item.src}
              className="absolute left-1/2 top-0 w-[248px] transition-[transform,opacity] duration-[900ms] ease-[cubic-bezier(0.2,0.7,0.2,1)] sm:w-[280px] motion-reduce:transition-none"
              style={{ ...cardStyle(delta), transformStyle: "preserve-3d" }}
            >
              <div className="relative rounded-[2.6rem] border-[10px] border-stage bg-stage p-0 shadow-2xl ring-1 ring-white/10">
                {/* زر جانبي وهمي للزينة فقط */}
                <span aria-hidden="true" className="absolute -start-[13px] top-24 h-14 w-[3px] rounded-full bg-stage-soft" />
                <span aria-hidden="true" className="absolute -start-[13px] top-44 h-10 w-[3px] rounded-full bg-stage-soft" />
                <span aria-hidden="true" className="absolute -end-[13px] top-32 h-16 w-[3px] rounded-full bg-stage-soft" />
                <div className="relative aspect-[9/16] overflow-hidden rounded-[2rem] bg-black">
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute left-1/2 top-3 z-10 h-5 w-24 -translate-x-1/2 rounded-full bg-stage"
                  />
                  <video
                    ref={(el) => {
                      videoRefs.current[index] = el;
                    }}
                    src={item.src}
                    className="absolute inset-0 size-full object-cover"
                    controls={isActive}
                    playsInline
                    preload="metadata"
                    aria-label={item.title}
                  />
                  {!isActive && (
                    <button
                      type="button"
                      onClick={() => setActive(index)}
                      aria-label={`عرض ${item.title}`}
                      className="focus-ring absolute inset-0 z-20 cursor-pointer bg-stage/10 transition hover:bg-stage/0"
                    />
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      <div className="mt-6 flex flex-col items-center gap-4">
        <p className="text-center text-base font-bold" aria-live="polite">
          {list[active].title}
        </p>
        <div className="flex items-center gap-4">
          <button
            type="button"
            onClick={() => go(-1)}
            aria-label="الفيديو السابق"
            className="focus-ring icon-pop grid size-11 place-items-center rounded-full border border-line bg-surface text-ink"
          >
            <ChevronRight size={20} className="rtl:rotate-180" />
          </button>
          <div className="flex items-center gap-2" role="tablist" aria-label="اختيار الفيديو">
            {list.map((item, index) => (
              <button
                key={item.src}
                type="button"
                role="tab"
                aria-selected={index === active}
                aria-label={item.title}
                onClick={() => setActive(index)}
                className={`focus-ring h-2.5 rounded-full transition-all ${
                  index === active ? "w-8 bg-brand" : "w-2.5 bg-line"
                }`}
              />
            ))}
          </div>
          <button
            type="button"
            onClick={() => go(1)}
            aria-label="الفيديو التالي"
            className="focus-ring icon-pop grid size-11 place-items-center rounded-full border border-line bg-surface text-ink"
          >
            <ChevronLeft size={20} className="rtl:rotate-180" />
          </button>
        </div>
      </div>
    </div>
  );
}
