"use client";

// src/components/shop/AddToCartPanel.tsx
//
// "اشترِ الآن" لم يعد يوجّه إلى /checkout — يفتح QuickOrderForm مباشرة تحت
// الأزرار (طلب سريع لمنتج واحد بلا مغادرة الصفحة). "أضف للسلة" لم يتغيّر:
// يبقى المسار المتعدد المنتجات عبر السلة/checkout الكامل كما هو.

import { useMemo, useRef, useState, useEffect } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Check, Minus, Plus, ShoppingBag, Zap } from "lucide-react";
import { useCartStore } from "@/store/cart-store";
import { QuickOrderForm } from "@/components/checkout/QuickOrderForm";

export interface VariantOption {
  id: string;
  size: string | null;
  color: string | null;
  colorHex: string | null;
  stock: number;
}

export interface AddToCartProductInfo {
  id: string;
  slug: string;
  name: string;
  price: number;
  imageUrl: string | null;
}

export function AddToCartPanel({ product, variants }: { product: AddToCartProductInfo; variants: VariantOption[] }) {
  const addItem = useCartStore((s) => s.addItem);
  const openCart = useCartStore((s) => s.openCart);
  const formAnchorRef = useRef<HTMLDivElement>(null);

  const sizes = useMemo(() => uniqueInOrder(variants.map((v) => v.size).filter((s): s is string => Boolean(s))), [variants]);
  const colors = useMemo(
    () => uniqueInOrder(variants.map((v) => v.color).filter((c): c is string => Boolean(c))),
    [variants]
  );

  const [selectedSize, setSelectedSize] = useState<string | null>(sizes.length > 0 ? sizes[0] : null);
  const [selectedColor, setSelectedColor] = useState<string | null>(colors.length > 0 ? colors[0] : null);
  const [quantity, setQuantity] = useState(1);
  const [justAdded, setJustAdded] = useState(false);
  const [showQuickOrder, setShowQuickOrder] = useState(false);

  const hasVariants = variants.length > 0;
  const selectedVariant = hasVariants
    ? variants.find((v) => (sizes.length === 0 || v.size === selectedSize) && (colors.length === 0 || v.color === selectedColor))
    : undefined;

  const isSelectable = !hasVariants || Boolean(selectedVariant);
  const maxQuantity = selectedVariant ? selectedVariant.stock : hasVariants ? 0 : 20;
  const outOfStock = hasVariants && (!selectedVariant || selectedVariant.stock === 0);
  const isLowStock = Boolean(selectedVariant && selectedVariant.stock > 0 && selectedVariant.stock <= 5);

  useEffect(() => {
    if (showQuickOrder) {
      formAnchorRef.current?.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  }, [showQuickOrder]);

  function buildCartItem() {
    return {
      productId: product.id,
      variantId: selectedVariant?.id,
      name: product.name,
      image: product.imageUrl ?? undefined,
      price: product.price,
      size: selectedVariant?.size ?? undefined,
      color: selectedVariant?.color ?? undefined,
      stock: selectedVariant?.stock,
    };
  }

  function handleAddToCart() {
    if (!isSelectable || outOfStock) return;
    addItem(buildCartItem(), quantity);
    setJustAdded(true);
    openCart();
    setTimeout(() => setJustAdded(false), 2000);
  }

  function handleBuyNow() {
    if (!isSelectable || outOfStock) return;
    setShowQuickOrder((v) => !v);
  }

  return (
    <div className="space-y-5">
      {sizes.length > 0 && (
        <div>
          <p className="mb-2 text-sm font-medium text-ink-700 dark:text-ink-100/80">المقاس</p>
          <div className="flex flex-wrap gap-2">
            {sizes.map((size) => (
              <button
                key={size}
                onClick={() => setSelectedSize(size)}
                className={`min-w-11 rounded-lg border px-3 py-2 text-sm font-medium transition-colors ${
                  selectedSize === size
                    ? "border-ink-800 bg-ink-800 text-white dark:border-gold-600 dark:bg-gold-600 dark:text-ink-950"
                    : "border-ink-100 text-ink-700 hover:border-ink-300 dark:border-ink-700 dark:text-ink-100"
                }`}
              >
                {size}
              </button>
            ))}
          </div>
        </div>
      )}

      {colors.length > 0 && (
        <div>
          <p className="mb-2 text-sm font-medium text-ink-700 dark:text-ink-100/80">اللون: {selectedColor}</p>
          <div className="flex flex-wrap gap-2">
            {colors.map((color) => {
              const hex = variants.find((v) => v.color === color)?.colorHex ?? "#999999";
              return (
                <button
                  key={color}
                  onClick={() => setSelectedColor(color)}
                  aria-label={color}
                  className={`flex size-9 items-center justify-center rounded-full border-2 transition-colors ${
                    selectedColor === color ? "border-gold-600" : "border-transparent"
                  }`}
                >
                  <span className="size-7 rounded-full ring-1 ring-inset ring-black/10" style={{ backgroundColor: hex }} />
                </button>
              );
            })}
          </div>
        </div>
      )}

      {outOfStock && <p className="text-sm font-medium text-error-600">هذا الخيار غير متوفر حاليًا بالمخزون</p>}
      {!outOfStock && isLowStock && (
        <p className="text-sm font-medium text-error-600">⚡ متبقي {selectedVariant!.stock} فقط بهذا المقاس</p>
      )}

      <div>
        <p className="mb-2 text-sm font-medium text-ink-700 dark:text-ink-100/80">الكمية</p>
        <div className="flex w-fit items-center gap-3 rounded-lg border border-ink-100 px-2 py-1 dark:border-ink-700">
          <button
            onClick={() => setQuantity((q) => Math.max(1, q - 1))}
            className="flex size-7 items-center justify-center text-ink-700 dark:text-ink-100"
            aria-label="إنقاص الكمية"
          >
            <Minus className="size-3.5" />
          </button>
          <span className="ltr-nums w-5 text-center text-sm">{quantity}</span>
          <button
            onClick={() => setQuantity((q) => Math.min(maxQuantity || 20, q + 1))}
            disabled={hasVariants && quantity >= maxQuantity}
            className="flex size-7 items-center justify-center text-ink-700 disabled:opacity-30 dark:text-ink-100"
            aria-label="زيادة الكمية"
          >
            <Plus className="size-3.5" />
          </button>
        </div>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row">
        <button
          onClick={handleBuyNow}
          disabled={!isSelectable || outOfStock}
          className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-ink-800 px-5 py-3 text-sm font-medium text-white transition-colors hover:bg-ink-700 disabled:opacity-50 dark:bg-gold-600 dark:text-ink-950 dark:hover:bg-gold-500"
        >
          <Zap className="size-4" />
          اشترِ الآن
        </button>
        <button
          onClick={handleAddToCart}
          disabled={!isSelectable || outOfStock}
          className="flex flex-1 items-center justify-center gap-2 rounded-xl border border-ink-800 px-5 py-3 text-sm font-medium text-ink-800 transition-colors hover:bg-ink-50 disabled:opacity-50 dark:border-ink-100 dark:text-ink-50 dark:hover:bg-ink-800"
        >
          {justAdded ? <Check className="size-4" /> : <ShoppingBag className="size-4" />}
          {justAdded ? "أُضيف للسلة" : "أضف للسلة"}
        </button>
      </div>

      <div ref={formAnchorRef}>
        <AnimatePresence initial={false}>
          {showQuickOrder && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: "auto", opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              transition={{ duration: 0.25, ease: "easeOut" }}
              className="overflow-hidden"
            >
              <div className="pt-1">
                <QuickOrderForm
                  productId={product.id}
                  variantId={selectedVariant?.id}
                  quantity={quantity}
                  unitPrice={product.price}
                />
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}

function uniqueInOrder<T>(values: T[]): T[] {
  return [...new Set(values)];
}
