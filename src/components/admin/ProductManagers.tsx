"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { apiJson, uploadToPresignedUrl } from "@/lib/client-api";
import { btnDanger, btnGhost, btnPrimary, Card, inputClass, Notice } from "./ui";

export interface FileRow {
  id: string;
  originalName: string;
  sizeBytes: number;
  mimeType: string;
  createdAt: string;
}

export interface ItemRow {
  id: string;
  kind: "prompt" | "template" | "workfile" | "guide" | "example";
  title: string;
  description: string;
  sortOrder: number;
}

const KIND_LABELS: Record<ItemRow["kind"], string> = {
  prompt: "برومبت جاهز",
  template: "قالب قابل للتعديل",
  workfile: "ملف عمل",
  guide: "دليل استخدام",
  example: "مثال تطبيقي",
};

function formatSize(bytes: number) {
  if (bytes > 1024 * 1024) return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
  if (bytes > 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${bytes} B`;
}

/** إدارة ملفات المنتج الخاصة في Cloudflare R2: رفع مباشر عبر رابط موقّع وحذف فقط */
export function FilesManager({ productId, files }: { productId: string; files: FileRow[] }) {
  const router = useRouter();
  const [statusText, setStatusText] = useState<string | null>(null);
  const [message, setMessage] = useState<{ tone: "ok" | "error"; text: string } | null>(null);
  const uploading = statusText !== null;

  async function upload(file: File) {
    setMessage(null);
    setStatusText("جارٍ التجهيز...");
    const contentType = file.type || "application/octet-stream";

    const presign = await apiJson<{ uploadUrl?: string; storageKey?: string; contentType?: string }>(
      `/api/admin/products/${productId}/files/presign`,
      "POST",
      {
        fileName: file.name,
        contentType,
        sizeBytes: file.size,
      },
    );
    if (!presign.ok || !presign.data.uploadUrl || !presign.data.storageKey) {
      setStatusText(null);
      setMessage({ tone: "error", text: presign.error || "تعذّر تجهيز رابط الرفع" });
      return;
    }

    setStatusText("جارٍ رفع الملف...");
    const put = await uploadToPresignedUrl(
      presign.data.uploadUrl,
      file,
      presign.data.contentType || contentType,
    );
    if (!put.ok) {
      setStatusText(null);
      setMessage({ tone: "error", text: put.error });
      return;
    }

    setStatusText("جارٍ التأكيد...");
    const confirm = await apiJson(`/api/admin/products/${productId}/files/confirm`, "POST", {
      storageKey: presign.data.storageKey,
      fileName: file.name,
      contentType: presign.data.contentType || contentType,
    });
    setStatusText(null);

    if (confirm.ok) {
      setMessage({ tone: "ok", text: `تم رفع الملف وحفظه في Cloudflare R2: ${file.name}` });
      router.refresh();
    } else {
      setMessage({ tone: "error", text: confirm.error });
    }
  }

  async function remove(fileId: string, name: string) {
    if (!window.confirm(`حذف الملف "${name}" نهائياً؟ سيفقد المشترون الوصول إليه.`)) return;
    const result = await apiJson(`/api/admin/products/${productId}/files/${fileId}`, "DELETE");
    if (result.ok) {
      router.refresh();
    } else {
      setMessage({ tone: "error", text: result.error });
    }
  }

  return (
    <Card title="ملفات المنتج الرقمية (Cloudflare R2)">
      <p className="mb-4 text-sm leading-7 text-muted">
        تُرفع الملفات مباشرة إلى حاوية Cloudflare R2 خاصة وغير عامة. لا تظهر روابطها لأي زائر، ولا يُسمح بتحميلها إلا للمشترين بعد تأكيد الدفع.
      </p>

      {files.length === 0 ? (
        <Notice tone="warn">لا توجد ملفات بعد. لن يتمكن أحد من الشراء حتى يُرفع ملف واحد على الأقل.</Notice>
      ) : (
        <ul className="divide-y divide-line rounded-xl border border-line">
          {files.map((file) => (
            <li key={file.id} className="flex items-center justify-between gap-3 p-4">
              <div className="min-w-0">
                <p className="truncate text-sm font-medium" dir="auto">{file.originalName}</p>
                <p className="text-xs text-muted">{formatSize(file.sizeBytes)} · {file.mimeType}</p>
              </div>
              <button type="button" className={btnDanger} onClick={() => remove(file.id, file.originalName)}>
                حذف
              </button>
            </li>
          ))}
        </ul>
      )}

      <div className="mt-5 flex flex-wrap items-center gap-3">
        <label className={`${btnPrimary} cursor-pointer ${uploading ? "pointer-events-none opacity-60" : ""}`}>
          {statusText ?? "رفع ملف جديد"}
          <input
            type="file"
            className="sr-only"
            disabled={uploading}
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) void upload(file);
              e.target.value = "";
            }}
          />
        </label>
        <span className="text-xs text-muted">الحد الأقصى 500 ميجابايت للملف الواحد</span>
      </div>
      {message && <div className="mt-4"><Notice tone={message.tone === "ok" ? "ok" : "error"}>{message.text}</Notice></div>}
    </Card>
  );
}

/** إدارة محتويات الحزمة (برومبتات، قوالب، أدلة...) */
export function ItemsManager({ productId, items }: { productId: string; items: ItemRow[] }) {
  const router = useRouter();
  const [draft, setDraft] = useState({ kind: "prompt", title: "", description: "" });
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ tone: "ok" | "error"; text: string } | null>(null);

  async function add() {
    setBusy(true);
    setMessage(null);
    const result = await apiJson(`/api/admin/products/${productId}/items`, "POST", {
      ...draft,
      sortOrder: items.length + 1,
    });
    setBusy(false);
    if (result.ok) {
      setDraft({ kind: "prompt", title: "", description: "" });
      router.refresh();
    } else {
      setMessage({ tone: "error", text: result.error });
    }
  }

  async function update(item: ItemRow, patch: Partial<ItemRow>) {
    const result = await apiJson(`/api/admin/product-items/${item.id}`, "PATCH", {
      kind: patch.kind ?? item.kind,
      title: patch.title ?? item.title,
      description: patch.description ?? item.description,
      sortOrder: patch.sortOrder ?? item.sortOrder,
    });
    if (result.ok) router.refresh();
    else setMessage({ tone: "error", text: result.error });
  }

  async function remove(item: ItemRow) {
    if (!window.confirm(`حذف العنصر "${item.title}"؟`)) return;
    const result = await apiJson(`/api/admin/product-items/${item.id}`, "DELETE");
    if (result.ok) router.refresh();
    else setMessage({ tone: "error", text: result.error });
  }

  return (
    <Card title="محتويات الحزمة">
      <ul className="space-y-3">
        {items.map((item) => (
          <ItemEditor key={`${item.id}-${item.title}-${item.kind}`} item={item} onSave={(patch) => update(item, patch)} onDelete={() => remove(item)} />
        ))}
        {items.length === 0 && <li className="text-sm text-muted">لا توجد عناصر بعد.</li>}
      </ul>

      <div className="mt-6 rounded-xl border border-dashed border-line p-4">
        <p className="mb-3 text-sm font-semibold">إضافة عنصر جديد</p>
        <div className="grid gap-3 md:grid-cols-[180px_1fr]">
          <select aria-label="نوع العنصر" className={inputClass} value={draft.kind} onChange={(e) => setDraft({ ...draft, kind: e.target.value })}>
            {Object.entries(KIND_LABELS).map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
          <input aria-label="عنوان العنصر" className={inputClass} placeholder="عنوان العنصر" value={draft.title} onChange={(e) => setDraft({ ...draft, title: e.target.value })} />
          <textarea aria-label="وصف العنصر" rows={2} className={`${inputClass} md:col-span-2`} placeholder="وصف مختصر" value={draft.description} onChange={(e) => setDraft({ ...draft, description: e.target.value })} />
        </div>
        <div className="mt-3 flex justify-end">
          <button type="button" className={btnGhost} disabled={busy || !draft.title.trim()} onClick={add}>
            {busy ? "جارٍ الإضافة..." : "إضافة العنصر"}
          </button>
        </div>
      </div>
      {message && <div className="mt-4"><Notice tone="error">{message.text}</Notice></div>}
    </Card>
  );
}

function ItemEditor({
  item,
  onSave,
  onDelete,
}: {
  item: ItemRow;
  onSave: (patch: Partial<ItemRow>) => void;
  onDelete: () => void;
}) {
  const [kind, setKind] = useState(item.kind);
  const [title, setTitle] = useState(item.title);
  const [description, setDescription] = useState(item.description);
  const dirty = kind !== item.kind || title !== item.title || description !== item.description;
  return (
    <li className="rounded-xl border border-line p-4">
      <div className="grid gap-3 md:grid-cols-[180px_1fr]">
        <select aria-label="نوع العنصر" className={inputClass} value={kind} onChange={(e) => setKind(e.target.value as ItemRow["kind"])}>
          {Object.entries(KIND_LABELS).map(([value, label]) => (
            <option key={value} value={value}>{label}</option>
          ))}
        </select>
        <input aria-label="عنوان العنصر" className={inputClass} value={title} onChange={(e) => setTitle(e.target.value)} />
        <textarea aria-label="وصف العنصر" rows={2} className={`${inputClass} md:col-span-2`} value={description} onChange={(e) => setDescription(e.target.value)} />
      </div>
      <div className="mt-3 flex justify-end gap-2">
        <button type="button" className={btnDanger} onClick={onDelete}>حذف</button>
        <button type="button" className={btnGhost} disabled={!dirty || !title.trim()} onClick={() => onSave({ kind, title, description })}>
          حفظ العنصر
        </button>
      </div>
    </li>
  );
}

export function DeleteProductButton({ productId, title }: { productId: string; title: string }) {
  const router = useRouter();
  const [message, setMessage] = useState<string | null>(null);
  return (
    <div className="space-y-3">
      <button
        type="button"
        className={btnDanger}
        onClick={async () => {
          if (!window.confirm(`حذف المنتج "${title}" نهائياً مع ملفاته ومحتوياته؟`)) return;
          const result = await apiJson(`/api/admin/products/${productId}`, "DELETE");
          if (result.ok) {
            router.push("/admin/products");
            router.refresh();
          } else {
            setMessage(result.error);
          }
        }}
      >
        حذف المنتج
      </button>
      {message && <Notice tone="error">{message}</Notice>}
    </div>
  );
}
