"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { ArrowUp } from "lucide-react";

/**
 * تحسينات بصرية عامة لكل الصفحات:
 * - شريط تقدم القراءة أعلى الصفحة
 * - زر العودة للأعلى يظهر بعد التمرير
 * - ظهور الأقسام تدريجياً عند الوصول إليها
 */
export function SiteEnhancements() {
  // لوحة الإدارة أداة عمل وليست واجهة بيع: لا تُضاف إليها هذه التحسينات
  const pathname = usePathname();
  if (pathname.startsWith("/admin")) return null;
  return <PublicEnhancements />;
}

function PublicEnhancements() {
  const [progress, setProgress] = useState(0);
  const [showTop, setShowTop] = useState(false);

  useEffect(() => {
    const root = document.documentElement;
    root.classList.add("js-ready");

    let frame = 0;
    const onScroll = () => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        const max = root.scrollHeight - window.innerHeight;
        setProgress(max > 0 ? Math.min(1, window.scrollY / max) : 0);
        setShowTop(window.scrollY > 600);
      });
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();

    const sections = Array.from(document.querySelectorAll<HTMLElement>("main > section")).slice(1);
    sections.forEach((section) => section.classList.add("reveal-scroll"));
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-visible");
            observer.unobserve(entry.target);
          }
        }
      },
      { threshold: 0.08, rootMargin: "0px 0px -6% 0px" },
    );
    sections.forEach((section) => observer.observe(section));

    return () => {
      window.removeEventListener("scroll", onScroll);
      observer.disconnect();
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);

  return (
    <>
      <div aria-hidden="true" className="fixed inset-x-0 top-0 z-[60] h-[3px] bg-transparent">
        <div
          className="progress-bar h-full origin-right transition-transform duration-150 ease-out"
          style={{ transform: `scaleX(${progress})` }}
        />
      </div>

      <button
        type="button"
        onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
        aria-label="العودة إلى أعلى الصفحة"
        className={`focus-ring icon-pop fixed bottom-24 start-5 z-40 grid size-11 place-items-center rounded-2xl border border-white/15 bg-stage/85 text-white shadow-xl backdrop-blur-md transition duration-300 md:bottom-6 ${
          showTop ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-4 opacity-0"
        }`}
      >
        <ArrowUp size={18} className="text-gold" />
      </button>
    </>
  );
}
