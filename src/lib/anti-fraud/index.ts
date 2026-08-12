// lib/anti-fraud/index.ts
//
// نقطة الدخول الرئيسية لمحرك مكافحة الاحتيال. الدالة evaluateOrderRisk() هي
// كل ما تحتاجه واجهة الـ API الخاصة بإنشاء الطلبات: تُعطى بيانات الهاتف +
// الجهاز + الـ IP، وتُعيد قرارًا (ALLOW / SHADOW_BAN) مع الدرجة والأسباب.
//
// ⚠️ هذا الملف مقصود أن يبقى بلا أي معرفة بمحتوى السلة/الأسعار — فقط تقييم
// خطر. قرار "أين تُحفظ بيانات الطلب" (Order أو ShadowOrder) يبقى مسؤولية
// المستدعي (مثال: app/api/orders/route.ts) حتى يسهل اختبار المحرك بمعزل.

import { ShadowOrderReason } from "@/generated/prisma/client";
import { ANTI_FRAUD_CONFIG } from "./config";
import { normalizeAlgerianPhone } from "./phone";
import { checkDuplicates, checkBlacklist } from "./duplicate-check";
import { checkIpReputation } from "./ip-intelligence";
import type { FraudDecision, OrderRiskInput, RiskCheckResult } from "./types";
import type { DuplicateCheckResult } from "./duplicate-check";

export async function evaluateOrderRisk(input: OrderRiskInput): Promise<RiskCheckResult> {
  const phoneNormalized = normalizeAlgerianPhone(input.phone);
  const fingerprint = input.device.fingerprint?.trim() || undefined;

  // مفتاح إيقاف طارئ من /admin/settings (مثال: أثناء تشخيص إيجابيات كاذبة
  // كثيرة) — عند التعطيل نتجاوز كل استعلامات قاعدة البيانات أدناه بالكامل
  // بدل تشغيلها ثم تجاهل نتيجتها، فائدة أداء إضافية جانبية
  if (input.enabled === false) {
    return {
      decision: "ALLOW",
      riskScore: 0,
      reasons: [],
      reasonDetails: "محرك مكافحة الاحتيال معطَّل حاليًا من إعدادات المتجر",
      phoneNormalized,
      duplicatePhoneCount: 0,
      duplicateFingerprintCount: 0,
      ip: { isVpnOrProxy: false, isDatacenter: false, isTor: false },
    };
  }

  const [duplicates, blacklist, ipReputation] = await Promise.all([
    checkDuplicates(phoneNormalized, fingerprint),
    checkBlacklist({ phoneNormalized, fingerprint, ipAddress: input.ipAddress }),
    checkIpReputation(input.ipAddress),
  ]);

  const reasons: ShadowOrderReason[] = [];
  let score = 0;

  const addReason = (reason: ShadowOrderReason, weight: number) => {
    reasons.push(reason);
    score += weight;
  };

  // --- أسباب قاطعة: حظر فوري بغض النظر عن باقي الإشارات ---
  if (blacklist.isBlacklistedPhone) {
    addReason(ShadowOrderReason.BLACKLISTED_PHONE, ANTI_FRAUD_CONFIG.HARD_BLOCK_SCORE);
  }
  if (blacklist.isBlacklistedDevice) {
    addReason(ShadowOrderReason.BLACKLISTED_DEVICE, ANTI_FRAUD_CONFIG.HARD_BLOCK_SCORE);
  }

  // --- إشارات تراكمية (انظر شرح نظام التسجيل في config.ts) ---
  if (duplicates.phoneCount >= ANTI_FRAUD_CONFIG.MAX_ORDERS_PER_PHONE_IN_WINDOW) {
    addReason(ShadowOrderReason.DUPLICATE_PHONE, ANTI_FRAUD_CONFIG.WEIGHTS.DUPLICATE_PHONE);
  }

  if (
    fingerprint &&
    duplicates.fingerprintCount >= ANTI_FRAUD_CONFIG.MAX_ORDERS_PER_FINGERPRINT_IN_WINDOW
  ) {
    addReason(
      ShadowOrderReason.DUPLICATE_FINGERPRINT,
      ANTI_FRAUD_CONFIG.WEIGHTS.DUPLICATE_FINGERPRINT
    );
  }

  if (!fingerprint) {
    addReason(ShadowOrderReason.MISSING_FINGERPRINT, ANTI_FRAUD_CONFIG.WEIGHTS.MISSING_FINGERPRINT);
  }

  if (ipReputation.isVpnOrProxy) {
    addReason(ShadowOrderReason.VPN_OR_PROXY, ANTI_FRAUD_CONFIG.WEIGHTS.VPN_OR_PROXY);
  }

  if (ipReputation.isDatacenter) {
    addReason(ShadowOrderReason.DATACENTER_IP, ANTI_FRAUD_CONFIG.WEIGHTS.DATACENTER_IP);
  }

  if (ipReputation.isTor || input.device.isTor) {
    addReason(ShadowOrderReason.TOR_BROWSER, ANTI_FRAUD_CONFIG.WEIGHTS.TOR_BROWSER);
  }

  if (isSuspiciousUserAgent(input.device.userAgent) || input.device.isHeadless) {
    addReason(
      ShadowOrderReason.SUSPICIOUS_USER_AGENT,
      ANTI_FRAUD_CONFIG.WEIGHTS.SUSPICIOUS_USER_AGENT
    );
  }

  if (input.isRateLimited) {
    addReason(ShadowOrderReason.RATE_LIMIT_EXCEEDED, ANTI_FRAUD_CONFIG.WEIGHTS.RATE_LIMIT_EXCEEDED);
  }

  // Incognito/Brave وحدهما إشارة ضعيفة جدًا (خصوصية مشروعة لدى كثير من الزبائن) —
  // تُضاف للدرجة الإجمالية فقط، بدون تسجيلها كسبب حظر مستقل
  if (input.device.isIncognito || input.device.isBrave) {
    score += ANTI_FRAUD_CONFIG.WEIGHTS.INCOGNITO_OR_BRAVE;
  }

  score = Math.min(score, 100);
  const decision: FraudDecision =
    score >= ANTI_FRAUD_CONFIG.RISK_SCORE_THRESHOLD ? "SHADOW_BAN" : "ALLOW";

  // احتياطي نظري: لا يجب أن يحدث لأن الدرجة لا ترتفع بدون سبب مسجَّل، لكن نضمن
  // ألا يُحفظ ShadowOrder بدون سبب واحد على الأقل يراه المُراجِع
  if (decision === "SHADOW_BAN" && reasons.length === 0) {
    reasons.push(ShadowOrderReason.HIGH_RISK_SCORE);
  }

  return {
    decision,
    riskScore: score,
    reasons,
    reasonDetails: buildReasonDetails(reasons, duplicates),
    phoneNormalized,
    duplicatePhoneCount: duplicates.phoneCount,
    duplicateFingerprintCount: duplicates.fingerprintCount,
    ip: ipReputation,
  };
}

