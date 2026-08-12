"use client";

// src/app/admin/(protected)/products/ProductForm.tsx

import { useActionState } from "react";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { Loader2 } from "lucide-react";
import { createProduct, updateProduct, type ProductActionState } from "./actions";
import { VariantsEditor, type VariantRow } from "./VariantsEditor";
import { ImagesField, type ExistingImage } from "./ImagesField";

export interface CategoryOption {
  id: string;
  name: string;
  rootName: string;
}

export interface ProductFormValues {
  id: string;
  name: string;
  slug: string;
  description: string;
  price: number;
  compareAtPrice: number | null;
  sku: string;
  categoryId: string;
  season: string;
  isActive: boolean;
  isFeatured: boolean;
  variants: VariantRow[];
  images: ExistingImage[];
}

const initialState: ProductActionState = {};

const SEASON_OPTIONS = [
  { value: "", label: "— بلا موسم محدَّد —" },
  { value: "SUMMER", label: "صيفي" },
  { value: "WINTER", label: "شتوي" },
  { value: "SPRING", label: "ربيعي" },
  { value: "AUTUMN", label: "خريفي" },
  { value: "ALL_SEASON", label: "كل المواسم" },
];

export function ProductForm({
  initialValues,
  categoryOptions,
}: {
  initialValues?: ProductFormValues;
  categoryOptions: CategoryOption[];
}) {
  const isEdit = Boolean(initialValues);
  const action = isEdit ? updateProduct : createProduct;
  const [state, formAction, isPending] = useActionState(action, initialState);
  const router = useRouter();

  useEffect(() => {
    if (state.success) router.push("/admin/products");
  }, [state.success, router]);

  // تجميع الفئات حسب فئة الجذر (رجالي/نسائي) لعرضها بـ <optgroup>
  const grouped = categoryOptions.reduce<Record<string, CategoryOption[]>>((acc, c) => {
    (acc[c.rootName] ??= []).push(c);
    return acc;
  }, {});

  return (
    <form action={formAction} className="max-w-3xl space-y-5">
      {isEdit && <input type="hidden" name="id" value={initialValues!.id} />}

      {state.error && (
        <p className="rounded-lg bg-error-100 px-3 py-2 text-sm text-error-600" role="alert">
          {state.error}
        </p>
      )}

      <div className="space-y-4 rounded-2xl border border-ink-100 bg-white p-5 dark:border-ink-700 dark:bg-ink-900">
        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="الاسم" required>
            <input name="name" required defaultValue={initialValues?.name} className={inputClass} />
          </Field>
          <Field label="Slug (اختياري — يُولَّد تلقائيًا)">
            <input name="slug" dir="ltr" defaultValue={initialValues?.slug} className={`${inputClass} text-end`} />
          </Field>
        </div>

        <Field label="الوصف">
          <textarea name="description" rows={3} defaultValue={initialValues?.description} className={inputClass} />
        </Field>

        <div className="grid gap-3 sm:grid-cols-3">
          <Field label="السعر (دج)" required>
            <input
              name="price"
              type="number"
              min={0}
              step="0.01"
              required
              defaultValue={initialValues?.price}
              className={`${inputClass} ltr-nums`}
            />
          </Field>
          <Field label="السعر قبل التخفيض (اختياري)">
            <input
              name="compareAtPrice"
              type="number"
              min={0}
              step="0.01"
              defaultValue={initialValues?.compareAtPrice ?? undefined}
              className={`${inputClass} ltr-nums`}
            />
          </Field>
          <Field label="رمز المنتج SKU (اختياري)">
            <input name="sku" dir="ltr" defaultValue={initialValues?.sku} className={`${inputClass} text-end`} />
          </Field>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <Field label="الفئة" required>
            <select name="categoryId" required defaultValue={initialValues?.categoryId} className={inputClass}>
              <option value="" disabled>
                اختر فئة فرعية
              </option>
              {Object.entries(grouped).map(([rootName, options]) => (
                <optgroup key={rootName} label={rootName}>
                  {options.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
            <p className="mt-1 text-xs text-ink-600 dark:text-ink-100/50">
              الجنس (رجالي/نسائي) يُحدَّد تلقائيًا حسب الفئة — لا حقل منفصل له
            </p>
          </Field>
          <Field label="الموسم (اختياري)">
            <select name="season" defaultValue={initialValues?.season ?? ""} className={inputClass}>
              {SEASON_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
          </Field>
        </div>

        {isEdit && (
          <div className="flex gap-5">
            <label className="flex items-center gap-2 text-sm text-ink-700 dark:text-ink-100/80">
              <input type="checkbox" name="isActive" defaultChecked={initialValues?.isActive} className="size-4" />
              نشط (يظهر في المتجر)
            </label>
            <label className="flex items-center gap-2 text-sm text-ink-700 dark:text-ink-100/80">
              <input type="checkbox" name="isFeatured" defaultChecked={initialValues?.isFeatured} className="size-4" />
              مُميَّز (يظهر في "الأكثر مبيعًا"/الصفحة الرئيسية)
            </label>
          </div>
        )}
      </div>

      <div className="space-y-2 rounded-2xl border border-ink-100 bg-white p-5 dark:border-ink-700 dark:bg-ink-900">
        <h2 className="text-sm font-semibold text-ink-600 dark:text-ink-100/70">المقاسات والألوان والمخزون</h2>
        <VariantsEditor initialVariants={initialValues?.variants} />
      </div>

      <div className="space-y-2 rounded-2xl border border-ink-100 bg-white p-5 dark:border-ink-700 dark:bg-ink-900">
        <h2 className="text-sm font-semibold text-ink-600 dark:text-ink-100/70">الصور</h2>
        <ImagesField existingImages={initialValues?.images} />
      </div>

      <div className="flex gap-2">
        <button
          type="submit"
          disabled={isPending}
          className="flex items-center gap-2 rounded-xl bg-ink-800 px-5 py-2.5 text-sm font-medium text-white hover:bg-ink-700 disabled:opacity-60 dark:bg-gold-600 dark:text-ink-950"
        >
          {isPending && <Loader2 className="size-4 animate-spin" />}
          {isEdit ? "حفظ التعديلات" : "إنشاء المنتج"}
        </button>
      </div>
    </form>
  );
}

function Field({ label, required, children }: { label: string; required?: boolean; children: React.ReactNode }) {
  return (
    <div className="space-y-1">
      <label className="text-xs font-medium text-ink-600 dark:text-ink-100/70">
        {label} {required && <span className="text-error-600">*</span>}
      </label>
      {children}
    </div>
  );
}

const inputClass =
  "w-full rounded-lg border border-ink-100 bg-white px-3 py-1.5 text-sm outline-none focus:ring-2 focus:ring-gold-500 dark:border-ink-700 dark:bg-ink-900";
