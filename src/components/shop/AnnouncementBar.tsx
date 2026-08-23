"use client";

// src/components/shop/AnnouncementBar.tsx
//
// جزء من الحزمة اللاصقة العلوية (انظر الاستعمال في (shop)/layout.tsx حيث
// يُغلَّف مع Header داخل نفس الحاوية sticky، بدل حساب إزاحة top يدويًا).

import { useEffect, useState } from "react";
import { ANNOUNCEMENT_MESSAGES } from "@/lib/config/shop";

export function AnnouncementBar() {
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (ANNOUNCEMENT_MESSAGES.length <= 1) return;
    const id = setInterval(() => {
      setIndex((i) => (i + 1) % ANNOUNCEMENT_MESSAGES.length);
    }, 3200);
    return () => clearInterval(id);
  }, []);

  if (ANNOUNCEMENT_MESSAGES.length === 0) return null;

  return (
    <div className="bg-ink-900 py-2 text-center text-xs font-medium text-white dark:bg-ink-950">
      {/* الجوال: رسالة واحدة تتبدّل (تحترم prefers-reduced-motion المُعرَّف عالميًا في globals.css) */}
      <div key={index} aria-live="polite" className="animate-announcement sm:hidden">
        {ANNOUNCEMENT_MESSAGES[index]}
      </div>
      {/* الحاسوب: كل الرسائل معًا، بلا حاجة للتبديل */}
      <div className="hidden items-center justify-center gap-3 sm:flex">
        {ANNOUNCEMENT_MESSAGES.map((msg, i) => (
          <span key={msg} className="flex items-center gap-3">
            {i > 0 && <span className="text-white/30">|</span>}
            {msg}
          </span>
        ))}
      </div>
    </div>
  );
}
