"use client";

import { useActionState } from "react";
import { Loader2 } from "lucide-react";
import { setupAction, type AuthState } from "../../actions";
import { Notice } from "@/components/ui/Toast";

export function SetupForm() {
  const [state, action, pending] = useActionState<AuthState, FormData>(setupAction, undefined);
  return (
    <form action={action} className="space-y-4">
      <div>
        <label className="label" htmlFor="name">الاسم</label>
        <input id="name" name="name" type="text" required className="input" />
      </div>
      <div>
        <label className="label" htmlFor="email">البريد الإلكتروني</label>
        <input id="email" name="email" type="email" required autoComplete="username" dir="ltr" className="input text-left" />
      </div>
      <div>
        <label className="label" htmlFor="password">كلمة المرور</label>
        <input id="password" name="password" type="password" required minLength={10} autoComplete="new-password" dir="ltr" className="input text-left" />
      </div>
      {state?.error && <Notice kind="error">{state.error}</Notice>}
      <button type="submit" disabled={pending} className="btn-primary w-full">
        {pending && <Loader2 className="h-4 w-4 animate-spin" />} إنشاء الحساب والدخول
      </button>
    </form>
  );
}
