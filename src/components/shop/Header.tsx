"use client";

// src/components/shop/Header.tsx
//
// لا "sticky" هنا بعد الآن — الحاوية اللاصقة الآن في (shop)/layout.tsx وتضم
// AnnouncementBar + Header معًا كوحدة واحدة (بدل حساب إزاحة top يدويًا).
// شريط رجالي/نسائي الثانوي على الجوال أُزيل: "التصنيفات" في MobileBottomNav
// تغطي هذا الدور الآن، فالجوال هنا فقط شعار + وضع داكن.

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { useTheme } from "next-themes";
import { Moon, Search, ShoppingBag, Sun } from "lucide-react";
import { useCartStore, selectCartCount } from "@/store/cart-store";
import { SearchOverlay } from "./SearchOverlay";

export function Header() {
  const pathname = usePathname();
  const cartCount = useCartStore(selectCartCount);
  const openCart = useCartStore((s) => s.openCart);
  const [showSearch, setShowSearch] = useState(false);

  return (
    <header className="border-b border-ink-100 bg-paper/90 backdrop-blur dark:border-ink-700 dark:bg-ink-950/90">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3.5">
        <Link href="/" className="font-[family-name:var(--font-display)] text-lg font-semibold text-ink-900 dark:text-ink-50">
          المتجر
        </Link>

        <nav className="hidden items-center gap-6 text-sm font-medium sm:flex">
          <Link href="/men" className={pathname.startsWith("/men") ? "text-ink-900 dark:text-gold-500" : "text-ink-600 dark:text-ink-100/70"}>
            رجالي
          </Link>
          <Link href="/women" className={pathname.startsWith("/women") ? "text-ink-900 dark:text-gold-500" : "text-ink-600 dark:text-ink-100/70"}>
            نسائي
          </Link>
        </nav>

        <div className="flex items-center gap-1.5">
          <button
            onClick={() => setShowSearch(true)}
            className="hidden size-9 items-center justify-center rounded-full text-ink-700 hover:bg-ink-50 dark:text-ink-100 dark:hover:bg-ink-800 sm:flex"
            aria-label="بحث"
          >
            <Search className="size-5" />
          </button>

          <ThemeToggle />

          {/* السلة مخفية هنا على الجوال — MobileBottomNav يغطيها بلا تكرار */}
          <button
            onClick={openCart}
            className="relative hidden size-9 items-center justify-center rounded-full text-ink-700 hover:bg-ink-50 dark:text-ink-100 dark:hover:bg-ink-800 sm:flex"
            aria-label="السلة"
          >
            <ShoppingBag className="size-5" />
            {cartCount > 0 && (
              <span className="ltr-nums absolute -top-0.5 -end-0.5 flex size-4 items-center justify-center rounded-full bg-gold-600 text-[10px] font-medium text-white">
                {cartCount > 9 ? "9+" : cartCount}
              </span>
            )}
          </button>
        </div>
      </div>

      {showSearch && <SearchOverlay onClose={() => setShowSearch(false)} />}
    </header>
  );
}

function ThemeToggle() {
  const { resolvedTheme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

  if (!mounted) return <div className="size-9" />;

  return (
    <button
      onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
      className="flex size-9 items-center justify-center rounded-full text-ink-700 hover:bg-ink-50 dark:text-ink-100 dark:hover:bg-ink-800"
      aria-label="تبديل الوضع الداكن"
    >
      {resolvedTheme === "dark" ? <Sun className="size-4.5" /> : <Moon className="size-4.5" />}
    </button>
  );
}
