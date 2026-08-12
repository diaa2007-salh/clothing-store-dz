"use client";

// src/components/admin/AdminNav.tsx

import Link from "next/link";
import { usePathname } from "next/navigation";
import { LayoutDashboard, LayoutList, LogOut, Settings, Shirt, ShieldAlert, Tags } from "lucide-react";
import { logoutAction } from "@/app/admin/actions";

export function AdminNav({
  userName,
  role,
  pendingShadowCount,
}: {
  userName: string;
  role: "ADMIN" | "STAFF";
  pendingShadowCount: number;
}) {
  const pathname = usePathname();

  const links = [
    { href: "/admin", label: "لوحة القيادة", icon: LayoutDashboard, exact: true },
    { href: "/admin/orders", label: "الطلبات", icon: LayoutList },
    { href: "/admin/shadow-orders", label: "الطلبات المخفية", icon: ShieldAlert, badge: pendingShadowCount },
    // إدارة الكتالوج والإعدادات تتطلب ADMIN (انظر actions.ts) — لا داعي لعرض روابط تؤدي لخطأ صلاحية لموظف STAFF
    ...(role === "ADMIN"
      ? [
          { href: "/admin/products", label: "المنتجات", icon: Shirt },
          { href: "/admin/categories", label: "الفئات", icon: Tags },
          { href: "/admin/settings", label: "الإعدادات", icon: Settings },
        ]
      : []),
  ];

  return (
    <aside className="flex w-60 shrink-0 flex-col border-e border-ink-100 bg-white dark:border-ink-700 dark:bg-ink-900">
      <div className="border-b border-ink-100 p-5 dark:border-ink-700">
        <p className="font-[family-name:var(--font-display)] text-lg font-semibold text-ink-900 dark:text-ink-50">
          لوحة التحكم
        </p>
        <p className="mt-0.5 text-xs text-ink-600 dark:text-ink-100/60">{userName}</p>
      </div>

      <nav className="flex-1 space-y-1 p-3">
        {links.map((link) => {
          const isActive = link.exact ? pathname === link.href : pathname.startsWith(link.href);
          const Icon = link.icon;
          return (
            <Link
              key={link.href}
              href={link.href}
              className={`flex items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors ${
                isActive
                  ? "bg-ink-800 text-white dark:bg-gold-600 dark:text-ink-950"
                  : "text-ink-700 hover:bg-ink-50 dark:text-ink-100 dark:hover:bg-ink-800"
              }`}
            >
              <Icon className="size-4" />
              <span className="flex-1">{link.label}</span>
              {Boolean(link.badge) && (
                <span
                  className={`flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-xs font-semibold ltr-nums ${
                    isActive
                      ? "bg-white/20 text-white dark:bg-ink-950/20 dark:text-ink-950"
                      : "bg-error-100 text-error-600"
                  }`}
                >
                  {link.badge}
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      <form action={logoutAction} className="border-t border-ink-100 p-3 dark:border-ink-700">
        <button
          type="submit"
          className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-sm font-medium text-ink-600 transition-colors hover:bg-ink-50 hover:text-error-600 dark:text-ink-100/70 dark:hover:bg-ink-800"
        >
          <LogOut className="size-4" />
          تسجيل الخروج
        </button>
      </form>
    </aside>
  );
}
