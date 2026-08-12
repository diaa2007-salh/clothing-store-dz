// src/components/shop/ProductCard.tsx
import Link from "next/link";
import { Tag } from "lucide-react";

export interface ProductCardData {
  slug: string;
  name: string;
  price: number;
  compareAtPrice: number | null;
  imageUrl: string | null;
  isFeatured?: boolean;
}

export function ProductCard({ product }: { product: ProductCardData }) {
  const hasDiscount = product.compareAtPrice && product.compareAtPrice > product.price;

  return (
    <Link href={`/product/${product.slug}`} className="group block">
      <div className="relative aspect-[4/5] overflow-hidden rounded-2xl bg-ink-50 dark:bg-ink-800">
        {product.imageUrl ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={product.imageUrl}
            alt={product.name}
            className="size-full object-cover transition-transform duration-300 group-hover:scale-105"
          />
        ) : (
          <div className="flex size-full items-center justify-center text-ink-600/30">
            <Tag className="size-8" />
          </div>
        )}

        {hasDiscount && (
          <span className="absolute top-2 start-2 rounded-full bg-error-600 px-2.5 py-1 text-xs font-medium text-white">
            تخفيض
          </span>
        )}
        {product.isFeatured && !hasDiscount && (
          <span className="absolute top-2 start-2 rounded-full bg-gold-600 px-2.5 py-1 text-xs font-medium text-white">
            مُميَّز
          </span>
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
  );
}
