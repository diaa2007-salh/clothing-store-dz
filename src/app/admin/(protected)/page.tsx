// src/app/admin/(protected)/page.tsx
import Link from "next/link";
import { AlertTriangle, PackageX, ShieldAlert, ShoppingBag, Wallet } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { SimpleBarChart, type ChartPoint } from "@/components/admin/SimpleBarChart";

const CHART_DAYS = 14;
const LOW_STOCK_THRESHOLD = 5;

export default async function AdminDashboardPage() {
  const since = new Date(Date.now() - CHART_DAYS * 24 * 60 * 60 * 1000);

  const [totalOrders, pendingShadowCount, revenue, lowStockCount, recentOrders, recentShadowOrders] =
    await Promise.all([
      prisma.order.count(),
      prisma.shadowOrder.count({ where: { status: "PENDING_REVIEW" } }),
      prisma.order.aggregate({
        where: { status: { notIn: ["CANCELLED", "RETURNED"] } },
        _sum: { totalAmount: true, deliveryFee: true },
      }),
      prisma.productVariant.count({ where: { stock: { lt: LOW_STOCK_THRESHOLD, gt: 0 } } }),
      prisma.order.findMany({ where: { createdAt: { gte: since } }, select: { createdAt: true } }),
      prisma.shadowOrder.findMany({ where: { createdAt: { gte: since } }, select: { createdAt: true } }),
    ]);

  const estimatedRevenue = Number(revenue._sum.totalAmount ?? 0) + Number(revenue._sum.deliveryFee ?? 0);
  const chartData = buildDailyChart(recentOrders, recentShadowOrders);

  return (
    <div className="space-y-6">
      <h1 className="font-[family-name:var(--font-display)] text-xl font-semibold text-ink-900 dark:text-ink-50">
        لوحة القيادة
      </h1>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard icon={ShoppingBag} label="إجمالي الطلبات" value={totalOrders.toLocaleString("en-US")} />
        <StatCard
          icon={ShieldAlert}
          label="طلبات مخفية بانتظار المراجعة"
          value={pendingShadowCount.toLocaleString("en-US")}
          tone={pendingShadowCount > 0 ? "warning" : "default"}
          href="/admin/shadow-orders"
        />
        <StatCard icon={Wallet} label="الإيرادات التقديرية" value={`${estimatedRevenue.toLocaleString("en-US")} دج`} />
        <StatCard
          icon={PackageX}
          label="مقاسات على وشك النفاد"
          value={lowStockCount.toLocaleString("en-US")}
          tone={lowStockCount > 0 ? "warning" : "default"}
          href="/admin/products"
        />
      </div>

      {pendingShadowCount > 0 && (
        <Link
          href="/admin/shadow-orders"
          className="flex items-center gap-3 rounded-2xl border border-error-600/30 bg-error-100 px-5 py-3.5 text-sm text-error-600 hover:bg-error-100/70 dark:border-error-600/40 dark:bg-error-600/10"
        >
          <AlertTriangle className="size-4 shrink-0" />
          يوجد {pendingShadowCount} طلب مخفي بانتظار المراجعة اليدوية —{" "}
          <span className="font-medium underline">راجعها الآن</span>
        </Link>
      )}

      <div className="rounded-2xl border border-ink-100 bg-white p-5 dark:border-ink-700 dark:bg-ink-900">
        <h2 className="mb-4 text-sm font-semibold text-ink-600 dark:text-ink-100/70">
          الطلبات المقبولة مقابل المخفية — آخر {CHART_DAYS} يومًا
        </h2>
        <SimpleBarChart data={chartData} />
      </div>
    </div>
  );
}

function StatCard({
  icon: Icon,
  label,
  value,
  tone = "default",
  href,
}: {
  icon: React.ComponentType<{ className?: string }>;
  label: string;
  value: string;
  tone?: "default" | "warning";
  href?: string;
}) {
  const content = (
    <div className="rounded-2xl border border-ink-100 bg-white p-4 transition-colors hover:border-ink-300 dark:border-ink-700 dark:bg-ink-900 dark:hover:border-ink-600">
      <div
        className={`mb-3 flex size-9 items-center justify-center rounded-full ${
          tone === "warning" ? "bg-error-100 text-error-600" : "bg-ink-50 text-ink-700 dark:bg-ink-800 dark:text-ink-100"
        }`}
      >
        <Icon className="size-4.5" />
      </div>
      <p className="ltr-nums text-xl font-semibold text-ink-900 dark:text-ink-50">{value}</p>
      <p className="mt-0.5 text-xs text-ink-600 dark:text-ink-100/60">{label}</p>
    </div>
  );

  return href ? <Link href={href}>{content}</Link> : content;
}

function buildDailyChart(orders: { createdAt: Date }[], shadowOrders: { createdAt: Date }[]): ChartPoint[] {
  const days: ChartPoint[] = [];
  for (let i = CHART_DAYS - 1; i >= 0; i--) {
    const date = new Date(Date.now() - i * 24 * 60 * 60 * 1000);
    const key = date.toISOString().slice(0, 10);
    days.push({
      label: date.toLocaleDateString("ar-DZ", { day: "numeric", month: "numeric" }),
      orders: orders.filter((o) => o.createdAt.toISOString().slice(0, 10) === key).length,
      shadowOrders: shadowOrders.filter((s) => s.createdAt.toISOString().slice(0, 10) === key).length,
    });
  }
  return days;
}
