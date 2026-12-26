"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";

/** يعيد تحميل الصفحة عندما تتغير حالة الطلب (بعد العودة من بوابة الدفع) */
export function StatusPoller({ orderId, token, current }: { orderId: string; token: string; current: string }) {
  const router = useRouter();
  const tries = useRef(0);
  useEffect(() => {
    const id = setInterval(async () => {
      tries.current++;
      if (tries.current > 60) return clearInterval(id);
      try {
        const r = await fetch(`/api/orders/${orderId}/status?t=${encodeURIComponent(token)}`, { cache: "no-store" });
        if (!r.ok) return;
        const j = (await r.json()) as { status: string };
        if (j.status !== current) {
          clearInterval(id);
          router.refresh();
        }
      } catch {
        /* تجاهل */
      }
    }, 3000);
    return () => clearInterval(id);
  }, [orderId, token, current, router]);
  return null;
}
