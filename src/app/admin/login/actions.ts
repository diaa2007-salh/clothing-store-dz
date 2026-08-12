"use server";

// src/app/admin/login/actions.ts

import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { verifyPassword, createSession } from "@/lib/auth";

export interface LoginState {
  error?: string;
}

export async function loginAction(_prevState: LoginState, formData: FormData): Promise<LoginState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");
  const next = String(formData.get("next") ?? "/admin/orders");

  if (!email || !password) {
    return { error: "الرجاء إدخال البريد الإلكتروني وكلمة المرور" };
  }

  const user = await prisma.user.findUnique({ where: { email } });

  // نفس رسالة الخطأ سواء كان البريد غير مسجَّل أو كانت كلمة المرور خاطئة —
  // لا داعي لتسريب أي بريد مسجَّل فعليًا لمن يجرّب عناوين عشوائية
  if (!user || !user.isActive || !(await verifyPassword(password, user.password))) {
    return { error: "بيانات الدخول غير صحيحة" };
  }

  await createSession({ userId: user.id, role: user.role });
  redirect(next.startsWith("/admin") ? next : "/admin/orders");
}
