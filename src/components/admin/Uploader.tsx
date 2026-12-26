"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Upload } from "lucide-react";

/**
 * رفع ملف إلى /api/admin/upload بالبث مع شريط تقدّم (XMLHttpRequest لدعم onprogress).
 */
export function Uploader({ productId, kind, accept, label, hint }: { productId: string; kind: "file" | "cover" | "video"; accept?: string; label: string; hint?: string }) {
  const [progress, setProgress] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const router = useRouter();

  function upload(file: File) {
    setError(null);
    setProgress(0);
    const xhr = new XMLHttpRequest();
    const url = `/api/admin/upload?productId=${encodeURIComponent(productId)}&kind=${kind}&name=${encodeURIComponent(file.name)}&type=${encodeURIComponent(file.type || "")}`;
    xhr.open("POST", url);
    xhr.upload.onprogress = (e) => e.lengthComputable && setProgress(Math.round((e.loaded / e.total) * 100));
    xhr.onload = () => {
      setProgress(null);
      if (xhr.status >= 200 && xhr.status < 300) {
        if (inputRef.current) inputRef.current.value = "";
        router.refresh();
      } else {
        try {
          setError(JSON.parse(xhr.responseText).error || "فشل الرفع");
        } catch {
          setError(`فشل الرفع (${xhr.status})`);
        }
      }
    };
    xhr.onerror = () => {
      setProgress(null);
      setError("انقطع الاتصال أثناء الرفع");
    };
    xhr.send(file);
  }

  return (
    <div>
      <label className={`btn-secondary btn-sm cursor-pointer ${progress !== null ? "pointer-events-none opacity-60" : ""}`}>
        {progress !== null ? <Loader2 className="h-4 w-4 animate-spin" /> : <Upload className="h-4 w-4" />}
        {progress !== null ? `جارٍ الرفع ${progress}%` : label}
        <input ref={inputRef} type="file" accept={accept} className="hidden" onChange={(e) => e.target.files?.[0] && upload(e.target.files[0])} />
      </label>
      {progress !== null && (
        <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-paper-soft">
          <div className="h-full rounded-full bg-brand-600 transition-all" style={{ width: `${progress}%` }} />
        </div>
      )}
      {hint && !error && <p className="help">{hint}</p>}
      {error && <p className="mt-1.5 text-xs font-semibold text-red-600">{error}</p>}
    </div>
  );
}
