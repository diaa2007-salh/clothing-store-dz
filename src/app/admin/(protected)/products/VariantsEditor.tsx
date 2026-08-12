"use client";

// src/app/admin/(protected)/products/VariantsEditor.tsx

import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";

export interface VariantRow {
  size: string;
  color: string;
  colorHex: string;
  stock: number;
}

const EMPTY_ROW: VariantRow = { size: "", color: "", colorHex: "", stock: 0 };

export function VariantsEditor({ initialVariants }: { initialVariants?: VariantRow[] }) {
  const [rows, setRows] = useState<VariantRow[]>(
    initialVariants && initialVariants.length > 0 ? initialVariants : [{ ...EMPTY_ROW }]
  );

  function updateRow(index: number, patch: Partial<VariantRow>) {
    setRows((prev) => prev.map((r, i) => (i === index ? { ...r, ...patch } : r)));
  }

  // نُغفل colorHex لصفوف بلا اسم لون فعلي — و<input type=color> لا يمكن أن
  // يكون "فارغًا" أبدًا (يرجع أسود افتراضيًا)، فتضمينه بلا اسم لون مضلِّل
  const serialized = rows
    .filter((r) => r.size.trim() || r.color.trim())
    .map((r) => ({
      size: r.size.trim() || undefined,
      color: r.color.trim() || undefined,
      colorHex: r.color.trim() ? r.colorHex : undefined,
      stock: r.stock,
    }));

  return (
    <div className="space-y-2">
      <input type="hidden" name="variants" value={JSON.stringify(serialized)} />

      <div className="grid grid-cols-[1fr_1fr_auto_5rem_auto] gap-2 text-xs font-medium text-ink-600 dark:text-ink-100/60">
        <span>المقاس</span>
        <span>اللون</span>
        <span></span>
        <span>المخزون</span>
        <span></span>
      </div>

      {rows.map((row, i) => (
        <div key={i} className="grid grid-cols-[1fr_1fr_auto_5rem_auto] items-center gap-2">
          <input
            value={row.size}
            onChange={(e) => updateRow(i, { size: e.target.value })}
            placeholder="M، 42، مقاس واحد..."
            className="rounded-lg border border-ink-100 bg-white px-2.5 py-1.5 text-sm outline-none focus:ring-2 focus:ring-gold-500 dark:border-ink-700 dark:bg-ink-900"
          />
          <input
            value={row.color}
            onChange={(e) => updateRow(i, { color: e.target.value })}
            placeholder="أزرق..."
            className="rounded-lg border border-ink-100 bg-white px-2.5 py-1.5 text-sm outline-none focus:ring-2 focus:ring-gold-500 dark:border-ink-700 dark:bg-ink-900"
          />
          <input
            type="color"
            value={row.colorHex || "#000000"}
            onChange={(e) => updateRow(i, { colorHex: e.target.value })}
            className="size-8 cursor-pointer rounded border border-ink-100 dark:border-ink-700"
            title="لون التمييز (اختياري، يُستعمل فقط إذا كُتب اسم لون)"
          />
          <input
            type="number"
            min={0}
            value={row.stock}
            onChange={(e) => updateRow(i, { stock: Number(e.target.value) || 0 })}
            className="rounded-lg border border-ink-100 bg-white px-2.5 py-1.5 text-sm outline-none focus:ring-2 focus:ring-gold-500 dark:border-ink-700 dark:bg-ink-900"
          />
          <button
            type="button"
            onClick={() => setRows((prev) => prev.filter((_, idx) => idx !== i))}
            disabled={rows.length === 1}
            className="flex size-8 items-center justify-center rounded-lg text-ink-600 hover:bg-error-100 hover:text-error-600 disabled:opacity-30 dark:text-ink-100/60"
            aria-label="حذف الصف"
          >
            <Trash2 className="size-3.5" />
          </button>
        </div>
      ))}

      <button
        type="button"
        onClick={() => setRows((prev) => [...prev, { ...EMPTY_ROW }])}
        className="flex items-center gap-1.5 text-sm font-medium text-ink-700 hover:text-ink-900 dark:text-ink-100/80 dark:hover:text-ink-50"
      >
        <Plus className="size-3.5" /> إضافة مقاس/لون
      </button>
    </div>
  );
}
