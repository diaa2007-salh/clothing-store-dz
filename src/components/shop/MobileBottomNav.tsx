"use client";

// src/components/shop/MobileBottomNav.tsx
//
// يحل محل شريط رجالي/نسائي الثانوي القديم في Header على الجوال — أربعة إجراءات
// أساسية دائمًا في متناول الإبهام. مخفي في md فما فوق (Header الكامل يكفي هناك)
// ومخفي في /checkout تحديدًا لتقليل تشتيت الزبون أثناء الدفع (سلوك مقصود، وليس
// حماية مسار /admin — تلك خارج مجموعة (shop) أصلًا فلا تُعرض هذه المكوّنة هناك إطلاقًا).

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Home, LayoutGrid, Search, ShoppingBag, X } from "lucide-react";
import { useCartStore, selectCartCount } from "@/store/cart-store";
import { SearchOverlay } from "./SearchOverlay";

export function MobileBottomNav() {
  const pathname = usePathname();
  const cartCount = useCartStore(selectCartCount);
  const openCart = useCartStore((s) => s.openCart);
  const [showCategories, setShowCategories] = useState(false);
  const [showSearch, setShowSearch] = useState(false);

  if (pathname === "/checkout") return null;

  return (
    <>
      <nav
        className="fixed inset-x-0 bottom-0 z-40 flex items-stretch border-t border-ink-100 bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur dark:border-ink-700 dark:bg-ink-900/95 md:hidden"
        aria-label="تنقّل سريع"
      >
        <NavLink href="/" icon={Home} label="الرئيسية" active={pathname === "/"} />

        <button
          onClick={() => setShowCategories(true)}
          className="flex flex-1 flex-col items-center gap-1 py-2.5 text-ink-600 dark:text-ink-100/70"
        >
          <LayoutGrid className="size-5" />
          <span className="text-[11px] font-medium">التصنيفات</span>
        </button>

        <button
          onClick={() => setShowSearch(true)}
          className="flex flex-1 flex-col items-center gap-1 py-2.5 text-ink-600 dark:text-ink-100/70"
        >
          <Search className="size-5" />
          <span className="text-[11px] font-medium">بحث</span>
        </button>

        <button
          onClick={openCart}
          className="flex flex-1 flex-col items-center gap-1 py-2.5 text-ink-600 dark:text-ink-100/70"
        >
          <span className="relative">
            <ShoppingBag className="size-5" />
            {cartCount > 0 && (
              <span className="ltr-nums absolute -top-1 -end-2 flex size-4 items-center justify-center rounded-full bg-gold-600 text-[10px] font-medium text-white">
                {cartCount > 9 ? "9+" : cartCount}
              </span>
            )}
          </span>
          <span className="text-[11px] font-medium">السلة</span>
        </button>
      </nav>

      {showCategories && (
        <div className="fixed inset-0 z-50 md:hidden">
          <button aria-label="إغلاق" onClick={() => setShowCategories(false)} className="absolute inset-0 bg-ink-950/40" />
          <div className="absolute inset-x-0 bottom-0 rounded-t-2xl bg-white p-5 pb-[calc(env(safe-area-inset-bottom)+1.25rem)] dark:bg-ink-900">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-[family-name:var(--font-display)] text-lg font-semibold text-ink-900 dark:text-ink-50">
                التصنيفات
              </h2>
              <button onClick={() => setShowCategories(false)} aria-label="إغلاق">
                <X className="size-5 text-ink-600 dark:text-ink-100/70" />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <Link
                href="/men"
                onClick={() => setShowCategories(false)}
                className="rounded-xl bg-ink-50 px-4 py-6 text-center font-medium text-ink-900 dark:bg-ink-800 dark:text-ink-50"
              >
                رجالي
              </Link>
              <Link
                href="/women"
                onClick={() => setShowCategories(false)}
                className="rounded-xl bg-ink-50 px-4 py-6 text-center font-medium text-ink-900 dark:bg-ink-800 dark:text-ink-50"
              >
                نسائي
              </Link>
            </div>
          </div>
        </div>
      )}

      {showSearch && <SearchOverlay onClose={() => setShowSearch(false)} />}
    </>
  );
}

function NavLink({
  href,
  icon: Icon,
  label,
  active,
}: {
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  active: boolean;
}) {
  return (
    <Link
      href={href}
      className={`flex flex-1 flex-col items-center gap-1 py-2.5 ${
        active ? "text-ink-900 dark:text-gold-500" : "text-ink-600 dark:text-ink-100/70"
      }`}
    >
      <Icon className="size-5" />
      <span className="text-[11px] font-medium">{label}</span>
    </Link>
  );
}
