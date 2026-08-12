"use server";

// src/app/admin/orders/actions.ts

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getCurrentAdminUser } from "@/lib/auth";
import type { OrderStatus } from "@/generated/prisma/client";

export async function updateOrderStatus(orderId: string, status: OrderStatus) {
  // كل Server Action مُعدِّلة تتحقق من الجلسة بنفسها — لا تعتمد فقط على أن
  // proxy.ts أو layout.tsx سبق أن تحققا، لأن الإجراء قابل للاستدعاء مباشرة
  const admin = await getCurrentAdminUser();
  if (!admin) {
    throw new Error("غير مصرَّح لك بهذا الإجراء");
  }

  await prisma.order.update({
    where: { id: orderId },
    data: { status, processedById: admin.id },
  });

  revalidatePath(`/admin/orders/${orderId}`);
  revalidatePath("/admin/orders");
}
