"use client";

import { useSyncExternalStore } from "react";
import { Moon, Sun } from "lucide-react";

type Theme = "light" | "dark";

function readTheme(): Theme {
  return document.documentElement.dataset.theme === "dark" ? "dark" : "light";
}

function subscribe(onChange: () => void) {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  return () => observer.disconnect();
}

/** مفتاح تبديل المظهر الداكن والفاتح. يحفظ الاختيار في المتصفح ويطبّقه فوراً. */
export function ThemeToggle() {
  const theme = useSyncExternalStore(subscribe, readTheme, () => "light" as Theme);
  const isDark = theme === "dark";

  function toggle() {
    const next: Theme = isDark ? "light" : "dark";
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem("theme", next);
    } catch {
      // التخزين غير متاح (وضع خاص مثلاً): يبقى التبديل فعّالاً لهذه الجلسة فقط
    }
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={isDark ? "التبديل إلى المظهر الفاتح" : "التبديل إلى المظهر الداكن"}
      title={isDark ? "المظهر الفاتح" : "المظهر الداكن"}
      className="focus-ring icon-pop grid size-10 place-items-center rounded-full border border-white/15 bg-white/5 text-white transition hover:bg-white/10"
    >
      {isDark ? <Sun size={18} className="text-gold" /> : <Moon size={18} className="text-gold" />}
    </button>
  );
}
