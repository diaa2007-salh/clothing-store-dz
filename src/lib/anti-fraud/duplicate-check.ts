// lib/anti-fraud/duplicate-check.ts
//
// يفحص تكرار رقم الهاتف أو بصمة الجهاز خلال نافذة DUPLICATE_WINDOW_HOURS.
// يبحث في جدولي Order و ShadowOrder معًا: زبون سبق أن أُرسل طلبه لمراجعة يدوية
// (ShadowOrder) ثم حاول مجددًا بنفس الرقم يجب أن يُحتسب أيضًا كتكرار.

import { prisma } from "@/lib/prisma";
import { ANTI_FRAUD_CONFIG } from "./config";

export interface DuplicateCheckResult {
  phoneCount: number;
  fingerprintCount: number;
}

export async function checkDuplicates(
  phoneNormalized: string,
  fingerprint: string | undefined
): Promise<DuplicateCheckResult> {
  const windowStart = new Date(
    Date.now() - ANTI_FRAUD_CONFIG.DUPLICATE_WINDOW_HOURS * 60 * 60 * 1000
  );

  const [phoneInOrders, phoneInShadowOrders, fingerprintInOrders, fingerprintInShadowOrders] =
    await Promise.all([
      prisma.order.count({
        where: { phoneNormalized, createdAt: { gte: windowStart } },
      }),
      prisma.shadowOrder.count({
        where: { phoneNormalized, createdAt: { gte: windowStart } },
      }),
      fingerprint
        ? prisma.order.count({
            where: { deviceFingerprint: fingerprint, createdAt: { gte: windowStart } },
          })
        : Promise.resolve(0),
      fingerprint
        ? prisma.shadowOrder.count({
            where: { deviceFingerprint: fingerprint, createdAt: { gte: windowStart } },
          })
        : Promise.resolve(0),
    ]);

  return {
    phoneCount: phoneInOrders + phoneInShadowOrders,
    fingerprintCount: fingerprintInOrders + fingerprintInShadowOrders,
  };
}

/** فحص سريع: هل الهاتف أو البصمة أو الـ IP ضمن القائمة السوداء الدائمة؟ */
export async function checkBlacklist(params: {
  phoneNormalized: string;
  fingerprint?: string;
  ipAddress?: string;
}): Promise<{ isBlacklistedPhone: boolean; isBlacklistedDevice: boolean }> {
  const values = [params.phoneNormalized, params.fingerprint, params.ipAddress].filter(
    (v): v is string => Boolean(v)
  );

  if (values.length === 0) {
    return { isBlacklistedPhone: false, isBlacklistedDevice: false };
  }

  const entries = await prisma.blacklistEntry.findMany({
    where: { value: { in: values } },
    select: { type: true, value: true },
  });

  return {
    isBlacklistedPhone: entries.some(
      (e) => e.type === "PHONE" && e.value === params.phoneNormalized
    ),
    isBlacklistedDevice: entries.some(
      (e) =>
        (e.type === "DEVICE_FINGERPRINT" && e.value === params.fingerprint) ||
        (e.type === "IP_ADDRESS" && e.value === params.ipAddress)
    ),
  };
}
