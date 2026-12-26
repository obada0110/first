import { isUuid } from "@/lib/utils";

export interface ProductInput {
  title: string;
  slug: string;
  tagline: string;
  description: string;
  priceCents: number;
  status: "published" | "hidden";
  sortOrder: number;
  coverImageUrl: string;
  demoVideoUrl: string;
}

export type ValidationResult<T> = { ok: true; data: T } | { ok: false; error: string };

function str(value: unknown, max = 5000): string {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

/** روابط الوسائط: فارغ، أو مسار داخلي للرفع، أو رابط https */
export function isSafeMediaUrl(value: string): boolean {
  if (!value) return true;
  if (value.startsWith("/uploads/")) return true;
  try {
    const url = new URL(value);
    return url.protocol === "https:";
  } catch {
    return false;
  }
}

export function parsePriceToCents(value: unknown): number | null {
  const raw = typeof value === "number" ? String(value) : typeof value === "string" ? value.trim() : "";
  if (!/^\d{1,6}(\.\d{1,2})?$/.test(raw)) return null;
  const cents = Math.round(Number(raw) * 100);
  return cents > 0 ? cents : null;
}

export function validateProductInput(body: Record<string, unknown>): ValidationResult<ProductInput> {
  const title = str(body.title, 200);
  if (!title) return { ok: false, error: "اسم المنتج مطلوب" };

  const priceCents = parsePriceToCents(body.priceUsd);
  if (priceCents === null) return { ok: false, error: "السعر بالدولار يجب أن يكون رقماً موجباً (حتى منزلتين عشريتين)" };

  const coverImageUrl = str(body.coverImageUrl, 1000);
  const demoVideoUrl = str(body.demoVideoUrl, 1000);
  if (!isSafeMediaUrl(coverImageUrl)) return { ok: false, error: "رابط صورة الغلاف غير صالح" };
  if (!isSafeMediaUrl(demoVideoUrl)) return { ok: false, error: "رابط فيديو العرض غير صالح (يجب أن يبدأ بـ https://)" };

  const slug = str(body.slug, 80)
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/^-+|-+$/g, "");
  if (!slug) return { ok: false, error: "الرابط المختصر (slug) مطلوب بالحروف الإنجليزية والأرقام والشرطات" };

  const status = body.status === "published" ? "published" : "hidden";
  const sortOrder = Number.isFinite(Number(body.sortOrder)) ? Math.trunc(Number(body.sortOrder)) : 0;

  return {
    ok: true,
    data: {
      title,
      slug,
      tagline: str(body.tagline, 300),
      description: str(body.description, 10000),
      priceCents,
      status,
      sortOrder,
      coverImageUrl,
      demoVideoUrl,
    },
  };
}

const ITEM_KINDS = ["prompt", "template", "workfile", "guide", "example"] as const;
export type ItemKind = (typeof ITEM_KINDS)[number];

export function normalizeItemInput(body: Record<string, unknown>) {
  const kind: ItemKind = (ITEM_KINDS as readonly string[]).includes(String(body.kind))
    ? (body.kind as ItemKind)
    : "prompt";
  const title = typeof body.title === "string" ? body.title.trim().slice(0, 200) : "";
  const description = typeof body.description === "string" ? body.description.trim().slice(0, 2000) : "";
  const sortOrder = Number.isFinite(Number(body.sortOrder)) ? Math.trunc(Number(body.sortOrder)) : 0;
  return { kind, title, description, sortOrder };
}

export function validateUuidParam(value: string): boolean {
  return isUuid(value);
}
