// src/lib/fingerprint/detect-tor.ts
//
// لا توجد راية "navigator.isTor" رسمية (خلافًا لـ Brave) — Tor مبني أصلًا على
// جعل كل مستخدميه متطابقين لمنع التتبع، لذا الكشف هنا احتمالي بجمع عدة مؤشرات
// موثّقة رسميًا من Tor Project نفسه، ولا يُفعَّل إلا عند توفر إشارتين فأكثر معًا
// لتقليل الإيجابيات الكاذبة (مستخدم عادي نافذته 1200×800 بالصدفة مثلاً):
//
// 1) "Letterboxing": Tor يبدأ بنافذة أبعادها من مضاعفات 200×100 بكسل تحديدًا
//    لمنع التمييز عبر حجم الشاشة. المصدر: support.torproject.org/tbb/maximized-torbrowser-window
// 2) المنطقة الزمنية تُفرض دائمًا كـ UTC بغض النظر عن موقع المستخدم الفعلي.
//    المصدر: blog.torproject.org (توثيق Tor Project نفسه، منذ 2007)
// 3) قائمة لغات محدودة جدًا (عادة en-US فقط) بغض النظر عن لغة النظام الفعلية.

export function detectTor(): boolean {
  if (typeof window === "undefined" || typeof navigator === "undefined") return false;

  let signals = 0;

  // 1) نافذة بأبعاد "معلّبة" (letterboxed) بمضاعفات 200×100
  const w = window.innerWidth;
  const h = window.innerHeight;
  if (w > 0 && h > 0 && w % 200 === 0 && h % 100 === 0) {
    signals++;
  }

  // 2) منطقة زمنية UTC قسرًا
  try {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    if (tz === "UTC" || new Date().getTimezoneOffset() === 0) {
      signals++;
    }
  } catch {
    // تجاهل — بيئات نادرة لا تدعم Intl بالكامل
  }

  // 3) قائمة لغات مقلَّصة عمدًا لعنصر واحد فقط
  if (Array.isArray(navigator.languages) && navigator.languages.length <= 1) {
    signals++;
  }

  // نطلب إشارتين على الأقل معًا؛ أي إشارة منفردة شائعة جدًا لدى مستخدمين عاديين
  return signals >= 2;
}
