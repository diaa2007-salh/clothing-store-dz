// src/lib/session.ts
//
// منطق توقيع/التحقق من الجلسة (JWT) فقط — بلا أي اعتماد على next/headers أو
// Prisma عمدًا، حتى يكون قابلاً للاستيراد من src/proxy.ts (سياق مختلف عن
// مكوّنات/أفعال الخادم العادية) بأمان. lib/auth.ts يبني فوق هذا الملف ويضيف
// قراءة الكوكيز الفعلية والاستعلام عن قاعدة البيانات.

import { SignJWT, jwtVerify } from "jose";
import type { Role } from "@/generated/prisma/client";

export const SESSION_COOKIE_NAME = "admin_session";
const SESSION_DURATION = "7d";
export const SESSION_MAX_AGE_SECONDS = 60 * 60 * 24 * 7; // 7 أيام، يطابق SESSION_DURATION

function getSecretKey(): Uint8Array {
  const secret = process.env.AUTH_SECRET;
  if (!secret || secret.length < 16) {
    throw new Error(
      "AUTH_SECRET غير مضبوط أو قصير جدًا — اضبطه في .env بسلسلة عشوائية طويلة"
    );
  }
  return new TextEncoder().encode(secret);
}

export interface SessionPayload {
  userId: string;
  role: Role;
}

export async function createSessionToken(payload: SessionPayload): Promise<string> {
  return new SignJWT({ userId: payload.userId, role: payload.role })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(SESSION_DURATION)
    .sign(getSecretKey());
}

export async function verifySessionToken(token: string): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getSecretKey());
    if (typeof payload.userId !== "string" || typeof payload.role !== "string") return null;
    return { userId: payload.userId, role: payload.role as Role };
  } catch {
    return null; // توقيع غير صالح أو منتهي الصلاحية
  }
}
