"use client";

// src/app/admin/(protected)/settings/AntiFraudToggle.tsx

import { useState, useTransition } from "react";
import { AlertTriangle, ShieldCheck } from "lucide-react";
import { updateAntiFraudToggle } from "./actions";

export function AntiFraudToggle({ initialEnabled }: { initialEnabled: boolean }) {
  const [enabled, setEnabled] = useState(initialEnabled);
  const [isPending, startTransition] = useTransition();

  function handleToggle() {
    const next = !enabled;
    setEnabled(next); // تفاؤلي (Optimistic) — يرجع تلقائيًا لو فشل الطلب
    startTransition(async () => {
      try {
        await updateAntiFraudToggle(next);
      } catch {
        setEnabled(!next);
      }
    });
  }

  return (
    <div className="flex items-start gap-4 rounded-2xl border border-ink-100 bg-white p-5 dark:border-ink-700 dark:bg-ink-900">
      <div className={`flex size-10 shrink-0 items-center justify-center rounded-full ${enabled ? "bg-success-100 text-success-600" : "bg-error-100 text-error-600"}`}>
        {enabled ? <ShieldCheck className="size-5" /> : <AlertTriangle className="size-5" />}
      </div>
      <div className="flex-1">
        <p className="font-medium text-ink-900 dark:text-ink-50">محرك مكافحة الاحتيال</p>
        <p className="mt-0.5 text-sm text-ink-600 dark:text-ink-100/60">
          {enabled
            ? "مفعَّل — كل طلب يمر عبر فحص التكرار وسمعة IP وبصمة الجهاز قبل قبوله."
            : "معطَّل — كل الطلبات تُقبل مباشرة بلا فحص. استعمل هذا فقط مؤقتًا (مثلاً لتشخيص إيجابيات كاذبة كثيرة)."}
        </p>
      </div>
      <button
        onClick={handleToggle}
        disabled={isPending}
        role="switch"
        aria-checked={enabled}
        className={`relative h-7 w-12 shrink-0 rounded-full transition-colors disabled:opacity-60 ${
          enabled ? "bg-success-600" : "bg-ink-200 dark:bg-ink-700"
        }`}
      >
        <span
          className={`absolute top-1 size-5 rounded-full bg-white transition-transform ${
            enabled ? "start-1" : "start-6"
          }`}
        />
      </button>
    </div>
  );
}
