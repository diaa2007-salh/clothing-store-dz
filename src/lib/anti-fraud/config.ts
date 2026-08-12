// lib/anti-fraud/config.ts
//
// كل عتبات وأوزان محرك مكافحة الاحتيال مجمّعة هنا عمدًا في ملف واحد، حتى يمكن
// ضبطها دون البحث في الكود. يمكن نقلها لاحقًا إلى جدول "Settings" في قاعدة
// البيانات إن احتجتم لتعديلها من لوحة الإدارة مباشرة بدل إعادة النشر (Deploy).

export const ANTI_FRAUD_CONFIG = {
  /** نافذة فحص التكرار: 168 ساعة = 7 أيام (حسب المواصفات) */
  DUPLICATE_WINDOW_HOURS: 168,

  /** إن تجاوز مجموع درجة الخطورة هذه العتبة، يتحوّل الطلب إلى ShadowOrder */
  RISK_SCORE_THRESHOLD: 50,

  /**
   * أوزان كل إشارة خطر (من 100). صُممت كنظام تسجيل نقاط تراكمي بدل قواعد
   * صارمة (if/else) لأن إشارة واحدة معزولة (مثال: طلب سابق بنفس الهاتف) لا
   * تعني بالضرورة احتيالًا — زبون حقيقي قد يطلب مرتين في أسبوع. الحظر يحدث
   * فقط عند تراكم عدة إشارات معًا، أو عند سبب "قاطع" (انظر HARD_BLOCK_REASONS).
   */
  WEIGHTS: {
    DUPLICATE_PHONE: 40,
    DUPLICATE_FINGERPRINT: 35,
    VPN_OR_PROXY: 30,
    DATACENTER_IP: 35,
    TOR_BROWSER: 45,
    SUSPICIOUS_USER_AGENT: 15,
    MISSING_FINGERPRINT: 20,
    /** Incognito/Brave وحدهما إشارة ضعيفة جدًا — كثير من الزبائن الحقيقيين يستعملونهما للخصوصية فقط */
    INCOGNITO_OR_BRAVE: 8,
    /** وزن أعلى نسبيًا: زبون حقيقي لا يرسل 6 طلبات خلال دقيقة من نفس الـ IP عمليًا */
    RATE_LIMIT_EXCEEDED: 55,
  } as const,

  /** نافذة محدِّد المعدّل على مستوى الـ IP لنقطة إنشاء الطلب (انظر lib/rate-limit.ts) */
  RATE_LIMIT_WINDOW_MS: 60_000,
  RATE_LIMIT_MAX_REQUESTS: 5,

  /** عدد الطلبات (Order أو ShadowOrder) المسموح به من نفس الهاتف/البصمة داخل
   * النافذة الزمنية قبل اعتبار الطلب الجديد "تكرارًا" */
  MAX_ORDERS_PER_PHONE_IN_WINDOW: 1,
  MAX_ORDERS_PER_FINGERPRINT_IN_WINDOW: 1,

  /** درجة قصوى تُفرض تلقائيًا (بغض النظر عن باقي الإشارات) عند وجود سبب قاطع */
  HARD_BLOCK_SCORE: 100,
} as const;
