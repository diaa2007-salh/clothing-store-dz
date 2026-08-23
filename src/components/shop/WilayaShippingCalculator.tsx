"use client";

// src/components/shop/WilayaShippingCalculator.tsx
//
// يعيد استعمال /api/shipping-rate الموجود عندكم بالفعل — بلا أي منطق جديد على
// الخادم. لا نعرض أي تقدير "مدة توصيل" لكل ولاية لأن لا بيانات حقيقية لذلك في
// المخطط الحالي — عدّلوا هذا لاحقًا إن جمعتم تلك البيانات فعليًا من شركة التوصيل.

import { useState } from "react";
import { Loader2, Truck } from "lucide-react";
import wilayas from "@/lib/data/algeria-wilayas.json";

interface Rate {
  homeFee: number;
  deskFee: number;
  isDeskAvailable: boolean;
}

export function WilayaShippingCalculator() {
  const [wilayaId, setWilayaId] = useState<number | "">("");
  const [rate, setRate] = useState<Rate | null>(null);
  const [loading, setLoading] = useState(false);

  function handleChange(id: number) {
    setWilayaId(id);
    setRate(null);
    setLoading(true);
    fetch(`/api/shipping-rate?wilayaId=${id}`)
      .then((res) => res.json())
      .then((data) => {
        if (data?.success) {
          setRate({ homeFee: data.homeFee, deskFee: data.deskFee, isDeskAvailable: data.isDeskAvailable });
        }
      })
      .finally(() => setLoading(false));
  }

  return (
    <section className="mx-auto max-w-2xl rounded-2xl border border-ink-100 bg-white p-6 dark:border-ink-700 dark:bg-ink-900">
      <div className="mb-4 flex items-center gap-2">
        <Truck className="size-5 text-gold-600" />
        <h2 className="font-[family-name:var(--font-display)] text-lg font-semibold text-ink-900 dark:text-ink-50">
          احسب تكلفة التوصيل لولايتك
        </h2>
      </div>

      <select
        value={wilayaId}
        onChange={(e) => handleChange(Number(e.target.value))}
        className="w-full rounded-xl border border-ink-100 bg-white px-4 py-2.5 text-sm outline-none focus:ring-2 focus:ring-gold-500 dark:border-ink-700 dark:bg-ink-950 dark:text-ink-50"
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

      {loading && (
        <div className="mt-4 flex items-center justify-center gap-2 text-sm text-ink-600 dark:text-ink-100/60">
          <Loader2 className="size-4 animate-spin" /> جارٍ الحساب...
        </div>
      )}

      {rate && !loading && (
        <div className="mt-4 grid grid-cols-2 gap-3">
          <div className="rounded-xl bg-ink-50 p-4 text-center dark:bg-ink-800">
            <p className="text-xs text-ink-600 dark:text-ink-100/60">توصيل للمنزل</p>
            <p className="ltr-nums mt-1 text-lg font-semibold text-ink-900 dark:text-ink-50">
              {rate.homeFee.toLocaleString("en-US")} دج
            </p>
          </div>
          <div className="rounded-xl bg-ink-50 p-4 text-center dark:bg-ink-800">
            <p className="text-xs text-ink-600 dark:text-ink-100/60">توصيل لمكتب استلام</p>
            <p className="ltr-nums mt-1 text-lg font-semibold text-ink-900 dark:text-ink-50">
              {rate.isDeskAvailable ? `${rate.deskFee.toLocaleString("en-US")} دج` : "غير متوفر"}
            </p>
          </div>
        </div>
      )}
    </section>
  );
}
