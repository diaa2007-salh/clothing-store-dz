// src/components/admin/StatusBadge.tsx

export const ORDER_STATUS_LABELS: Record<string, string> = {
  PENDING: "قيد الانتظار",
  CONFIRMED: "مؤكَّد",
  PROCESSING: "قيد التحضير",
  SHIPPED: "تم الشحن",
  DELIVERED: "تم التسليم",
  CANCELLED: "ملغى",
  RETURNED: "مرتجَع",
};

export const SHADOW_STATUS_LABELS: Record<string, string> = {
  PENDING_REVIEW: "بانتظار المراجعة",
  CONFIRMED_FRAUD: "احتيال مؤكَّد",
  FALSE_POSITIVE: "طلب حقيقي (تصنيف خاطئ)",
  IGNORED: "متجاهَل",
};

export const REASON_LABELS: Record<string, string> = {
  DUPLICATE_PHONE: "تكرار الهاتف (7 أيام)",
  DUPLICATE_FINGERPRINT: "تكرار بصمة الجهاز (7 أيام)",
  VPN_OR_PROXY: "اتصال VPN / Proxy",
  DATACENTER_IP: "IP مركز بيانات",
  TOR_BROWSER: "متصفح Tor",
  HIGH_RISK_SCORE: "تراكم إشارات خطر",
  BLACKLISTED_PHONE: "هاتف بالقائمة السوداء",
  BLACKLISTED_DEVICE: "جهاز/IP بالقائمة السوداء",
  SUSPICIOUS_USER_AGENT: "متصفح/User-Agent مشبوه",
  MISSING_FINGERPRINT: "بلا بصمة جهاز",
  RATE_LIMIT_EXCEEDED: "تجاوز حد الطلبات بالدقيقة",
  OTHER: "سبب آخر",
};

const COLOR_CLASSES: Record<string, string> = {
  // محايد / انتظار
  neutral: "bg-ink-100 text-ink-700 dark:bg-ink-700/60 dark:text-ink-100",
  amber: "bg-amber-100 text-amber-700 dark:bg-amber-500/15 dark:text-amber-400",
  blue: "bg-blue-100 text-blue-700 dark:bg-blue-500/15 dark:text-blue-400",
  violet: "bg-violet-100 text-violet-700 dark:bg-violet-500/15 dark:text-violet-400",
  success: "bg-success-100 text-success-600 dark:bg-success-600/15",
  error: "bg-error-100 text-error-600 dark:bg-error-600/15",
};

const ORDER_STATUS_COLOR: Record<string, keyof typeof COLOR_CLASSES> = {
  PENDING: "amber",
  CONFIRMED: "blue",
  PROCESSING: "blue",
  SHIPPED: "violet",
  DELIVERED: "success",
  CANCELLED: "neutral",
  RETURNED: "error",
};

const SHADOW_STATUS_COLOR: Record<string, keyof typeof COLOR_CLASSES> = {
  PENDING_REVIEW: "amber",
  CONFIRMED_FRAUD: "error",
  FALSE_POSITIVE: "success",
  IGNORED: "neutral",
};

function Badge({ label, color }: { label: string; color: keyof typeof COLOR_CLASSES }) {
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium ${COLOR_CLASSES[color]}`}
    >
      {label}
    </span>
  );
}

export function OrderStatusBadge({ status }: { status: string }) {
  return (
    <Badge label={ORDER_STATUS_LABELS[status] ?? status} color={ORDER_STATUS_COLOR[status] ?? "neutral"} />
  );
}

export function ShadowStatusBadge({ status }: { status: string }) {
  return (
    <Badge
      label={SHADOW_STATUS_LABELS[status] ?? status}
      color={SHADOW_STATUS_COLOR[status] ?? "neutral"}
    />
  );
}

export function ReasonBadge({ reason }: { reason: string }) {
  return <Badge label={REASON_LABELS[reason] ?? reason} color="error" />;
}

export function RiskScoreBadge({ score }: { score: number }) {
  const color = score >= 50 ? "error" : score >= 25 ? "amber" : "success";
  return <Badge label={`${score}/100`} color={color} />;
}
