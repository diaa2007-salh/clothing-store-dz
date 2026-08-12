// src/app/api/shipping-rate/route.ts
//
// أسعار الشحن بيانات يُعدِّلها الأدمن (خلافًا لأسماء الولايات/البلديات الثابتة)
// فلا تُضمَّن في حزمة العميل الساكنة — تُجلب هنا عند تغيير الولاية في نموذج
// الـ Checkout بدل تضمينها في src/lib/data/ التي قد تصبح قديمة.

import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  const wilayaId = Number(request.nextUrl.searchParams.get("wilayaId"));

  if (!Number.isInteger(wilayaId) || wilayaId < 1 || wilayaId > 58) {
    return NextResponse.json({ success: false, message: "معرّف ولاية غير صحيح" }, { status: 400 });
  }

  const rate = await prisma.shippingRate.findUnique({ where: { wilayaId } });

  return NextResponse.json({
    success: true,
    homeFee: Number(rate?.homeFee ?? 0),
    deskFee: Number(rate?.deskFee ?? 0),
    isDeskAvailable: rate?.isDeskAvailable ?? false,
  });
}
