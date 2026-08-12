// src/lib/rate-limit.ts
//
// نسخة مُحدَّثة للنشر على Vercel: الحل السابق (خريطة في الذاكرة) يعمل بمثيل
// خادم واحد فقط، وعلى Vercel كل طلب قد يذهب لمثيل Serverless مختلف بذاكرة
// منفصلة، فالحماية الفعلية كانت تصبح جزئية. هذا الملف يستعمل Upstash Redis
// (يعمل بشكل صحيح ومركزي عبر كل المثيلات) إن كانت متغيّرات البيئة مضبوطة،
// ويتراجع تلقائيًا للنسخة في الذاكرة محليًا في التطوير بدونها.
//
// نفس التوقيع (isRateLimited) في الحالتين — route.ts لا يحتاج أي تعديل.
//
// الإعداد على Vercel: أنشئوا قاعدة Upstash Redis من تبويب Storage بلوحة
// Vercel (تكامل مباشر)، فتُضاف UPSTASH_REDIS_REST_URL و UPSTASH_REDIS_REST_TOKEN
// تلقائيًا لمتغيّرات البيئة — لا حاجة لنسخهما يدويًا عادةً.

import { Redis } from "@upstash/redis";
import { Ratelimit } from "@upstash/ratelimit";

const upstashConfigured = Boolean(
  process.env.UPSTASH_REDIS_REST_URL && process.env.UPSTASH_REDIS_REST_TOKEN
);

// كاش لمثيلات Ratelimit حسب (windowMs,max) — مكتبة Upstash تُنشئ المحدِّد مرة
// واحدة بإعداد ثابت، بخلاف النسخة اليدوية القديمة التي كانت تقبل إعدادًا مختلفًا بكل نداء
const limiters = new Map<string, Ratelimit>();

function getUpstashLimiter(windowMs: number, max: number): Ratelimit {
  const cacheKey = `${windowMs}:${max}`;
  const cached = limiters.get(cacheKey);
  if (cached) return cached;

  const limiter = new Ratelimit({
    redis: Redis.fromEnv(),
    limiter: Ratelimit.slidingWindow(max, `${Math.round(windowMs / 1000)} s`),
    analytics: false,
    prefix: "ratelimit",
  });
  limiters.set(cacheKey, limiter);
  return limiter;
}

// --- النسخة الاحتياطية في الذاكرة (تطوير محلي بلا Upstash) ---
interface Bucket {
  count: number;
  windowStart: number;
}
const memoryBuckets = new Map<string, Bucket>();
const MAX_TRACKED_KEYS = 50_000;

function isRateLimitedInMemory(key: string, windowMs: number, max: number): boolean {
  const now = Date.now();
  const bucket = memoryBuckets.get(key);

  if (!bucket || now - bucket.windowStart > windowMs) {
    memoryBuckets.set(key, { count: 1, windowStart: now });
    if (memoryBuckets.size > MAX_TRACKED_KEYS) pruneStaleBuckets(windowMs);
    return false;
  }

  bucket.count += 1;
  return bucket.count > max;
}

function pruneStaleBuckets(windowMs: number) {
  const cutoff = Date.now() - windowMs * 5;
  for (const [key, bucket] of memoryBuckets) {
    if (bucket.windowStart < cutoff) memoryBuckets.delete(key);
  }
}

// --- الواجهة العامة الموحَّدة ---
export async function isRateLimited(
  key: string,
  options: { windowMs?: number; max?: number } = {}
): Promise<boolean> {
  const windowMs = options.windowMs ?? 60_000;
  const max = options.max ?? 5;

  if (upstashConfigured) {
    try {
      const { success } = await getUpstashLimiter(windowMs, max).limit(key);
      return !success;
    } catch (error) {
      // فشل الاتصال بـ Upstash لا يجب أن يمنع الطلبات — نتراجع للذاكرة المحلية
      // لهذا الطلب تحديدًا بدل رفض/قبول الجميع بالخطأ
      console.error("[rate-limit] فشل الاتصال بـ Upstash، تراجع مؤقت للذاكرة المحلية:", error);
      return isRateLimitedInMemory(key, windowMs, max);
    }
  }

  return isRateLimitedInMemory(key, windowMs, max);
}
