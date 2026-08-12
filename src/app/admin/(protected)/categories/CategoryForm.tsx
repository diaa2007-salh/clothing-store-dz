"use client";

// src/app/admin/(protected)/categories/CategoryForm.tsx

import { useActionState, useEffect } from "react";
import { Loader2 } from "lucide-react";
import { createCategory, updateCategory, type CategoryActionState } from "./actions";

export interface RootCategoryOption {
  id: string;
  name: string;
}

export interface CategoryFormValues {
  id: string;
  name: string;
  slug: string;
  parentId: string | null;
  displayOrder: number;
  isActive: boolean;
}

const initialState: CategoryActionState = {};

export function CategoryForm({
  initialValues,
  rootOptions,
  onDone,
}: {
  initialValues?: CategoryFormValues;
  rootOptions: RootCategoryOption[];
  onDone?: () => void;
}) {
  const isEdit = Boolean(initialValues);
  const action = isEdit ? updateCategory : createCategory;
  const [state, formAction, isPending] = useActionState(action, initialState);

  useEffect(() => {
    if (state.success) onDone?.();
    // فقط عند تغيّر success — تفادي إعادة استدعاء onDone عند كل رندر
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.success]);

  return (
    <form action={formAction} className="space-y-3 rounded-xl border border-ink-100 bg-white p-4 dark:border-ink-700 dark:bg-ink-900">
      {isEdit && <input type="hidden" name="id" value={initialValues!.id} />}

      {state.error && (
        <p className="rounded-lg bg-error-100 px-3 py-2 text-sm text-error-600" role="alert">
          {state.error}
        </p>
      )}

      <div className="grid gap-3 sm:grid-cols-2">
        <div className="space-y-1">
          <label className="text-xs font-medium text-ink-600 dark:text-ink-100/70">الاسم</label>
          <input
            name="name"
            required
            defaultValue={initialValues?.name}
            className="w-full rounded-lg border border-ink-100 bg-white px-3 py-1.5 text-sm outline-none focus:ring-2 focus:ring-gold-500 dark:border-ink-700 dark:bg-ink-900"
          />
        </div>
        <div className="space-y-1">
          <label className="text-xs font-medium text-ink-600 dark:text-ink-100/70">
            Slug (اختياري — يُولَّد تلقائيًا)
          </label>
          <input
            name="slug"
            dir="ltr"
            defaultValue={initialValues?.slug}
            className="w-full rounded-lg border border-ink-100 bg-white px-3 py-1.5 text-end text-sm outline-none focus:ring-2 focus:ring-gold-500 dark:border-ink-700 dark:bg-ink-900"
          />
        </div>
        <div className="space-y-1">
          <label className="text-xs font-medium text-ink-600 dark:text-ink-100/70">فئة أب (اختياري)</label>
          <select
            name="parentId"
            defaultValue={initialValues?.parentId ?? ""}
            className="w-full rounded-lg border border-ink-100 bg-white px-3 py-1.5 text-sm outline-none focus:ring-2 focus:ring-gold-500 dark:border-ink-700 dark:bg-ink-900"
          >
            <option value="">— بلا (فئة جذر) —</option>
            {rootOptions
              .filter((r) => r.id !== initialValues?.id)
              .map((r) => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
          </select>
        </div>
        <div className="space-y-1">
          <label className="text-xs font-medium text-ink-600 dark:text-ink-100/70">ترتيب العرض</label>
          <input
            name="displayOrder"
            type="number"
            defaultValue={initialValues?.displayOrder ?? 0}
            className="w-full rounded-lg border border-ink-100 bg-white px-3 py-1.5 text-sm outline-none focus:ring-2 focus:ring-gold-500 dark:border-ink-700 dark:bg-ink-900"
          />
        </div>
      </div>

      {isEdit && (
        <label className="flex items-center gap-2 text-sm text-ink-700 dark:text-ink-100/80">
          <input type="checkbox" name="isActive" defaultChecked={initialValues?.isActive} className="size-4" />
          نشطة (تظهر في المتجر)
        </label>
      )}

      <div className="flex gap-2">
        <button
          type="submit"
          disabled={isPending}
          className="flex items-center gap-2 rounded-lg bg-ink-800 px-4 py-2 text-sm font-medium text-white hover:bg-ink-700 disabled:opacity-60 dark:bg-gold-600 dark:text-ink-950"
        >
          {isPending && <Loader2 className="size-3.5 animate-spin" />}
          {isEdit ? "حفظ التعديلات" : "إنشاء فئة"}
        </button>
        {onDone && (
          <button
            type="button"
            onClick={onDone}
            className="rounded-lg border border-ink-100 px-4 py-2 text-sm text-ink-700 hover:bg-ink-50 dark:border-ink-700 dark:text-ink-100 dark:hover:bg-ink-800"
          >
            إلغاء
          </button>
        )}
      </div>
    </form>
  );
}
