"use client";

import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { Menu, X } from "lucide-react";

/**
 * قائمة الجوال: تفتح في وسط الشاشة فوق طبقة معتمة، وتُغلق بالنقر خارجها أو بزر Escape أو عند اختيار رابط.
 */
export function MobileMenu({
  items,
  ctaHref,
  ctaLabel,
}: {
  items: { href: string; label: string }[];
  ctaHref: string;
  ctaLabel: string;
}) {
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open]);

  return (
    <div>
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-expanded={open}
        aria-controls="mobile-menu"
        aria-label={open ? "إغلاق القائمة" : "فتح القائمة"}
        className="focus-ring icon-pop grid size-12 place-items-center rounded-full border-2 border-gold bg-stage-soft text-gold shadow-lg shadow-gold/20 ring-1 ring-inset ring-white/10 transition hover:bg-white/10 lg:hidden"
      >
        {open ? <X size={20} /> : <Menu size={20} />}
      </button>

      {open && typeof document !== "undefined" && createPortal(
        <>
          <button
            type="button"
            aria-label="إغلاق القائمة"
            onClick={() => setOpen(false)}
            className="fixed inset-0 z-[80] cursor-default bg-black/60 backdrop-blur-sm"
          />
          <div
            id="mobile-menu"
            role="dialog"
            aria-modal="true"
            aria-label="قائمة التنقل"
            className="fixed inset-x-4 top-24 z-[90] mx-auto max-w-sm rounded-[2rem] border-2 border-gold/50 bg-stage-soft p-4 shadow-2xl"
          >
            <ul className="divide-y divide-gold/15 overflow-hidden rounded-2xl border border-gold/25">
              {items.map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    onClick={() => setOpen(false)}
                    className="block px-5 py-4 text-center text-base font-semibold text-white/90 transition hover:bg-white/10 hover:text-gold"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
            <Link
              href={ctaHref}
              onClick={() => setOpen(false)}
              className="btn-primary gold-edge mt-4 block rounded-2xl px-5 py-4 text-center text-base font-semibold text-white"
            >
              {ctaLabel}
            </Link>
          </div>
        </>,
        document.body,
      )}
    </div>
  );
}
