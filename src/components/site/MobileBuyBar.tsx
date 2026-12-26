"use client";

import Link from "next/link";

import { useEffect, useState } from "react";

/**
 * شريط شراء ثابت أسفل الشاشة للجوال. يختفي عندما يكون قسم السعر والشراء ظاهراً.
 * الرابط يذهب إلى قسم الشراء الحقيقي في الصفحة.
 */
export function MobileBuyBar({ priceLabel, buttonLabel }: { priceLabel: string; buttonLabel: string }) {
  const [hidden, setHidden] = useState(false);

  useEffect(() => {
    const target = document.getElementById("buy");
    if (!target) return;
    const observer = new IntersectionObserver(([entry]) => setHidden(entry.isIntersecting), { threshold: 0.2 });
    observer.observe(target);
    return () => observer.disconnect();
  }, []);

  return (
    <div
      className={`fixed inset-x-3 bottom-3 z-40 flex items-center justify-between gap-3 rounded-2xl border border-white/10 bg-stage/90 p-3 pe-4 text-white shadow-2xl backdrop-blur-xl transition duration-300 sm:hidden ${
        hidden ? "pointer-events-none translate-y-6 opacity-0" : "translate-y-0 opacity-100"
      }`}
      aria-hidden={hidden}
    >
      <div className="min-w-0">
        <p className="text-[11px] text-white/60">السعر</p>
        <p className="text-lg font-bold text-gold" dir="ltr">
          {priceLabel}
        </p>
      </div>
      <Link href="/#buy"
        tabIndex={hidden ? -1 : 0}
        className="btn-primary focus-ring gold-edge rounded-xl px-5 py-3 text-sm font-semibold text-white"
      >
        {buttonLabel}
      </Link>
    </div>
  );
}
