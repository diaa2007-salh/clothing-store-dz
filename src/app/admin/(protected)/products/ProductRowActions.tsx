"use client";

// src/app/admin/(protected)/products/ProductRowActions.tsx

import { useState, useTransition } from "react";
import { Trash2 } from "lucide-react";
import { deleteProduct, toggleProductActive } from "./actions";

export function ProductRowActions({ productId, isActive }: { productId: string; isActive: boolean }) {
  const [isPending, startTransition] = useTransition();
  const [confirming, setConfirming] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function handleToggle() {
    startTransition(() => toggleProductActive(productId));
  }

  function handleDelete() {
    startTransition(async () => {
      const result = await deleteProduct(productId);
      if (!result.success) {
        setError(result.error ?? "تعذّر الحذف");
        setConfirming(false);
      }
    });
  }

  return (
    <div className="flex items-center justify-end gap-2">
      {error && <span className="max-w-40 truncate text-xs text-error-600" title={error}>{error}</span>}

      <button
        onClick={handleToggle}
        disabled={isPending}
        className={`rounded-full px-2.5 py-1 text-xs font-medium ${
          isActive
            ? "bg-success-100 text-success-600"
            : "bg-ink-100 text-ink-600 dark:bg-ink-800 dark:text-ink-100/60"
        }`}
      >
        {isActive ? "نشط" : "معطّل"}
      </button>

      {confirming ? (
        <div className="flex items-center gap-1">
          <button
            onClick={handleDelete}
            disabled={isPending}
            className="rounded-lg bg-error-600 px-2 py-1 text-xs font-medium text-white"
          >
            تأكيد الحذف
          </button>
          <button
            onClick={() => setConfirming(false)}
            className="rounded-lg border border-ink-100 px-2 py-1 text-xs dark:border-ink-700"
          >
            إلغاء
          </button>
        </div>
      ) : (
        <button
          onClick={() => setConfirming(true)}
          className="flex size-7 items-center justify-center rounded-lg text-ink-600 hover:bg-error-100 hover:text-error-600 dark:text-ink-100/70"
          aria-label="حذف"
        >
          <Trash2 className="size-3.5" />
        </button>
      )}
    </div>
  );
}
