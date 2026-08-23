"use client";

// src/components/shop/QuickAddWidget.tsx
//
// مفصولة عن ProductCard عمدًا: ProductCard يبقى Server Component (صورة، شارات،
// سعر — كله ثابت)، وهذه هي الجزيرة التفاعلية الوحيدة التي تحتاج JS/hydration.
// على شبكة تصفّح فيها 12+ بطاقة بنفس الصفحة، هذا يقلّل حجم الجافاسكريبت المُرسَل
// مقارنةً بتحويل البطاقة كاملة إلى Client Component.

import { useState } from "react";
import { useCartStore } from "@/store/cart-store";

export interface ProductCardVariant {
  id: string;
  size: string | null;
  color: string | null;
  stock: number;
}

export function QuickAddWidget({
  productId,
  name,
  imageUrl,
  price,
  variants,
}: {
  productId: string;
  name: string;
  imageUrl: string | null;
  price: number;
  variants: ProductCardVariant[];
}) {
  const [open, setOpen] = useState(false);
  const [justAdded, setJustAdded] = useState(false);
  const addItem = useCartStore((s) => s.addItem);
  const openCart = useCartStore((s) => s.openCart);

  // مقاس واحد فقط لكل قيمة size (أول لون متاح لها) — اختيار اللون الكامل يبقى
  // في صفحة المنتج، هذا اختصار سريع مقصود وليس نسيانًا
  const sizeVariants = Array.from(new Map(variants.filter((v) => v.size).map((v) => [v.size, v])).values());

  if (sizeVariants.length === 0) return null;

  function handleAdd(variant: ProductCardVariant) {
    if (variant.stock === 0) return;
    addItem(
      {
        productId,
        variantId: variant.id,
        name,
        image: imageUrl ?? undefined,
        price,
        size: variant.size ?? undefined,
        color: variant.color ?? undefined,
        stock: variant.stock,
      },
      1
    );
    setJustAdded(true);
    setOpen(false);
    openCart();
    setTimeout(() => setJustAdded(false), 2000);
  }

  function handleTriggerClick() {
    if (sizeVariants.length === 1) {
      handleAdd(sizeVariants[0]);
      return;
    }
    setOpen((v) => !v);
  }

  return (
    <div className="mt-1.5">
      {!open ? (
        <button
          onClick={handleTriggerClick}
          className={`w-full rounded-lg border py-1.5 text-xs font-medium transition-colors ${
            justAdded
              ? "border-success-600 bg-success-100 text-success-600"
              : "border-ink-100 text-ink-700 hover:border-ink-800 hover:text-ink-900 dark:border-ink-700 dark:text-ink-100"
          }`}
        >
          {justAdded ? "✓ أُضيف للسلة" : "إضافة سريعة"}
        </button>
      ) : (
        <div className="flex flex-wrap gap-1 rounded-lg border border-ink-100 p-1.5 dark:border-ink-700">
          {sizeVariants.map((v) => (
            <button
              key={v.id}
              disabled={v.stock === 0}
              onClick={() => handleAdd(v)}
              className="flex-1 rounded-md border border-ink-100 py-1 text-xs font-medium text-ink-800 hover:border-ink-800 hover:bg-ink-50 disabled:cursor-not-allowed disabled:opacity-30 dark:border-ink-700 dark:text-ink-100 dark:hover:bg-ink-800"
            >
              {v.size}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
