"use client";

// src/components/shop/FilterToolbar.tsx
//
// نموذج GET بسيط (بلا JS للتصفية نفسها) — كل تغيير يعيد تحميل الصفحة بمعاملات
// بحث جديدة. هذا يبقي التصفية قابلة للمشاركة كرابط ومتوافقة مع أزرار
// المتصفح للرجوع/التقدّم، بدل حالة عميل معقّدة لسيناريو تصفح بسيط نسبيًا.
// حالة عميل محلية صغيرة تبقى فقط لتلوين مربعات المقاس فور النقر (قبل الإرسال).

import { useState } from "react";

const SIZES = ["S", "M", "L", "XL"];

const SORT_OPTIONS = [
  { value: "newest", label: "الأحدث" },
  { value: "best-selling", label: "الأكثر مبيعًا" },
  { value: "price-asc", label: "السعر: من الأقل" },
  { value: "price-desc", label: "السعر: من الأعلى" },
];

export function FilterToolbar({
  gender,
  subcategories,
  activeSubcategorySlug,
  currentQuery,
}: {
  gender: "men" | "women";
  subcategories: { slug: string; name: string }[];
  activeSubcategorySlug?: string;
  currentQuery: { sort?: string; minPrice?: string; maxPrice?: string; sizes?: string[] };
}) {
  const [selectedSizes, setSelectedSizes] = useState<Set<string>>(new Set(currentQuery.sizes ?? []));

  function toggleSize(size: string) {
    setSelectedSizes((prev) => {
      const next = new Set(prev);
      if (next.has(size)) next.delete(size);
      else next.add(size);
      return next;
    });
  }

  return (
    <div className="space-y-4">
      {/* تبويبات الفئات الفرعية */}
      <div className="flex flex-wrap gap-2">
        <TabLink href={`/${gender}`} active={!activeSubcategorySlug} label="الكل" />
        {subcategories.map((s) => (
          <TabLink key={s.slug} href={`/${gender}/${s.slug}`} active={activeSubcategorySlug === s.slug} label={s.name} />
        ))}
      </div>

      {/* نطاق السعر + المقاس + الترتيب */}
      <form method="get" className="flex flex-wrap items-end gap-3">
        <div className="flex items-end gap-2">
          <FieldLabel label="السعر من">
            <input
              type="number"
              name="minPrice"
              defaultValue={currentQuery.minPrice}
              min={0}
              className="w-24 rounded-lg border border-ink-100 bg-white px-2.5 py-1.5 text-sm outline-none focus:ring-2 focus:ring-gold-500 dark:border-ink-700 dark:bg-ink-900"
            />
          </FieldLabel>
          <FieldLabel label="إلى">
            <input
              type="number"
              name="maxPrice"
              defaultValue={currentQuery.maxPrice}
              min={0}
              className="w-24 rounded-lg border border-ink-100 bg-white px-2.5 py-1.5 text-sm outline-none focus:ring-2 focus:ring-gold-500 dark:border-ink-700 dark:bg-ink-900"
            />
          </FieldLabel>
        </div>

        <FieldLabel label="المقاس">
          <div className="flex gap-1">
            {SIZES.map((size) => (
              <label
                key={size}
                className={`flex size-8 cursor-pointer items-center justify-center rounded-lg border text-xs font-medium transition-colors ${
                  selectedSizes.has(size)
                    ? "border-ink-800 bg-ink-800 text-white dark:border-gold-600 dark:bg-gold-600 dark:text-ink-950"
                    : "border-ink-100 text-ink-700 dark:border-ink-700 dark:text-ink-100"
                }`}
              >
                <input
                  type="checkbox"
                  name="sizes"
                  value={size}
                  checked={selectedSizes.has(size)}
                  onChange={() => toggleSize(size)}
                  className="hidden"
                />
                {size}
              </label>
            ))}
          </div>
        </FieldLabel>

        <FieldLabel label="الترتيب">
          <select
            name="sort"
            defaultValue={currentQuery.sort ?? "newest"}
            className="rounded-lg border border-ink-100 bg-white px-2.5 py-1.5 text-sm outline-none focus:ring-2 focus:ring-gold-500 dark:border-ink-700 dark:bg-ink-900"
          >
            {SORT_OPTIONS.map((o) => (
              <option key={o.value} value={o.value}>
                {o.label}
              </option>
            ))}
          </select>
        </FieldLabel>

        <button
          type="submit"
          className="rounded-lg bg-ink-800 px-4 py-1.5 text-sm font-medium text-white hover:bg-ink-700 dark:bg-gold-600 dark:text-ink-950"
        >
          تطبيق
        </button>
      </form>
    </div>
  );
}

function TabLink({ href, active, label }: { href: string; active: boolean; label: string }) {
  return (
    <a
      href={href}
      className={`rounded-full px-3.5 py-1.5 text-sm font-medium transition-colors ${
        active
          ? "bg-ink-800 text-white dark:bg-gold-600 dark:text-ink-950"
          : "bg-ink-50 text-ink-700 hover:bg-ink-100 dark:bg-ink-800 dark:text-ink-100"
      }`}
    >
      {label}
    </a>
  );
}

function FieldLabel({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1">
      <p className="text-xs font-medium text-ink-600 dark:text-ink-100/60">{label}</p>
      {children}
    </div>
  );
}
