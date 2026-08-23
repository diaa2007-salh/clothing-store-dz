// src/lib/fingerprint/detect-headless.ts
//
// إشارة أساسية واحدة موثوقة نسبيًا: navigator.webdriver يضبطها المتصفح نفسه
// إلى true عند التحكم به عبر أداة أتمتة (Selenium/Puppeteer/Playwright غير
// المموَّهة). أدوات التخفي المتقدمة تُبطّل هذه الراية، لذا نضيف مؤشرين داعمين
// بسيطين لرفع الثقة قليلًا دون إدّعاء دقة كاملة — هذا الفحص يبقى إشارة مساعدة،
// وليس بديلًا عن حماية حقيقية (Rate limiting / CAPTCHA على مستوى الخادم).

export function detectHeadless(): boolean {
  if (typeof navigator === "undefined" || typeof window === "undefined") return false;

  if (navigator.webdriver === true) return true;

  // Chrome الحقيقي يضيف window.chrome حتى في نافذة عادية؛ غيابها مع User-Agent
  // يدّعي أنه Chrome مؤشر شائع في متصفحات Puppeteer/Playwright غير المموَّهة
  const claimsChrome = /Chrome\//.test(navigator.userAgent);
  const hasChromeObject = typeof (window as unknown as { chrome?: unknown }).chrome !== "undefined";
  if (claimsChrome && !hasChromeObject) return true;

  // متصفح بلا أي امتدادات/لغات مُعلَنة إطلاقًا نادر جدًا لدى مستخدم حقيقي
  if (Array.isArray(navigator.languages) && navigator.languages.length === 0) return true;

  return false;
}
