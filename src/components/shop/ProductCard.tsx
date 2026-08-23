// src/components/shop/ProductCard.tsx
//
// يبقى Server Component عمدًا — بلا "use client". الجزء التفاعلي الوحيد
// (الإضافة السريعة) مفصول في QuickAddWidget حتى لا تتحوّل كل بطاقات الشبكة
// إلى مكوّنات عميل فقط لأجل زر واحد. badges محدودة بشارتين كحد أقصى (خصم +
// أولوية واحدة) لتفادي ازدحام بصري على بطاقة صغيرة بالجوال.

import Link from "next/link";
import { Tag } from "lucide-react";
import { QuickAddWidget, type ProductCardVariant } from "./QuickAddWidget";

export interface ProductCardData {
  id?: string; // مطلوب فقط لتفعيل الإضافة السريعة
  slug: string;
  name: string;
  price: number;
  compareAtPrice: number | null;
  imageUrl: string | null;
  secondaryImageUrl?: string | null;
  isFeatured?: boolean;
  isBestSeller?: boolean; // يُمرَّر من المستدعي فقط عند بيانات مبيعات حقيقية — لا تخمّنوه هنا
  variants?: ProductCardVariant[];
}

const LOW_STOCK_THRESHOLD = 5; // يطابق نفس العتبة المستعملة في لوحة الإدارة (admin dashboard)

export function ProductCard({ product }: { product: ProductCardData }) {
  const hasDiscount = Boolean(product.compareAtPrice && product.compareAtPrice > product.price);
  const totalStock = (product.variants ?? []).reduce((sum, v) => sum + v.stock, 0);
  const isLowStock = (product.variants?.length ?? 0) > 0 && totalStock > 0 && totalStock <= LOW_STOCK_THRESHOLD;

  // أولوية الشارة الثانية: الأكثر مبيعًا > كمية محدودة > مُميَّز — بحد أقصى شارتين
  const badges: { label: string; className: string }[] = [];
  if (hasDiscount) badges.push({ label: "تخفيض", className: "bg-error-600" });
  if (product.isBestSeller) badges.push({ label: "الأكثر مبيعًا", className: "bg-gold-600" });
  else if (isLowStock) badges.push({ label: "كمية محدودة", className: "bg-ink-900 dark:bg-ink-700" });
  else if (product.isFeatured) badges.push({ label: "مُميَّز", className: "bg-gold-600" });

  return (
    <div className="group">
      <Link href={`/product/${product.slug}`} className="block">
        <div className="relative aspect-[4/5] overflow-hidden rounded-2xl bg-ink-50 dark:bg-ink-800">
          {product.imageUrl ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={product.imageUrl}
              alt={product.name}
              className={`size-full object-cover transition-transform duration-300 ${
                !product.secondaryImageUrl ? "group-hover:scale-105" : ""
              }`}
            />
          ) : (
            <div className="flex size-full items-center justify-center text-ink-600/30">
              <Tag className="size-8" />
            </div>
          )}

          {product.secondaryImageUrl && (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={product.secondaryImageUrl}
              alt=""
              className="absolute inset-0 size-full object-cover opacity-0 transition-opacity duration-300 group-hover:opacity-100"
            />
          )}

          {badges.length > 0 && (
            <div className="absolute top-2 start-2 flex flex-col gap-1">
              {badges.map((b) => (
                <span key={b.label} className={`rounded-full px-2.5 py-1 text-xs font-medium text-white ${b.className}`}>
                  {b.label}
                </span>
              ))}
            </div>
          )}
        </div>

        <div className="mt-2.5 space-y-0.5">
          <p className="truncate text-sm font-medium text-ink-900 dark:text-ink-50">{product.name}</p>
          <div className="flex items-center gap-2">
            <span className="ltr-nums text-sm font-semibold text-ink-900 dark:text-ink-50">
              {product.price.toLocaleString("en-US")} دج
            </span>
            {hasDiscount && (
              <span className="ltr-nums text-xs text-ink-600 line-through dark:text-ink-100/40">
                {product.compareAtPrice!.toLocaleString("en-US")} دج
              </span>
            )}
          </div>
        </div>
      </Link>

      {product.id && product.variants && product.variants.length > 0 && (
        <QuickAddWidget
          productId={product.id}
          name={product.name}
          imageUrl={product.imageUrl}
          price={product.price}
          variants={product.variants}
        />
      )}
    </div>
  );
}
