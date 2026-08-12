// lib/anti-fraud/types.ts

import type { ShadowOrderReason } from "@/generated/prisma/client";

/**
 * الإشارات القادمة من المتصفح. تُجمع في صفحة الـ Checkout عبر سكربت الواجهة
 * الأمامية (يُبنى في خطوة لاحقة عند بناء صفحات الواجهة)، وتُرسل مخفية مع الطلب.
 * كل الحقول اختيارية ما عدا fingerprint و userAgent، لأن بعض المتصفحات/الإضافات
 * قد تمنع جمع بعض الإشارات — يجب ألا يفشل الطلب فقط لأن إشارة واحدة ناقصة.
 */
export interface DeviceSignals {
  fingerprint: string; // معرف فريد من FingerprintJS أو مكافئ
  fingerprintData?: Record<string, unknown>; // تفاصيل خام: الشاشة، اللغة، المنطقة الزمنية...
  userAgent: string;
  isIncognito?: boolean;
  isBrave?: boolean;
  isTor?: boolean;
  isHeadless?: boolean; // متصفح آلي (Puppeteer/Playwright) بدل مستخدم حقيقي
  timezone?: string;
  language?: string;
}

export interface OrderRiskInput {
  phone: string; // رقم الهاتف كما أدخله الزبون (قبل التطبيع)
  ipAddress: string;
  device: DeviceSignals;
  /**
   * يحسبها المستدعي (route.ts) عبر lib/rate-limit.ts قبل استدعاء evaluateOrderRisk
   * — وليس هذا المحرك — لأن معدّل الطلبات مسألة HTTP/بنية تحتية، بينما هذا
   * المحرك يبقى مسؤولًا فقط عن "قرار الخطورة" النهائي بجمع كل الإشارات معًا.
   */
  isRateLimited?: boolean;
  /** مفتاح تفعيل/تعطيل من /admin/settings (StoreSettings.antiFraudEnabled).
   * افتراضيًا true (غير محدَّد = مفعَّل) حتى لا يُعطَّل الفحص صمتًا لو نسي
   * المستدعي تمرير القيمة. */
  enabled?: boolean;
}

export interface IpReputationResult {
  isVpnOrProxy: boolean;
  isDatacenter: boolean;
  isTor: boolean;
  country?: string;
  fraudScore?: number; // 0-100 من مزوّد خدمة سمعة الـ IP (إن توفّر)
  raw?: unknown; // الاستجابة الخام الكاملة، تُحفظ للمراجعة اليدوية لاحقًا
}

export type FraudDecision = "ALLOW" | "SHADOW_BAN";

export interface RiskCheckResult {
  decision: FraudDecision;
  riskScore: number; // 0-100
  reasons: ShadowOrderReason[];
  reasonDetails: string; // شرح نصي مختصر بالعربية يُعرض للمُراجِع في لوحة الإدارة
  phoneNormalized: string;
  duplicatePhoneCount: number;
  duplicateFingerprintCount: number;
  ip: IpReputationResult;
}
