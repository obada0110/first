/** مساعد استدعاء الـ API من المكونات العميلة مع رسائل خطأ واضحة */

export interface ApiResult<T = Record<string, unknown>> {
  ok: boolean;
  status: number;
  data: T & { error?: string };
  error: string;
}

async function parse<T>(response: Response): Promise<ApiResult<T>> {
  const data = (await response.json().catch(() => ({}))) as T & { error?: string; ok?: boolean };
  const ok = response.ok && data.ok !== false;
  return {
    ok,
    status: response.status,
    data: data as T & { error?: string },
    error: ok ? "" : data.error || `تعذّر تنفيذ العملية (${response.status})`,
  };
}

export async function apiJson<T = Record<string, unknown>>(
  url: string,
  method: "POST" | "PATCH" | "PUT" | "DELETE",
  body?: unknown,
): Promise<ApiResult<T>> {
  try {
    const response = await fetch(url, {
      method,
      headers: body !== undefined ? { "Content-Type": "application/json" } : undefined,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      cache: "no-store",
    });
    return parse<T>(response);
  } catch {
    return {
      ok: false,
      status: 0,
      data: {} as T & { error?: string },
      error: "تعذّر الاتصال بالخادم. تحقّق من الشبكة.",
    };
  }
}

/** رفع ملف مباشرة إلى Cloudflare R2 باستخدام رابط موقّع مؤقت */
export async function uploadToPresignedUrl(
  uploadUrl: string,
  file: File,
  contentType: string,
): Promise<{ ok: boolean; error: string }> {
  try {
    const response = await fetch(uploadUrl, {
      method: "PUT",
      headers: { "Content-Type": contentType },
      body: file,
    });
    if (!response.ok) {
      return {
        ok: false,
        error: `رفض التخزين السحابي (Cloudflare R2) رفع الملف (${response.status}). تحقّق من إعدادات الحاوية.`,
      };
    }
    return { ok: true, error: "" };
  } catch {
    return {
      ok: false,
      error: "تعذّر رفع الملف مباشرة إلى Cloudflare R2. تحقّق من اتصال الإنترنت وإعدادات CORS للحاوية.",
    };
  }
}
