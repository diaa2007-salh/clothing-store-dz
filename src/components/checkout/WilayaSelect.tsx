"use client";

// src/components/checkout/WilayaSelect.tsx
//
// الـ 58 ولاية مضمَّنة مباشرة في حزمة صفحة الـ Checkout (~1.3 كيلوبايت
// مضغوطة) — بلا أي طلب شبكي، بلا مؤشر تحميل. المصدر: src/lib/data/algeria-wilayas.json
// (نفس الملف الذي يستعمله prisma/seed.ts، لضمان تطابق المعرّفات مع قاعدة البيانات).

import wilayas from "@/lib/data/algeria-wilayas.json";
import { fieldControlClass, fieldErrorControlClass } from "@/components/ui/form-field";

interface WilayaSelectProps {
  id: string;
  value: number | "";
  onChange: (wilayaId: number) => void;
  hasError?: boolean;
}

export function WilayaSelect({ id, value, onChange, hasError }: WilayaSelectProps) {
  return (
    <select
      id={id}
      value={value}
      onChange={(e) => onChange(Number(e.target.value))}
      className={`${fieldControlClass} ${hasError ? fieldErrorControlClass : ""}`}
      aria-invalid={hasError || undefined}
    >
      <option value="" disabled>
        اختر الولاية
      </option>
      {wilayas.map((w) => (
        <option key={w.id} value={w.id}>
          {w.code} — {w.name}
        </option>
      ))}
    </select>
  );
}
