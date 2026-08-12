// src/components/ui/form-field.tsx
import type { ReactNode } from "react";

export function FormField({
  label,
  htmlFor,
  error,
  required,
  children,
}: {
  label: string;
  htmlFor: string;
  error?: string;
  required?: boolean;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={htmlFor} className="text-sm font-medium text-ink-800 dark:text-ink-100">
        {label}
        {required && <span className="text-error-600 me-1"> *</span>}
      </label>
      {children}
      {error && (
        <p className="text-xs text-error-600" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

/** أنماط مشتركة بين كل حقول الإدخال/القوائم في نموذج الطلب */
export const fieldControlClass =
  "w-full rounded-xl border bg-white px-4 py-2.5 text-sm text-ink-900 outline-none transition-colors " +
  "placeholder:text-ink-600/50 focus:ring-2 focus:ring-gold-500 disabled:cursor-not-allowed disabled:opacity-50 " +
  "dark:bg-ink-900 dark:text-ink-50 " +
  "border-ink-100 dark:border-ink-700";

export const fieldErrorControlClass = "border-error-600 focus:ring-error-600";
