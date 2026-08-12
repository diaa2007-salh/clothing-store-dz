// src/components/ui/Pagination.tsx
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";

export function Pagination({
  page,
  totalPages,
  basePath,
  currentParams,
}: {
  page: number;
  totalPages: number;
  basePath: string;
  currentParams?: Record<string, string | undefined>;
}) {
  if (totalPages <= 1) return null;

  function hrefForPage(targetPage: number) {
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(currentParams ?? {})) {
      if (value) params.set(key, value);
    }
    params.set("page", String(targetPage));
    return `${basePath}?${params.toString()}`;
  }

  const prevPage = Math.max(1, page - 1);
  const nextPage = Math.min(totalPages, page + 1);

  return (
    <div className="flex items-center justify-center gap-3 pt-2">
      {/* في RTL يشير الرمز نحو اليمين للصفحة السابقة (اتجاه القراءة معكوس) */}
      <Link
        href={hrefForPage(prevPage)}
        aria-disabled={page <= 1}
        tabIndex={page <= 1 ? -1 : undefined}
        className={`flex size-8 items-center justify-center rounded-lg border border-ink-100 dark:border-ink-700 ${
          page <= 1 ? "pointer-events-none opacity-40" : "hover:bg-ink-50 dark:hover:bg-ink-800"
        }`}
      >
        <ChevronRight className="size-4" />
      </Link>

      <span className="ltr-nums text-sm text-ink-600 dark:text-ink-100/70">
        {page} / {totalPages}
      </span>

      <Link
        href={hrefForPage(nextPage)}
        aria-disabled={page >= totalPages}
        tabIndex={page >= totalPages ? -1 : undefined}
        className={`flex size-8 items-center justify-center rounded-lg border border-ink-100 dark:border-ink-700 ${
          page >= totalPages ? "pointer-events-none opacity-40" : "hover:bg-ink-50 dark:hover:bg-ink-800"
        }`}
      >
        <ChevronLeft className="size-4" />
      </Link>
    </div>
  );
}
