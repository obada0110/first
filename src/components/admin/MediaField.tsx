"use client";

import { useState } from "react";
import { apiJson, uploadToPresignedUrl } from "@/lib/client-api";
import { btnGhost, inputClass, Notice } from "./ui";

/** حقل رابط مع إمكانية رفع صورة أو فيديو مباشرة إلى Cloudflare R2 */
export function MediaField({
  id,
  value,
  onChange,
  kind,
  placeholder,
}: {
  id: string;
  value: string;
  onChange: (value: string) => void;
  kind: "image" | "video";
  placeholder?: string;
}) {
  const [statusText, setStatusText] = useState<string | null>(null);
  const [message, setMessage] = useState<{ tone: "ok" | "error"; text: string } | null>(null);
  const uploading = statusText !== null;

  async function upload(file: File) {
    setMessage(null);
    setStatusText("جارٍ التجهيز...");
    const contentType = file.type || (kind === "video" ? "video/mp4" : "image/jpeg");

    const presign = await apiJson<{ uploadUrl?: string; url?: string; contentType?: string }>(
      "/api/admin/media/presign",
      "POST",
      {
        kind,
        fileName: file.name,
        contentType,
        sizeBytes: file.size,
      },
    );
    if (!presign.ok || !presign.data.uploadUrl || !presign.data.url) {
      setStatusText(null);
      setMessage({ tone: "error", text: presign.error || "تعذّر تجهيز رابط الرفع" });
      return;
    }

    setStatusText("جارٍ الرفع...");
    const put = await uploadToPresignedUrl(
      presign.data.uploadUrl,
      file,
      presign.data.contentType || contentType,
    );
    setStatusText(null);
    if (!put.ok) {
      setMessage({ tone: "error", text: put.error });
      return;
    }

    onChange(presign.data.url);
    setMessage({ tone: "ok", text: "تم رفع الملف إلى Cloudflare R2 واستخدامه." });
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-2 sm:flex-row">
        <input
          id={id}
          dir="ltr"
          className={inputClass}
          value={value}
          placeholder={placeholder}
          onChange={(e) => onChange(e.target.value)}
        />
        <label
          className={`${btnGhost} cursor-pointer whitespace-nowrap ${uploading ? "pointer-events-none opacity-60" : ""}`}
        >
          {statusText ?? "رفع ملف"}
          <input
            type="file"
            className="sr-only"
            accept={kind === "image" ? "image/jpeg,image/png,image/webp,image/gif" : "video/mp4,video/webm,video/quicktime"}
            disabled={uploading}
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) void upload(file);
              e.target.value = "";
            }}
          />
        </label>
        {value && (
          <button type="button" className={btnGhost} onClick={() => onChange("")}>
            إزالة
          </button>
        )}
      </div>
      {message && <Notice tone={message.tone === "ok" ? "ok" : "error"}>{message.text}</Notice>}
    </div>
  );
}
