// src/components/admin/SimpleBarChart.tsx
//
// رسم بياني SVG يدوي بسيط — لا حاجة لمكتبة رسوم بيانية كاملة لعرض "بار" يومي
// بسلسلتين فقط. إن احتجتم لاحقًا رسومًا أكثر تعقيدًا (تفاعلية، تكبير...) فربما
// يستحق الأمر عندها إضافة مكتبة مثل recharts.

export interface ChartPoint {
  label: string;
  orders: number;
  shadowOrders: number;
}

export function SimpleBarChart({ data }: { data: ChartPoint[] }) {
  const max = Math.max(1, ...data.map((d) => Math.max(d.orders, d.shadowOrders)));
  const barGroupWidth = 100 / data.length;

  return (
    <div>
      <svg viewBox="0 0 100 40" preserveAspectRatio="none" className="h-40 w-full overflow-visible">
        {data.map((d, i) => {
          const x = i * barGroupWidth;
          const orderHeight = (d.orders / max) * 36;
          const shadowHeight = (d.shadowOrders / max) * 36;
          const barWidth = barGroupWidth * 0.32;
          return (
            <g key={i}>
              <rect
                x={x + barGroupWidth * 0.12}
                y={38 - orderHeight}
                width={barWidth}
                height={orderHeight}
                className="fill-ink-800 dark:fill-gold-600"
                rx={0.5}
              />
              <rect
                x={x + barGroupWidth * 0.52}
                y={38 - shadowHeight}
                width={barWidth}
                height={shadowHeight}
                className="fill-error-600/70"
                rx={0.5}
              />
            </g>
          );
        })}
        <line x1="0" y1="38" x2="100" y2="38" strokeWidth="0.3" className="stroke-ink-200 dark:stroke-ink-700" />
      </svg>

      <div className="mt-1 flex justify-between text-[10px] text-ink-600 dark:text-ink-100/50">
        <span>{data[0]?.label}</span>
        <span>{data[data.length - 1]?.label}</span>
      </div>

      <div className="mt-2 flex items-center gap-4 text-xs text-ink-600 dark:text-ink-100/60">
        <span className="flex items-center gap-1.5">
          <span className="size-2.5 rounded-full bg-ink-800 dark:bg-gold-600" /> طلبات مقبولة
        </span>
        <span className="flex items-center gap-1.5">
          <span className="size-2.5 rounded-full bg-error-600/70" /> طلبات مخفية
        </span>
      </div>
    </div>
  );
}
