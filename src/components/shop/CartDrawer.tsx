"use client";

// src/components/shop/CartDrawer.tsx
//
// إضافتان: (1) انيميشن دخول/خروج بـ Framer Motion (لم يكن هناك أي انتقال
// إطلاقًا سابقًا). (2) شريط تقدّم "توصيل مجاني" — القيمة الفعلية للرسوم تُخصَم
// حقًا عند إنشاء الطلب (راجعوا تعديل src/app/api/orders/route.ts في
// OVERHAUL-README.md)، لا مجرد وعد بصري.

import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import { Minus, Plus, ShoppingBag, Trash2, X } from "lucide-react";
import { useCartStore, selectCartTotal } from "@/store/cart-store";
import { FREE_SHIPPING_THRESHOLD_DZD } from "@/lib/config/shop";

export function CartDrawer() {
  const isOpen = useCartStore((s) => s.isOpen);
  const closeCart = useCartStore((s) => s.closeCart);
  const items = useCartStore((s) => s.items);
  const setQuantity = useCartStore((s) => s.setQuantity);
  const removeItem = useCartStore((s) => s.removeItem);
  const total = useCartStore(selectCartTotal);

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 z-50">
          <motion.button
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            aria-label="إغلاق السلة"
            onClick={closeCart}
            className="absolute inset-0 bg-ink-950/40 backdrop-blur-[1px]"
          />

          <motion.aside
            initial={{ x: "-100%" }}
            animate={{ x: 0 }}
            exit={{ x: "-100%" }}
            transition={{ type: "tween", duration: 0.28, ease: "easeOut" }}
            className="absolute inset-y-0 end-0 flex w-full max-w-sm flex-col bg-white shadow-xl dark:bg-ink-900"
          >
            <div className="flex items-center justify-between border-b border-ink-100 px-5 py-4 dark:border-ink-700">
              <h2 className="font-[family-name:var(--font-display)] text-lg font-semibold text-ink-900 dark:text-ink-50">
                سلة المشتريات
              </h2>
              <button
                onClick={closeCart}
                className="flex size-8 items-center justify-center rounded-full hover:bg-ink-50 dark:hover:bg-ink-800"
                aria-label="إغلاق"
              >
                <X className="size-4.5" />
              </button>
            </div>

            {FREE_SHIPPING_THRESHOLD_DZD !== null && items.length > 0 && (
              <FreeShippingProgress total={total} threshold={FREE_SHIPPING_THRESHOLD_DZD} />
            )}

            {items.length === 0 ? (
              <div className="flex flex-1 flex-col items-center justify-center gap-3 px-6 text-center">
                <ShoppingBag className="size-10 text-ink-600/30" />
                <p className="text-sm text-ink-600 dark:text-ink-100/60">سلتك فارغة</p>
                <button
                  onClick={closeCart}
                  className="rounded-xl bg-ink-800 px-4 py-2 text-sm font-medium text-white dark:bg-gold-600 dark:text-ink-950"
                >
                  متابعة التسوّق
                </button>
              </div>
            ) : (
              <>
                <ul className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
                  {items.map((item) => (
                    <li key={`${item.productId}-${item.variantId ?? ""}`} className="flex gap-3">
                      {item.image ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={item.image} alt="" className="size-16 shrink-0 rounded-lg object-cover" />
                      ) : (
                        <div className="size-16 shrink-0 rounded-lg bg-ink-50 dark:bg-ink-800" />
                      )}
                      <div className="flex-1">
                        <p className="text-sm font-medium text-ink-900 dark:text-ink-50">{item.name}</p>
                        {(item.size || item.color) && (
                          <p className="text-xs text-ink-600 dark:text-ink-100/60">
                            {[item.size, item.color].filter(Boolean).join(" · ")}
                          </p>
                        )}
                        <div className="mt-1.5 flex items-center gap-2">
                          <button
                            onClick={() => setQuantity(item.productId, item.variantId, item.quantity - 1)}
                            className="flex size-6 items-center justify-center rounded-md border border-ink-100 text-ink-700 hover:bg-ink-50 dark:border-ink-700 dark:text-ink-100"
                            aria-label="إنقاص"
                          >
                            <Minus className="size-3" />
                          </button>
                          <span className="ltr-nums w-5 text-center text-sm">{item.quantity}</span>
                          <button
                            onClick={() => setQuantity(item.productId, item.variantId, item.quantity + 1)}
                            disabled={item.stock !== undefined && item.quantity >= item.stock}
                            className="flex size-6 items-center justify-center rounded-md border border-ink-100 text-ink-700 hover:bg-ink-50 disabled:opacity-40 dark:border-ink-700 dark:text-ink-100"
                            aria-label="زيادة"
                          >
                            <Plus className="size-3" />
                          </button>
                          <button
                            onClick={() => removeItem(item.productId, item.variantId)}
                            className="ms-auto text-ink-600/60 hover:text-error-600"
                            aria-label="حذف"
                          >
                            <Trash2 className="size-3.5" />
                          </button>
                        </div>
                      </div>
                      <span className="ltr-nums whitespace-nowrap text-sm font-medium text-ink-900 dark:text-ink-50">
                        {(item.price * item.quantity).toLocaleString("en-US")} دج
                      </span>
                    </li>
                  ))}
                </ul>

                <div className="border-t border-ink-100 px-5 py-4 dark:border-ink-700">
                  <div className="mb-3 flex items-center justify-between text-base font-semibold text-ink-900 dark:text-ink-50">
                    <span>المجموع</span>
                    <span className="ltr-nums">{total.toLocaleString("en-US")} دج</span>
                  </div>
                  <Link
                    href="/checkout"
                    onClick={closeCart}
                    className="flex w-full items-center justify-center rounded-xl bg-ink-800 px-4 py-3 text-sm font-medium text-white hover:bg-ink-700 dark:bg-gold-600 dark:text-ink-950 dark:hover:bg-gold-500"
                  >
                    إتمام الطلب
                  </Link>
                </div>
              </>
            )}
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}

function FreeShippingProgress({ total, threshold }: { total: number; threshold: number }) {
  const remaining = Math.max(0, threshold - total);
  const percent = Math.min(100, (total / threshold) * 100);
  const reached = remaining === 0;

  return (
    <div className="border-b border-ink-100 px-5 py-3 dark:border-ink-700">
      <p className="mb-1.5 text-xs font-medium text-ink-700 dark:text-ink-100/80">
        {reached ? (
          "🎉 حصلت على توصيل مجاني!"
        ) : (
          <>
            أضف <span className="ltr-nums font-semibold">{remaining.toLocaleString("en-US")}</span> دج أخرى للحصول على
            توصيل مجاني
          </>
        )}
      </p>
      <div className="h-1.5 overflow-hidden rounded-full bg-ink-100 dark:bg-ink-800">
        <div
          className={`h-full rounded-full transition-all duration-500 ${reached ? "bg-success-600" : "bg-gold-600"}`}
          style={{ width: `${percent}%` }}
        />
      </div>
    </div>
  );
}
