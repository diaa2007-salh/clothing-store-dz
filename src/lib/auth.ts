// src/lib/auth.ts
//
// طبقة فوق session.ts مخصَّصة لمكوّنات/أفعال الخادم (Server Components و
// Server Actions) فقط — تقرأ الكوكيز الفعلية عبر next/headers وتستعلم عن
// قاعدة البيانات. "server-only" يمنع استيراد هذا الملف بالخطأ من مكوّن عميل.
//
// npm install jose bcryptjs server-only
// npm install --save-dev @types/bcryptjs

import "server-only";
import { cookies } from "next/headers";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import {
  createSessionToken,
  verifySessionToken,
  SESSION_COOKIE_NAME,
  SESSION_MAX_AGE_SECONDS,
  type SessionPayload,
} from "@/lib/session";

/** يُستدعى من Server Action تسجيل الدخول بعد التحقق من كلمة المرور */
export async function createSession(payload: SessionPayload): Promise<void> {
  const token = await createSessionToken(payload);
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_MAX_AGE_SECONDS,
  });
}

export async function destroySession(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE_NAME);
}

/**
 * الدالة الأساسية التي تستعملها الصفحات وServer Actions. تُعيد بيانات
 * المستخدم *الحالية من قاعدة البيانات* (وليس فقط ما كان في الـ JWT وقت
 * تسجيل الدخول)، حتى ينعكس تعطيل حساب (isActive=false) فورًا دون انتظار
 * انتهاء صلاحية الجلسة القديمة. كل Server Action مُعدِّلة تستدعيها بنفسها
 * (بدل الوثوق بأن proxy.ts تحقق من الأمر) لأن Server Actions قابلة للاستدعاء
 * كنقاط وصول مستقلة.
 */
export async function getCurrentAdminUser() {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;

  const session = await verifySessionToken(token);
  if (!session) return null;

  const user = await prisma.user.findUnique({ where: { id: session.userId } });
  if (!user || !user.isActive) return null;

  return user;
}

export async function verifyPassword(plain: string, hash: string): Promise<boolean> {
  return bcrypt.compare(plain, hash);
}

export async function hashPassword(plain: string): Promise<string> {
  return bcrypt.hash(plain, 12);
}
