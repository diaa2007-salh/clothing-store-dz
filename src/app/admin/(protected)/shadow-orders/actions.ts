"use server";

// src/app/admin/shadow-orders/actions.ts
//
// كل قرارات المراجعة اليدوية تمر من هنا. القرار الأهم منطقيًا هو
// FALSE_POSITIVE: الطلب المخفي كان في الواقع طلبًا حقيقيًا أخطأ محرك الاحتيال
// في تصنيفه، فيُحوَّل الآن فعليًا إلى جدول Order (مع الاحتفاظ بسجل ShadowOrder
// الأصلي كأثر تدقيق — لا يُحذف أبدًا).

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getCurrentAdminUser } from "@/lib/auth";
import { generateOrderNumber } from "@/lib/order-number";
import type { ShadowOrderStatus } from "@/generated/prisma/client";

export interface ReviewState {
  error?: string;
}

export async function reviewShadowOrder(
  _prevState: ReviewState,
  formData: FormData
): Promise<ReviewState> {
  const admin = await getCurrentAdminUser();
  if (!admin) return { error: "غير مصرَّح لك بهذا الإجراء" };

  const shadowOrderId = String(formData.get("shadowOrderId") ?? "");
  const decision = String(formData.get("decision") ?? "") as ShadowOrderStatus;
  const notes = String(formData.get("notes") ?? "").trim() || undefined;
  const addToBlacklist = formData.get("addToBlacklist") === "on";

  if (!["CONFIRMED_FRAUD", "FALSE_POSITIVE", "IGNORED"].includes(decision)) {
    return { error: "قرار غير صالح" };
  }

  const shadowOrder = await prisma.shadowOrder.findUnique({
    where: { id: shadowOrderId },
    include: { items: true },
  });
  if (!shadowOrder) return { error: "الطلب المخفي غير موجود" };

  if (decision === "FALSE_POSITIVE") {
    if (!shadowOrder.wilayaId || !shadowOrder.communeId) {
      return {
        error: "تعذّر التحويل: بيانات الولاية أو البلدية ناقصة في هذا الطلب المخفي",
      };
    }

    const wilaya = await prisma.wilaya.findUnique({
      where: { id: shadowOrder.wilayaId },
      include: { shippingRate: true },
    });
    const itemsCount = shadowOrder.items.reduce((sum, i) => sum + i.quantity, 0);
    // الطلبات المخفية القديمة (قبل إضافة deliveryType) ليس لها قيمة مسجَّلة — HOME افتراض معقول
    const deliveryFee =
      shadowOrder.deliveryType === "DESK"
        ? Number(wilaya?.shippingRate?.deskFee ?? 0)
        : Number(wilaya?.shippingRate?.homeFee ?? 0);

    await prisma.$transaction([
      prisma.order.create({
        data: {
          orderNumber: generateOrderNumber(),
          firstName: shadowOrder.firstName,
          lastName: shadowOrder.lastName,
          phone: shadowOrder.phone,
          phoneNormalized: shadowOrder.phoneNormalized,
          wilayaId: shadowOrder.wilayaId,
          communeId: shadowOrder.communeId,
          address: shadowOrder.address,
          notes: shadowOrder.notes,
          itemsCount,
          totalAmount: shadowOrder.totalAmount,
          deliveryType: shadowOrder.deliveryType ?? "HOME",
          deliveryFee,
          ipAddress: shadowOrder.ipAddress,
          userAgent: shadowOrder.userAgent,
          deviceFingerprint: shadowOrder.deviceFingerprint,
          fingerprintData: shadowOrder.fingerprintData ?? undefined,
          riskScore: shadowOrder.riskScore,
          processedById: admin.id,
          items: {
            create: shadowOrder.items.map((i) => ({
              productId: i.productId,
              variantId: i.variantId,
              quantity: i.quantity,
              unitPrice: i.unitPrice,
            })),
          },
        },
      }),
      prisma.shadowOrder.update({
        where: { id: shadowOrderId },
        data: {
          status: "FALSE_POSITIVE",
          reviewedById: admin.id,
          reviewedAt: new Date(),
          reviewNotes: notes,
        },
      }),
    ]);
  } else {
    await prisma.shadowOrder.update({
      where: { id: shadowOrderId },
      data: {
        status: decision,
        reviewedById: admin.id,
        reviewedAt: new Date(),
        reviewNotes: notes,
      },
    });

    if (decision === "CONFIRMED_FRAUD" && addToBlacklist) {
      await prisma.blacklistEntry.createMany({
        data: [
          {
            type: "PHONE",
            value: shadowOrder.phoneNormalized,
            reason: `تأكيد احتيال يدويًا من طلب مخفي ${shadowOrder.id}`,
            addedById: admin.id,
          },
          ...(shadowOrder.deviceFingerprint
            ? [
                {
                  type: "DEVICE_FINGERPRINT" as const,
                  value: shadowOrder.deviceFingerprint,
                  reason: `تأكيد احتيال يدويًا من طلب مخفي ${shadowOrder.id}`,
                  addedById: admin.id,
                },
              ]
            : []),
        ],
        skipDuplicates: true,
      });
    }
  }

  revalidatePath("/admin/shadow-orders");
  revalidatePath(`/admin/shadow-orders/${shadowOrderId}`);
  redirect("/admin/shadow-orders");
}
