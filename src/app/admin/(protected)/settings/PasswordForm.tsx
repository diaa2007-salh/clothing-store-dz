"use client";

// src/app/admin/(protected)/settings/PasswordForm.tsx

import { useActionState, useEffect, useRef } from "react";
import { Loader2 } from "lucide-react";
import { changePassword, type SettingsActionState } from "./actions";

const initialState: SettingsActionState = {};

export function PasswordForm() {
  const [state, formAction, isPending] = useActionState(changePassword, initialState);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state.success) formRef.current?.reset();
  }, [state.success]);

  return (
    <form ref={formRef} action={formAction} className="max-w-sm space-y-3">
      {state.error && (
        <p className="rounded-lg bg-error-100 px-3 py-2 text-sm text-error-600" role="alert">
          {state.error}
        </p>
      )}
      {state.success && (
        <p className="rounded-lg bg-success-100 px-3 py-2 text-sm text-success-600">تم تغيير كلمة المرور بنجاح</p>
      )}

      <Field label="كلمة المرور الحالية" name="currentPassword" />
      <Field label="كلمة المرور الجديدة" name="newPassword" />
      <Field label="تأكيد كلمة المرور الجديدة" name="confirmPassword" />

      <button
        type="submit"
        disabled={isPending}
        className="flex items-center gap-2 rounded-lg bg-ink-800 px-4 py-2 text-sm font-medium text-white hover:bg-ink-700 disabled:opacity-60 dark:bg-gold-600 dark:text-ink-950"
      >
        {isPending && <Loader2 className="size-3.5 animate-spin" />}
        تحديث كلمة المرور
      </button>
    </form>
  );
}

function Field({ label, name }: { label: string; name: string }) {
  return (
    <div className="space-y-1">
      <label className="text-xs font-medium text-ink-600 dark:text-ink-100/70">{label}</label>
      <input
        type="password"
        name={name}
        required
        autoComplete="off"
        className="w-full rounded-lg border border-ink-100 bg-white px-3 py-1.5 text-sm outline-none focus:ring-2 focus:ring-gold-500 dark:border-ink-700 dark:bg-ink-900"
      />
    </div>
  );
}
