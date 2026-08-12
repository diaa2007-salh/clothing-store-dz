// src/app/admin/shadow-orders/page.tsx
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import {
  ShadowStatusBadge,
  ReasonBadge,
  RiskScoreBadge,
  SHADOW_STATUS_LABELS,
} from "@/components/admin/StatusBadge";
import { Pagination } from "@/components/ui/Pagination";

const PAGE_SIZE = 20;

export default async function ShadowOrdersPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; q?: string; page?: string }>;
}) {
  const { status, q, page: pageParam } = await searchParams;
  // الافتراضي: "بانتظار المراجعة" فقط، حتى لا يغرق المُراجِع بكل السجلات
  // التاريخية المُقفَلة سابقًا. تمرير status=ALL يعرض الكل.
  const effectiveStatus = status ?? "PENDING_REVIEW";
  const page = Math.max(1, Number(pageParam) || 1);

  const where: Record<string, unknown> = {};
  if (effectiveStatus !== "ALL") where.status = effectiveStatus;
  if (q) {
    where.OR = [
      { firstName: { contains: q, mode: "insensitive" } },
      { lastName: { contains: q, mode: "insensitive" } },
      { phone: { contains: q } },
    ];
  }

  const [shadowOrders, total, pendingCount] = await Promise.all([
    prisma.shadowOrder.findMany({
      where,
      orderBy: [{ riskScore: "desc" }, { createdAt: "desc" }],
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
    prisma.shadowOrder.count({ where }),
    prisma.shadowOrder.count({ where: { status: "PENDING_REVIEW" } }),
  ]);

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-[family-name:var(--font-display)] text-xl font-semibold text-ink-900 dark:text-ink-50">
            الطلبات المخفية <span className="text-ink-600 dark:text-ink-100/60 ltr-nums">({total})</span>
          </h1>
          <p className="mt-0.5 text-sm text-ink-600 dark:text-ink-100/60">
            <span className="ltr-nums font-medium text-error-600">{pendingCount}</span> بانتظار المراجعة
            الآن — مرتَّبة تلقائيًا حسب درجة الخطورة (الأعلى أولًا)
          </p>
        </div>
      </div>

      <form className="flex flex-wrap gap-2" method="get">
        <input
          type="text"
          name="q"
          defaultValue={q}
          placeholder="بحث بالاسم أو الهاتف..."
          className="min-w-56 flex-1 rounded-xl border border-ink-100 bg-white px-3.5 py-2 text-sm outline-none focus:ring-2 focus:ring-gold-500 dark:border-ink-700 dark:bg-ink-900"
        />
        <select
          name="status"
          defaultValue={effectiveStatus}
          className="rounded-xl border border-ink-100 bg-white px-3.5 py-2 text-sm outline-none focus:ring-2 focus:ring-gold-500 dark:border-ink-700 dark:bg-ink-900"
        >
          {Object.entries(SHADOW_STATUS_LABELS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
          <option value="ALL">كل الحالات</option>
        </select>
        <button
          type="submit"
          className="rounded-xl bg-ink-800 px-4 py-2 text-sm font-medium text-white hover:bg-ink-700 dark:bg-gold-600 dark:text-ink-950"
        >
          تصفية
        </button>
      </form>

      <div className="overflow-x-auto rounded-2xl border border-ink-100 bg-white dark:border-ink-700 dark:bg-ink-900">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-ink-100 text-xs text-ink-600 dark:border-ink-700 dark:text-ink-100/60">
              <th className="px-4 py-3 text-start font-medium">الزبون</th>
              <th className="px-4 py-3 text-start font-medium">الهاتف</th>
              <th className="px-4 py-3 text-start font-medium">الخطورة</th>
              <th className="px-4 py-3 text-start font-medium">الأسباب</th>
              <th className="px-4 py-3 text-start font-medium">الحالة</th>
              <th className="px-4 py-3 text-start font-medium">التاريخ</th>
            </tr>
          </thead>
          <tbody>
            {shadowOrders.map((so) => (
              <tr
                key={so.id}
                className="border-b border-ink-100 last:border-0 hover:bg-ink-50 dark:border-ink-700 dark:hover:bg-ink-800/60"
              >
                <td className="px-4 py-3">
                  <Link
                    href={`/admin/shadow-orders/${so.id}`}
                    className="font-medium text-ink-800 hover:underline dark:text-gold-500"
                  >
                    {so.firstName} {so.lastName}
                  </Link>
                </td>
                <td className="px-4 py-3 ltr-nums text-ink-700 dark:text-ink-100/80">{so.phone}</td>
                <td className="px-4 py-3">
                  <RiskScoreBadge score={so.riskScore} />
                </td>
                <td className="px-4 py-3">
                  <div className="flex flex-wrap gap-1">
                    {so.reasons.slice(0, 2).map((r) => (
                      <ReasonBadge key={r} reason={r} />
                    ))}
                    {so.reasons.length > 2 && (
                      <span className="self-center text-xs text-ink-600 dark:text-ink-100/60 ltr-nums">
                        +{so.reasons.length - 2}
                      </span>
                    )}
                  </div>
                </td>
                <td className="px-4 py-3">
                  <ShadowStatusBadge status={so.status} />
                </td>
                <td className="px-4 py-3 text-ink-600 dark:text-ink-100/60">
                  {so.createdAt.toLocaleDateString("ar-DZ")}
                </td>
              </tr>
            ))}

            {shadowOrders.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-10 text-center text-ink-600 dark:text-ink-100/60">
                  لا توجد طلبات مخفية مطابقة — الوضع سليم ✓
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <Pagination
        page={page}
        totalPages={totalPages}
        basePath="/admin/shadow-orders"
        currentParams={{ status: effectiveStatus, q }}
      />
    </div>
  );
}
