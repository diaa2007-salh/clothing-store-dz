// src/app/admin/orders/[id]/page.tsx
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, MapPin, Phone, ShieldCheck, User } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { OrderStatusBadge } from "@/components/admin/StatusBadge";
import { StatusUpdateForm } from "./StatusUpdateForm";

export default async function OrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const order = await prisma.order.findUnique({
    where: { id },
    include: {
      wilaya: true,
      commune: true,
      processedBy: true,
      items: { include: { product: true, variant: true } },
    },
  });

  if (!order) notFound();

  const grandTotal = Number(order.totalAmount) + Number(order.deliveryFee);

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Link
            href="/admin/orders"
            className="flex size-8 items-center justify-center rounded-lg border border-ink-100 hover:bg-ink-50 dark:border-ink-700 dark:hover:bg-ink-800"
          >
            <ArrowRight className="size-4" />
          </Link>
          <h1 className="font-[family-name:var(--font-display)] text-xl font-semibold text-ink-900 dark:text-ink-50 ltr-nums">
            {order.orderNumber}
          </h1>
          <OrderStatusBadge status={order.status} />
        </div>
        <StatusUpdateForm orderId={order.id} currentStatus={order.status} />
      </div>

      <div className="grid gap-5 md:grid-cols-3">
        {/* بيانات الزبون والتوصيل */}
        <div className="space-y-4 rounded-2xl border border-ink-100 bg-white p-5 dark:border-ink-700 dark:bg-ink-900 md:col-span-1">
          <h2 className="text-sm font-semibold text-ink-600 dark:text-ink-100/70">بيانات الزبون</h2>
          <dl className="space-y-3 text-sm">
            <div className="flex items-start gap-2">
              <User className="mt-0.5 size-4 shrink-0 text-ink-600/60" />
              <span className="text-ink-900 dark:text-ink-50">
                {order.firstName} {order.lastName}
              </span>
            </div>
            <div className="flex items-start gap-2">
              <Phone className="mt-0.5 size-4 shrink-0 text-ink-600/60" />
              <span className="ltr-nums text-ink-900 dark:text-ink-50">{order.phone}</span>
            </div>
            <div className="flex items-start gap-2">
              <MapPin className="mt-0.5 size-4 shrink-0 text-ink-600/60" />
              <div className="text-ink-900 dark:text-ink-50">
                <p>
                  {order.wilaya.name} — {order.commune.name}
                </p>
                {order.address && <p className="text-ink-600 dark:text-ink-100/60">{order.address}</p>}
              </div>
            </div>
          </dl>

          {order.notes && (
            <div className="border-t border-ink-100 pt-3 text-sm dark:border-ink-700">
              <p className="mb-1 text-xs font-medium text-ink-600 dark:text-ink-100/60">ملاحظات الزبون</p>
              <p className="text-ink-900 dark:text-ink-50">{order.notes}</p>
            </div>
          )}

          <div className="flex items-start gap-2 border-t border-ink-100 pt-3 text-xs text-ink-600 dark:border-ink-700 dark:text-ink-100/60">
            <ShieldCheck className="mt-0.5 size-3.5 shrink-0" />
            <span>
              درجة الخطورة وقت القبول: <span className="ltr-nums font-medium">{order.riskScore}/100</span>
              {order.processedBy && (
                <>
                  {" "}
                  · عولج بواسطة {order.processedBy.name}
                </>
              )}
            </span>
          </div>
        </div>

        {/* المنتجات والمجموع */}
        <div className="space-y-4 rounded-2xl border border-ink-100 bg-white p-5 dark:border-ink-700 dark:bg-ink-900 md:col-span-2">
          <h2 className="text-sm font-semibold text-ink-600 dark:text-ink-100/70">المنتجات</h2>
          <ul className="divide-y divide-ink-100 dark:divide-ink-700">
            {order.items.map((item) => (
              <li key={item.id} className="flex items-center justify-between gap-3 py-3 text-sm">
                <div>
                  <p className="font-medium text-ink-900 dark:text-ink-50">{item.product.name}</p>
                  {item.variant && (item.variant.size || item.variant.color) && (
                    <p className="text-xs text-ink-600 dark:text-ink-100/60">
                      {[item.variant.size, item.variant.color].filter(Boolean).join(" · ")}
                    </p>
                  )}
                  <p className="text-xs text-ink-600 dark:text-ink-100/60 ltr-nums">
                    {item.quantity} × {Number(item.unitPrice).toLocaleString("en-US")} دج
                  </p>
                </div>
                <span className="ltr-nums font-medium text-ink-900 dark:text-ink-50">
                  {(item.quantity * Number(item.unitPrice)).toLocaleString("en-US")} دج
                </span>
              </li>
            ))}
          </ul>

          <div className="space-y-1.5 border-t border-dashed border-ink-100 pt-3 text-sm dark:border-ink-700">
            <div className="flex justify-between text-ink-600 dark:text-ink-100/70">
              <span>المجموع الفرعي</span>
              <span className="ltr-nums">{Number(order.totalAmount).toLocaleString("en-US")} دج</span>
            </div>
            <div className="flex justify-between text-ink-600 dark:text-ink-100/70">
              <span>التوصيل</span>
              <span className="ltr-nums">{Number(order.deliveryFee).toLocaleString("en-US")} دج</span>
            </div>
            <div className="flex justify-between text-base font-semibold text-ink-900 dark:text-ink-50">
              <span>الإجمالي</span>
              <span className="ltr-nums">{grandTotal.toLocaleString("en-US")} دج</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
