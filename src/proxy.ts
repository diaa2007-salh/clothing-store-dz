// src/proxy.ts
//
// بديل middleware.ts في Next.js 16 (الاسم والدالة المُصدَّرة تغيّرا معًا).
// يبقى "خفيفًا" عمدًا: يتحقق فقط من وجود جلسة موقَّعة بشكل صحيح ويُعيد التوجيه
// لتسجيل الدخول إن غابت. فحص الصلاحية الفعلي (isActive بقاعدة البيانات، role)
// يبقى في src/app/admin/layout.tsx — proxy.ts ليس المكان المناسب لاستعلامات
// قاعدة بيانات على كل طلب.

import { NextRequest, NextResponse } from "next/server";
import { SESSION_COOKIE_NAME, verifySessionToken } from "@/lib/session";

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (pathname === "/admin/login") {
    return NextResponse.next();
  }

  const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  const session = token ? await verifySessionToken(token) : null;

  if (!session) {
    const loginUrl = new URL("/admin/login", request.url);
    loginUrl.searchParams.set("next", pathname);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/admin/:path*"],
};
