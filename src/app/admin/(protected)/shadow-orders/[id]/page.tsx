// src/app/admin/shadow-orders/[id]/page.tsx
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight, Fingerprint, Globe, MapPin, Phone, User } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { ReasonBadge, RiskScoreBadge, ShadowStatusBadge } from "@/components/admin/StatusBadge";
import { ReviewForm } from "./ReviewForm";

export default async function ShadowOrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const shadowOrder = await prisma.shadowOrder.findUnique({
    where: { id },
    include: {
      wilaya: true,
      commune: true,
      reviewedBy: true,
      items: { include: { product: true, variant: true } },
    },
  });

  if (!shadowOrder) notFound();

  const fingerprintEntries =
    shadowOrder.fingerprintData && typeof shadowOrder.fingerprintData === "object"
      ? Object.entries(shadowOrder.fingerprintData as Record<string, unknown>)
      : [];

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <div className="flex flex-wrap items-center gap-3">
        <Link
          href="/admin/shadow-orders"
          className="flex size-8 items-center justify-center rounded-lg border border-ink-100 hover:bg-ink-50 dark:border-ink-700 dark:hover:bg-ink-800"
        >
          <ArrowRight className="size-4" />
        </Link>
        <h1 className="font-[family-name:var(--font-display)] text-xl font-semibold text-ink-900 dark:text-ink-50">
          {shadowOrder.firstName} {shadowOrder.lastName}
        </h1>
        <RiskScoreBadge score={shadowOrder.riskScore} />
        <ShadowStatusBadge status={shadowOrder.status} />
      </div>

      {/* أسباب التصنيف — أهم معلومة بالصفحة لصنع قرار سريع */}
      <div className="rounded-2xl border border-error-600/30 bg-error-100 p-5 dark:border-error-600/40 dark:bg-error-600/10">
        <h2 className="mb-2 text-sm font-semibold text-error-600">لماذا اعتُبر هذا الطلب مشبوهًا</h2>
        <div className="mb-3 flex flex-wrap gap-1.5">
          {shadowOrder.reasons.map((r) => (
            <ReasonBadge key={r} reason={r} />
          ))}
        </div>
        {shadowOrder.reasonDetails && (
          <p className="text-sm text-ink-800 dark:text-ink-100">{shadowOrder.reasonDetails}</p>
        )}
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        {/* بيانات الزبون */}
        <div className="space-y-3 rounded-2xl border border-ink-100 bg-white p-5 dark:border-ink-700 dark:bg-ink-900">
          <h2 className="text-sm font-semibold text-ink-600 dark:text-ink-100/70">بيانات الزبون المُدخَلة</h2>
          <dl className="space-y-2.5 text-sm">
            <div className="flex items-start gap-2">
              <User className="mt-0.5 size-4 shrink-0 text-ink-600/60" />
              <span className="text-ink-900 dark:text-ink-50">
                {shadowOrder.firstName} {shadowOrder.lastName}
              </span>
            </div>
            <div className="flex items-start gap-2">
              <Phone className="mt-0.5 size-4 shrink-0 text-ink-600/60" />
              <span className="ltr-nums text-ink-900 dark:text-ink-50">{shadowOrder.phone}</span>
            </div>
            <div className="flex items-start gap-2">
              <MapPin className="mt-0.5 size-4 shrink-0 text-ink-600/60" />
              <span className="text-ink-900 dark:text-ink-50">
                {shadowOrder.wilaya && shadowOrder.commune
                  ? `${shadowOrder.wilaya.name} — ${shadowOrder.commune.name}`
                  : "لم تُحدَّد (طلب وصل بدون بيانات موقع صالحة)"}
              </span>
            </div>
          </dl>

          {shadowOrder.items.length > 0 && (
            <div className="border-t border-ink-100 pt-3 dark:border-ink-700">
              <p className="mb-1.5 text-xs font-medium text-ink-600 dark:text-ink-100/60">المنتجات المطلوبة</p>
              <ul className="space-y-1 text-sm text-ink-900 dark:text-ink-50">
                {shadowOrder.items.map((item) => (
                  <li key={item.id} className="flex justify-between">
                    <span>
                      {item.product.name}
                      {item.variant && (item.variant.size || item.variant.color) && (
                        <span className="text-ink-600 dark:text-ink-100/60">
                          {" "}
                          ({[item.variant.size, item.variant.color].filter(Boolean).join(" · ")})
                        </span>
                      )}
                    </span>
                    <span className="ltr-nums">× {item.quantity}</span>
                  </li>
                ))}
              </ul>
              <p className="mt-2 text-sm font-medium text-ink-900 dark:text-ink-50 ltr-nums">
                المجموع: {Number(shadowOrder.totalAmount).toLocaleString("en-US")} دج
              </p>
            </div>
          )}
        </div>

        {/* إشارات الجهاز والشبكة */}
        <div className="space-y-3 rounded-2xl border border-ink-100 bg-white p-5 dark:border-ink-700 dark:bg-ink-900">
          <h2 className="flex items-center gap-2 text-sm font-semibold text-ink-600 dark:text-ink-100/70">
            <Globe className="size-4" /> الشبكة والجهاز
          </h2>
          <dl className="space-y-2 text-sm">
            <Row label="عنوان IP" value={shadowOrder.ipAddress ?? "—"} mono />
            <Row label="بلد الـ IP" value={shadowOrder.ipCountry ?? "غير معروف"} />
            <Row
              label="VPN / Proxy"
              value={shadowOrder.isVpnOrProxy ? "نعم" : shadowOrder.isVpnOrProxy === false ? "لا" : "غير مفحوص"}
            />
            <Row
              label="IP مركز بيانات"
              value={shadowOrder.isDatacenterIp ? "نعم" : shadowOrder.isDatacenterIp === false ? "لا" : "غير مفحوص"}
            />
            <Row label="خصائص المتصفح" value={shadowOrder.browserFlags.join("، ") || "لا شيء"} />
          </dl>

          <div className="border-t border-ink-100 pt-3 dark:border-ink-700">
            <p className="mb-1.5 flex items-center gap-1.5 text-xs font-medium text-ink-600 dark:text-ink-100/60">
              <Fingerprint className="size-3.5" /> بصمة الجهاز
            </p>
            <p className="break-all rounded-lg bg-ink-50 px-2.5 py-1.5 font-mono text-xs text-ink-800 dark:bg-ink-800 dark:text-ink-100">
              {shadowOrder.deviceFingerprint ?? "غير متوفرة"}
            </p>
            {fingerprintEntries.length > 0 && (
              <dl className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1 text-xs text-ink-700 dark:text-ink-100/70">
                {fingerprintEntries.map(([key, value]) => (
                  <div key={key} className="contents">
                    <dt className="text-ink-600 dark:text-ink-100/50">{key}</dt>
                    <dd className="ltr-nums truncate">{String(value)}</dd>
                  </div>
                ))}
              </dl>
            )}
          </div>

          {shadowOrder.userAgent && (
            <div className="border-t border-ink-100 pt-3 dark:border-ink-700">
              <p className="mb-1 text-xs font-medium text-ink-600 dark:text-ink-100/60">User-Agent</p>
              <p className="break-all text-xs text-ink-700 dark:text-ink-100/70">{shadowOrder.userAgent}</p>
            </div>
          )}
        </div>
      </div>

      {/* سجل مراجعة سابق، إن وُجد */}
      {shadowOrder.reviewedBy && (
        <div className="rounded-2xl border border-ink-100 bg-ink-50 p-4 text-sm dark:border-ink-700 dark:bg-ink-800/60">
          راجعه <span className="font-medium">{shadowOrder.reviewedBy.name}</span> بتاريخ{" "}
          {shadowOrder.reviewedAt?.toLocaleString("ar-DZ")}
          {shadowOrder.reviewNotes && (
            <>
              {" "}
              — <span className="text-ink-600 dark:text-ink-100/70">{shadowOrder.reviewNotes}</span>
            </>
          )}
        </div>
      )}

      {/* نموذج المراجعة */}
      <div className="rounded-2xl border border-ink-100 bg-white p-5 dark:border-ink-700 dark:bg-ink-900">
        <h2 className="mb-4 text-sm font-semibold text-ink-600 dark:text-ink-100/70">
          {shadowOrder.status === "PENDING_REVIEW" ? "اتخاذ قرار" : "تعديل القرار"}
        </h2>
        <ReviewForm shadowOrderId={shadowOrder.id} hasFingerprint={Boolean(shadowOrder.deviceFingerprint)} />
      </div>
    </div>
  );
}

function Row({ label, value, mono }: { label: string; value: string; mono?: boolean }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <dt className="text-ink-600 dark:text-ink-100/60">{label}</dt>
      <dd className={`text-ink-900 dark:text-ink-50 ${mono ? "font-mono ltr-nums" : ""}`}>{value}</dd>
    </div>
  );
}
