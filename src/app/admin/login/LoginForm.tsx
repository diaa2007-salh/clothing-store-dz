"use client";

// src/app/admin/login/LoginForm.tsx

import { useActionState } from "react";
import { Loader2, Lock } from "lucide-react";
import { loginAction, type LoginState } from "./actions";

const initialState: LoginState = {};

export function LoginForm({ next }: { next?: string }) {
  const [state, formAction, isPending] = useActionState(loginAction, initialState);

  return (
    <form
      action={formAction}
      className="w-full max-w-sm space-y-5 rounded-2xl border border-ink-100 bg-white p-7 shadow-sm dark:border-ink-700 dark:bg-ink-900"
    >
      <input type="hidden" name="next" value={next ?? "/admin/orders"} />

      <div className="flex flex-col items-center gap-2 text-center">
        <div className="flex size-11 items-center justify-center rounded-full bg-ink-800 text-white dark:bg-gold-600 dark:text-ink-950">
          <Lock className="size-5" />
        </div>
        <h1 className="font-[family-name:var(--font-display)] text-lg font-semibold text-ink-900 dark:text-ink-50">
          دخول لوحة التحكم
        </h1>
      </div>

      {state.error && (
        <p className="rounded-lg bg-error-100 px-3 py-2 text-center text-sm text-error-600" role="alert">
          {state.error}
        </p>
      )}

      <div className="space-y-1.5">
        <label htmlFor="email" className="text-sm font-medium text-ink-800 dark:text-ink-100">
          البريد الإلكتروني
        </label>
        <input
          id="email"
          name="email"
          type="email"
          required
          dir="ltr"
          autoComplete="email"
          className="w-full rounded-xl border border-ink-100 bg-white px-4 py-2.5 text-end text-sm outline-none focus:ring-2 focus:ring-gold-500 dark:border-ink-700 dark:bg-ink-900 dark:text-ink-50"
        />
      </div>

      <div className="space-y-1.5">
        <label htmlFor="password" className="text-sm font-medium text-ink-800 dark:text-ink-100">
          كلمة المرور
        </label>
        <input
          id="password"
          name="password"
          type="password"
          required
          autoComplete="current-password"
          className="w-full rounded-xl border border-ink-100 bg-white px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-gold-500 dark:border-ink-700 dark:bg-ink-900 dark:text-ink-50"
        />
      </div>

      <button
        type="submit"
        disabled={isPending}
        className="flex w-full items-center justify-center gap-2 rounded-xl bg-ink-800 px-4 py-2.5 text-sm font-medium text-white transition-colors hover:bg-ink-700 disabled:opacity-60 dark:bg-gold-600 dark:text-ink-950 dark:hover:bg-gold-500"
      >
        {isPending ? <Loader2 className="size-4 animate-spin" /> : "دخول"}
      </button>
    </form>
  );
}
