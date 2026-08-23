// src/components/shop/ReviewsSection.tsx
//
// عرض بصري بحت — لا يوجد نموذج Review في schema.prisma بعد. البيانات أدناه
// توضيحية فقط لمعاينة التصميم. لا تنشروها كتقييمات حقيقية: قيّموا هذا كأولوية
// منفصلة (نموذج Review + جمع فعلي من الزبائن + مراجعة إدارية) قبل الإطلاق —
// انظر "التالي" في OVERHAUL-README.md.

import { BadgeCheck, Star } from "lucide-react";

export interface Review {
  id: string;
  name: string;
  wilaya?: string;
  rating: 1 | 2 | 3 | 4 | 5;
  comment: string;
  hasPhoto?: boolean;
  verified?: boolean;
}

const SAMPLE_REVIEWS: Review[] = [
  {
    id: "1",
    name: "أمينة ب.",
    wilaya: "الجزائر",
    rating: 5,
    comment: "جودة القماش ممتازة والتوصيل كان سريعًا جدًا، تعامل احترافي.",
    hasPhoto: true,
    verified: true,
  },
  {
    id: "2",
    name: "يوسف ك.",
    wilaya: "وهران",
    rating: 5,
    comment: "المقاس مطابق تمامًا للوصف، سأطلب مرة أخرى بكل تأكيد.",
    verified: true,
  },
  {
    id: "3",
    name: "سارة م.",
    wilaya: "قسنطينة",
    rating: 4,
    comment: "المنتج جميل، فقط التوصيل تأخر يومًا عن الموعد لكن التعويض كان جيدًا.",
    hasPhoto: true,
    verified: true,
  },
];

export function ReviewsSection({ reviews = SAMPLE_REVIEWS }: { reviews?: Review[] }) {
  const average = reviews.length ? (reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length).toFixed(1) : "0";

  return (
    <section className="mx-auto max-w-5xl px-4 py-10">
      <div className="mb-6">
        <h2 className="font-[family-name:var(--font-display)] text-xl font-semibold text-ink-900 dark:text-ink-50">
          آراء زبائننا
        </h2>
        <div className="mt-1 flex items-center gap-2">
          <StarRow rating={Math.round(Number(average))} />
          <span className="ltr-nums text-sm text-ink-600 dark:text-ink-100/60">
            {average} من 5 · {reviews.length} تقييم
          </span>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {reviews.map((r) => (
          <div key={r.id} className="rounded-2xl border border-ink-100 bg-white p-5 dark:border-ink-700 dark:bg-ink-900">
            <div className="mb-2 flex items-center justify-between">
              <StarRow rating={r.rating} />
              {r.verified && (
                <span className="flex items-center gap-1 text-xs text-success-600">
                  <BadgeCheck className="size-3.5" /> عملية شراء موثّقة
                </span>
              )}
            </div>
            <p className="text-sm leading-relaxed text-ink-800 dark:text-ink-100/90">{r.comment}</p>
            {r.hasPhoto && <div aria-hidden className="mt-3 size-16 rounded-lg bg-ink-100 dark:bg-ink-800" />}
            <p className="mt-3 text-xs font-medium text-ink-600 dark:text-ink-100/60">
              {r.name}
              {r.wilaya && ` · ${r.wilaya}`}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}

function StarRow({ rating }: { rating: number }) {
  return (
    <div className="flex items-center gap-0.5">
      {Array.from({ length: 5 }).map((_, i) => (
        <Star key={i} className={`size-3.5 ${i < rating ? "fill-gold-500 text-gold-500" : "text-ink-200 dark:text-ink-700"}`} />
      ))}
    </div>
  );
}
