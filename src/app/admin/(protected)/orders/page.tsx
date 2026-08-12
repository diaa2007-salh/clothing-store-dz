// src/app/admin/orders/page.tsx
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { OrderStatusBadge, ORDER_STATUS_LABELS } from "@/components/admin/StatusBadge";
import { Pagination } from "@/components/ui/Pagination";

const PAGE_SIZE = 20;

export default async function OrdersPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string; q?: string; page?: string }>;
}) {
  const { status, q, page: pageParam } = await searchParams;
  const page = Math.max(1, Number(pageParam) || 1);

  const where: Record<string, unknown> = {};
  if (status) where.status = status;
  if (q) {
    where.OR = [
      { firstName: { contains: q, mode: "insensitive" } },
      { lastName: { contains: q, mode: "insensitive" } },
      { phone: { contains: q } },
      { orderNumber: { contains: q, mode: "insensitive" } },
    ];
  }

  const [orders, total] = await Promise.all([
    prisma.order.findMany({
      where,
      include: { wilaya: true, commune: true },
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
    prisma.order.count({ where }),
  ]);

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-[family-name:var(--font-display)] text-xl font-semibold text-ink-900 dark:text-ink-50">
          الطلبات <span className="text-ink-600 dark:text-ink-100/60 ltr-nums">({total})</span>
        </h1>
      </div>

      <form className="flex flex-wrap gap-2" method="get">
        <input
          type="text"
          name="q"
          defaultValue={q}
          placeholder="بحث بالاسم، الهاتف، أو رقم الطلب..."
          className="min-w-56 flex-1 rounded-xl border border-ink-100 bg-white px-3.5 py-2 text-sm outline-none focus:ring-2 focus:ring-gold-500 dark:border-ink-700 dark:bg-ink-900"
        />
        <select
          name="status"
          defaultValue={status ?? ""}
          className="rounded-xl border border-ink-100 bg-white px-3.5 py-2 text-sm outline-none focus:ring-2 focus:ring-gold-500 dark:border-ink-700 dark:bg-ink-900"
        >
          <option value="">كل الحالات</option>
          {Object.entries(ORDER_STATUS_LABELS).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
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
            <tr className="border-b border-ink-100 text-start text-xs text-ink-600 dark:border-ink-700 dark:text-ink-100/60">
              <th className="px-4 py-3 text-start font-medium">رقم الطلب</th>
              <th className="px-4 py-3 text-start font-medium">الزبون</th>
              <th className="px-4 py-3 text-start font-medium">الهاتف</th>
              <th className="px-4 py-3 text-start font-medium">الولاية</th>
              <th className="px-4 py-3 text-start font-medium">المجموع</th>
              <th className="px-4 py-3 text-start font-medium">الحالة</th>
              <th className="px-4 py-3 text-start font-medium">التاريخ</th>
            </tr>
          </thead>
          <tbody>
            {orders.map((order) => (
              <tr
                key={order.id}
                className="border-b border-ink-100 last:border-0 hover:bg-ink-50 dark:border-ink-700 dark:hover:bg-ink-800/60"
              >
                <td className="px-4 py-3">
                  <Link
                    href={`/admin/orders/${order.id}`}
                    className="font-medium text-ink-800 hover:underline dark:text-gold-500 ltr-nums"
                  >
                    {order.orderNumber}
                  </Link>
                </td>
                <td className="px-4 py-3 text-ink-900 dark:text-ink-50">
                  {order.firstName} {order.lastName}
                </td>
                <td className="px-4 py-3 ltr-nums text-ink-700 dark:text-ink-100/80">{order.phone}</td>
                <td className="px-4 py-3 text-ink-700 dark:text-ink-100/80">
                  {order.wilaya.name} · {order.commune.name}
                </td>
                <td className="px-4 py-3 ltr-nums text-ink-900 dark:text-ink-50">
                  {Number(order.totalAmount).toLocaleString("en-US")} دج
                </td>
                <td className="px-4 py-3">
                  <OrderStatusBadge status={order.status} />
                </td>
                <td className="px-4 py-3 text-ink-600 dark:text-ink-100/60">
                  {order.createdAt.toLocaleDateString("ar-DZ")}
                </td>
              </tr>
            ))}

            {orders.length === 0 && (
              <tr>
                <td colSpan={7} className="px-4 py-10 text-center text-ink-600 dark:text-ink-100/60">
                  لا توجد طلبات مطابقة
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <Pagination page={page} totalPages={totalPages} basePath="/admin/orders" currentParams={{ status, q }} />
    </div>
  );
}
