"use client";

// src/app/admin/shadow-orders/[id]/ReviewForm.tsx

import { useActionState } from "react";
import { AlertTriangle, Ban, CheckCircle2, EyeOff } from "lucide-react";
import { reviewShadowOrder, type ReviewState } from "../actions";

const initialState: ReviewState = {};

export function ReviewForm({
  shadowOrderId,
  hasFingerprint,
}: {
  shadowOrderId: string;
  hasFingerprint: boolean;
}) {
  const [state, formAction, isPending] = useActionState(reviewShadowOrder, initialState);

  return (
    <form action={formAction} className="space-y-4">
      <input type="hidden" name="shadowOrderId" value={shadowOrderId} />

      {state.error && (
        <p className="rounded-lg bg-error-100 px-3 py-2 text-sm text-error-600" role="alert">
          {state.error}
        </p>
      )}

      <div className="space-y-1.5">
        <label htmlFor="notes" className="text-sm font-medium text-ink-800 dark:text-ink-100">
          ملاحظة المراجعة (اختياري)
        </label>
        <textarea
          id="notes"
          name="notes"
          rows={2}
          className="w-full rounded-xl border border-ink-100 bg-white px-3.5 py-2 text-sm outline-none focus:ring-2 focus:ring-gold-500 dark:border-ink-700 dark:bg-ink-900"
        />
      </div>

      <label className="flex items-start gap-2 text-sm text-ink-700 dark:text-ink-100/80">
        <input
          type="checkbox"
          name="addToBlacklist"
          className="mt-0.5 size-4 rounded border-ink-100 dark:border-ink-700"
        />
        <span>
          إضافة الهاتف{hasFingerprint ? " وبصمة الجهاز" : ""} إلى القائمة السوداء الدائمة — يفعّل هذا
          فقط عند اختيار &quot;تأكيد احتيال&quot;
        </span>
      </label>

      <div className="grid gap-2 sm:grid-cols-3">
        <button
          type="submit"
          name="decision"
          value="CONFIRMED_FRAUD"
          disabled={isPending}
          className="flex items-center justify-center gap-2 rounded-xl bg-error-600 px-4 py-2.5 text-sm font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-60"
        >
          <Ban className="size-4" /> تأكيد احتيال
        </button>
        <button
          type="submit"
          name="decision"
          value="FALSE_POSITIVE"
          disabled={isPending}
          className="flex items-center justify-center gap-2 rounded-xl bg-success-600 px-4 py-2.5 text-sm font-medium text-white transition-opacity hover:opacity-90 disabled:opacity-60"
        >
          <CheckCircle2 className="size-4" /> طلب حقيقي (تحويل)
        </button>
        <button
          type="submit"
          name="decision"
          value="IGNORED"
          disabled={isPending}
          className="flex items-center justify-center gap-2 rounded-xl border border-ink-100 px-4 py-2.5 text-sm font-medium text-ink-700 transition-colors hover:bg-ink-50 disabled:opacity-60 dark:border-ink-700 dark:text-ink-100 dark:hover:bg-ink-800"
        >
          <EyeOff className="size-4" /> تجاهل
        </button>
      </div>

      <p className="flex items-start gap-1.5 text-xs text-ink-600 dark:text-ink-100/50">
        <AlertTriangle className="mt-0.5 size-3.5 shrink-0" />
        &quot;طلب حقيقي (تحويل)&quot; ينشئ طلبًا فعليًا في جدول Order فورًا بنفس بيانات هذا الطلب المخفي.
      </p>
    </form>
  );
}
