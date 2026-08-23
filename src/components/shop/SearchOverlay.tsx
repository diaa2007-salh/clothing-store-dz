"use client";

// src/components/shop/SearchOverlay.tsx
//
// شاشة كاملة على كل الأحجام (بلا حركة دخول متعمَّدة) — البحث يحتاج فتحًا فوريًا
// بلا انتظار انيميشن قبل أن يبدأ الزبون بالكتابة.

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Loader2, Search, X } from "lucide-react";

interface SearchResult {
  slug: string;
  name: string;
  price: number;
  imageUrl: string | null;
}

export function SearchOverlay({ onClose }: { onClose: () => void }) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  useEffect(() => {
    const term = query.trim();
    if (term.length < 2) {
      setResults([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    // Debounce بسيط بـ setTimeout — استعمال وحيد لا يستدعي مكتبة خارجية
    const id = setTimeout(() => {
      fetch(`/api/search?q=${encodeURIComponent(term)}`)
        .then((res) => res.json())
        .then((data) => setResults(data?.results ?? []))
        .catch(() => setResults([]))
        .finally(() => setLoading(false));
    }, 300);
    return () => clearTimeout(id);
  }, [query]);

  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-paper dark:bg-ink-950">
      <div className="flex items-center gap-3 border-b border-ink-100 px-4 py-3 dark:border-ink-700">
        <Search className="size-5 shrink-0 text-ink-600 dark:text-ink-100/60" />
        <input
          ref={inputRef}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="ابحث عن منتج..."
          className="flex-1 bg-transparent text-base outline-none placeholder:text-ink-600/50 dark:text-ink-50"
        />
        <button onClick={onClose} aria-label="إغلاق البحث" className="shrink-0 text-ink-600 dark:text-ink-100/70">
          <X className="size-5" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto p-4">
        {loading && (
          <div className="flex justify-center py-10">
            <Loader2 className="size-5 animate-spin text-ink-600" />
          </div>
        )}

        {!loading && query.trim().length >= 2 && results.length === 0 && (
          <p className="py-10 text-center text-sm text-ink-600 dark:text-ink-100/60">
            لا توجد نتائج لـ &quot;{query}&quot;
          </p>
        )}

        <ul className="space-y-1">
          {results.map((r) => (
            <li key={r.slug}>
              <Link
                href={`/product/${r.slug}`}
                onClick={onClose}
                className="flex items-center gap-3 rounded-xl p-2 hover:bg-ink-50 dark:hover:bg-ink-800"
              >
                {r.imageUrl ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={r.imageUrl} alt="" className="size-14 shrink-0 rounded-lg object-cover" />
                ) : (
                  <div className="size-14 shrink-0 rounded-lg bg-ink-100 dark:bg-ink-800" />
                )}
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium text-ink-900 dark:text-ink-50">{r.name}</p>
                  <p className="ltr-nums text-sm text-ink-600 dark:text-ink-100/60">
                    {r.price.toLocaleString("en-US")} دج
                  </p>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
