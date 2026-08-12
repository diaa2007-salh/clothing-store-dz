// src/lib/settings.ts
//
// صف وحيد بمعرّف ثابت (id=1) — لا حاجة لجدول Key/Value لإعداد واحد حاليًا.
// getStoreSettings() "ذاتي الإصلاح": لو لم يُشغَّل seed.ts بعد (أو أُضيف هذا
// الجدول لمشروع قائم فعلاً) يُنشئ الصف بالقيم الافتراضية بدل رمي خطأ.

import { prisma } from "@/lib/prisma";

const SETTINGS_ID = 1;

export async function getStoreSettings() {
  return prisma.storeSettings.upsert({
    where: { id: SETTINGS_ID },
    update: {},
    create: { id: SETTINGS_ID },
  });
}

export async function isAntiFraudEnabled(): Promise<boolean> {
  try {
    const settings = await getStoreSettings();
    return settings.antiFraudEnabled;
  } catch (error) {
    // فشل قراءة الإعدادات (مثلاً: قاعدة بيانات غير متاحة لحظيًا) يجب ألا
    // يُعطّل الحماية من الاحتيال — الافتراض الآمن هو "مفعّل"
    console.error("[settings] فشل جلب الإعدادات، الافتراض: الحماية مفعّلة:", error);
    return true;
  }
}
