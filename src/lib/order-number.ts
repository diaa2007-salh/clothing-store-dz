// src/lib/order-number.ts
//
// مُبسَّط عمدًا: طابع زمني + لاحقة عشوائية (بدون SELECT COUNT مسبق) لتفادي أي
// تعارض عند وصول طلبين في نفس اللحظة بالضبط. مُستعمل من نقطتين: إنشاء الطلب
// العادي (api/orders/route.ts) وتحويل طلب مخفي إلى طلب حقيقي بعد المراجعة
// (admin/shadow-orders/actions.ts) — من هنا فصله لملف مشترك بدل تكراره.

export function generateOrderNumber(): string {
  const t = Date.now().toString(36).toUpperCase();
  const r = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `ORD-${t}-${r}`;
}
