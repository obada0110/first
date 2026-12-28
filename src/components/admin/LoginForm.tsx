"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { apiJson } from "@/lib/client-api";
import { btnPrimary, inputClass, labelClass, Notice } from "./ui";

export function LoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError(null);
    const result = await apiJson("/api/admin/login", "POST", { email, password });
    if (result.ok) {
      router.replace("/admin");
      router.refresh();
      return;
    }
    setError(result.error);
    setLoading(false);
  }

  return (
    <form onSubmit={submit} className="space-y-5">
      <div>
        <label htmlFor="admin-email" className={labelClass}>البريد الإلكتروني</label>
        <input id="admin-email" type="email" dir="ltr" required autoComplete="username" className={inputClass} value={email} onChange={(e) => setEmail(e.target.value)} />
      </div>
      <div>
        <label htmlFor="admin-password" className={labelClass}>كلمة المرور</label>
        <input id="admin-password" type="password" dir="ltr" required autoComplete="current-password" className={inputClass} value={password} onChange={(e) => setPassword(e.target.value)} />
      </div>
      {error && <Notice tone="error">{error}</Notice>}
      <button type="submit" disabled={loading} className={`${btnPrimary} w-full py-3.5`}>
        {loading ? "جارٍ التحقق..." : "تسجيل الدخول"}
      </button>
    </form>
  );
}

export function LogoutButton() {
  const router = useRouter();
  return (
    <button
      type="button"
      className="focus-ring w-full rounded-xl px-3 py-2 text-start text-sm text-muted transition hover:bg-ink/5 hover:text-ink"
      onClick={async () => {
        await apiJson("/api/admin/logout", "POST");
        router.replace("/admin/login");
        router.refresh();
      }}
    >
      تسجيل الخروج
    </button>
  );
}