/** كشف مبدئي (Heuristic) لسكربتات الطلب الآلي — ليس بديلاً عن حماية Captcha/Rate-limit */
function isSuspiciousUserAgent(userAgent: string | undefined): boolean {
  if (!userAgent || userAgent.trim().length < 10) return true;

  const suspiciousPatterns = [
    /curl/i,
    /python-requests/i,
    /postmanruntime/i,
    /headlesschrome/i,
    /phantomjs/i,
    /selenium/i,
    /puppeteer/i,
    /playwright/i,
    /\bbot\b/i,
    /spider/i,
    /crawler/i,
    /scrapy/i,
    /^axios/i,
    /node-fetch/i,
  ];

  return suspiciousPatterns.some((pattern) => pattern.test(userAgent));
}

/** يبني شرحًا نصيًا مختصرًا بالعربية يُعرض للمُراجِع في لوحة الإدارة */
function buildReasonDetails(
  reasons: ShadowOrderReason[],
  duplicates: DuplicateCheckResult
): string {
  const parts: string[] = [];

  if (reasons.includes(ShadowOrderReason.BLACKLISTED_PHONE)) {
    parts.push("رقم الهاتف ضمن القائمة السوداء");
  }
  if (reasons.includes(ShadowOrderReason.BLACKLISTED_DEVICE)) {
    parts.push("الجهاز أو الـ IP ضمن القائمة السوداء");
  }
  if (reasons.includes(ShadowOrderReason.DUPLICATE_PHONE)) {
    parts.push(`نفس رقم الهاتف ظهر في ${duplicates.phoneCount} طلب خلال آخر 7 أيام`);
  }
  if (reasons.includes(ShadowOrderReason.DUPLICATE_FINGERPRINT)) {
    parts.push(`نفس بصمة الجهاز ظهرت في ${duplicates.fingerprintCount} طلب خلال آخر 7 أيام`);
  }
  if (reasons.includes(ShadowOrderReason.VPN_OR_PROXY)) {
    parts.push("الاتصال عبر VPN أو Proxy");
  }
  if (reasons.includes(ShadowOrderReason.DATACENTER_IP)) {
    parts.push("عنوان IP تابع لمركز بيانات، وليس مستخدمًا حقيقيًا");
  }
  if (reasons.includes(ShadowOrderReason.TOR_BROWSER)) {
    parts.push("الاتصال عبر شبكة Tor");
  }
  if (reasons.includes(ShadowOrderReason.SUSPICIOUS_USER_AGENT)) {
    parts.push("بصمة متصفح/User-Agent غير طبيعية (تشبه سكريبت آلي)");
  }
  if (reasons.includes(ShadowOrderReason.MISSING_FINGERPRINT)) {
    parts.push("الطلب وصل بدون بصمة جهاز");
  }
  if (reasons.includes(ShadowOrderReason.RATE_LIMIT_EXCEEDED)) {
    parts.push("عدد طلبات غير طبيعي من نفس الـ IP خلال دقيقة واحدة");
  }
  if (reasons.includes(ShadowOrderReason.HIGH_RISK_SCORE)) {
    parts.push("تراكم عدة إشارات خطر متوسطة معًا");
  }

  return parts.length > 0 ? parts.join(" • ") : "لا توجد أسباب مسجَّلة";
}

// إعادة تصدير الأدوات المساعدة الأكثر استعمالًا خارج هذا الملف (مثال: التحقق
// من صيغة رقم الهاتف في نموذج الـ Checkout قبل الإرسال)
export { normalizeAlgerianPhone, isValidAlgerianMobile } from "./phone";
export { ANTI_FRAUD_CONFIG } from "./config";
export type { DeviceSignals, OrderRiskInput, RiskCheckResult } from "./types";
