// src/lib/slugify.ts
//
// أسماء المنتجات/الفئات عربية غالبًا، ومكتبات "slugify" المعتادة مصمَّمة
// للنصوص اللاتينية — تطبيقها على نص عربي بحت ينتج سلسلة فارغة، وليس تحويلاً
// صوتيًا معقولاً (transliteration حقيقي يحتاج مكتبة متخصصة بحد ذاتها). الحل
// العملي المعتمد هنا: تطبيع أي نص لاتيني يُدخله الأدمن يدويًا، والسقوط
// لمعرّف عشوائي قصير فقط عند غياب أي نص لاتيني صالح — بدل فشل الإنشاء بالكامل.

export function slugify(input: string): string {
  const base = input
    .toString()
    .trim()
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "") // إزالة علامات التشكيل اللاتينية (é → e)
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");

  if (base.length < 2) {
    return randomSlug();
  }

  return base;
}

export function randomSlug(): string {
  return `item-${Math.random().toString(36).slice(2, 8)}`;
}

export function withRandomSuffix(base: string): string {
  return `${base}-${Math.random().toString(36).slice(2, 6)}`;
}
