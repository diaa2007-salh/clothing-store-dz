// lib/anti-fraud/phone.ts
//
// يوحّد أرقام الهاتف الجزائرية إلى صيغة واحدة قابلة للمقارنة، حتى لا يفلت
// نفس الرقم من كشف التكرار لمجرد اختلاف صيغة الإدخال (0551234567 مقابل
// +213551234567 مقابل 00213 551 234 567 ...إلخ).

/**
 * يطبّع رقم هاتف جزائري إلى صيغة "213XXXXXXXXX" (بدون +، بدون أصفار بادئة،
 * بدون مسافات/شرطات). هذه القيمة هي ما يُخزَّن في phoneNormalized للمقارنة.
 */
export function normalizeAlgerianPhone(rawPhone: string): string {
  let digits = rawPhone.replace(/\D/g, "");

  if (digits.startsWith("00213")) {
    digits = digits.slice(2); // 00213... -> 213...
  } else if (digits.startsWith("213")) {
    // بالفعل بالصيغة الدولية
  } else if (digits.startsWith("0")) {
    digits = "213" + digits.slice(1); // 0551234567 -> 213551234567
  } else {
    digits = "213" + digits;
  }

  return digits;
}

/**
 * يتحقق أن الرقم (بعد التطبيع) يطابق شكل رقم جوال جزائري صالح:
 * 213 + (5 أو 6 أو 7) + 8 أرقام = 12 رقمًا بعد كود الدولة.
 * ملاحظة: هذا فحص شكلي فقط (Regex)، وليس تحققًا فعليًا من وجود الرقم لدى المشغّل.
 */
export function isValidAlgerianMobile(normalizedPhone: string): boolean {
  return /^213[567]\d{8}$/.test(normalizedPhone);
}

/**
 * يعيد الرقم بصيغة معروضة للمستخدم/الإدارة: 05XX XX XX XX
 */
export function formatAlgerianPhoneForDisplay(normalizedPhone: string): string {
  const local = normalizedPhone.replace(/^213/, "0"); // 213551234567 -> 0551234567
  if (!/^0\d{9}$/.test(local)) return normalizedPhone; // fallback إن كانت الصيغة غير متوقعة
  return local.replace(/(\d{4})(\d{2})(\d{2})(\d{2})/, "$1 $2 $3 $4");
}
