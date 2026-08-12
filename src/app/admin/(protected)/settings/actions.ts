"use server";

// src/app/admin/(protected)/settings/actions.ts

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getCurrentAdminUser, verifyPassword, hashPassword } from "@/lib/auth";
import { getStoreSettings } from "@/lib/settings";

export interface SettingsActionState {
  error?: string;
  success?: boolean;
}

const passwordSchema = z
  .object({
    currentPassword: z.string().min(1, "أدخل كلمة المرور الحالية"),
    newPassword: z.string().min(8, "كلمة المرور الجديدة يجب أن تكون 8 أحرف على الأقل"),
    confirmPassword: z.string(),
  })
  .refine((d) => d.newPassword === d.confirmPassword, {
    message: "كلمتا المرور الجديدتان غير متطابقتين",
    path: ["confirmPassword"],
  });

export async function changePassword(
  _prevState: SettingsActionState,
  formData: FormData
): Promise<SettingsActionState> {
  const admin = await getCurrentAdminUser();
  if (!admin) return { error: "غير مصرَّح لك بهذا الإجراء" };

  const parsed = passwordSchema.safeParse({
    currentPassword: formData.get("currentPassword"),
    newPassword: formData.get("newPassword"),
    confirmPassword: formData.get("confirmPassword"),
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "بيانات غير صحيحة" };
  }

  const isValid = await verifyPassword(parsed.data.currentPassword, admin.password);
  if (!isValid) {
    return { error: "كلمة المرور الحالية غير صحيحة" };
  }

  const newHash = await hashPassword(parsed.data.newPassword);
  await prisma.user.update({ where: { id: admin.id }, data: { password: newHash } });

  return { success: true };
}

export async function updateAntiFraudToggle(enabled: boolean): Promise<void> {
  const admin = await getCurrentAdminUser();
  if (!admin || admin.role !== "ADMIN") {
    throw new Error("هذا الإجراء يتطلب صلاحية مدير (ADMIN)");
  }

  const settings = await getStoreSettings();
  await prisma.storeSettings.update({
    where: { id: settings.id },
    data: { antiFraudEnabled: enabled },
  });

  revalidatePath("/admin/settings");
}

export interface ShippingRatesActionState {
  error?: string;
  success?: boolean;
  updatedCount?: number;
}

export async function updateShippingRates(
  _prevState: ShippingRatesActionState,
  formData: FormData
): Promise<ShippingRatesActionState> {
  const admin = await getCurrentAdminUser();
  if (!admin || admin.role !== "ADMIN") {
    return { error: "هذا الإجراء يتطلب صلاحية مدير (ADMIN)" };
  }

  const wilayas = await prisma.wilaya.findMany({ select: { id: true } });

  const updates = wilayas.map((w) => {
    const homeFee = Number(formData.get(`home_${w.id}`) ?? 0);
    const deskFee = Number(formData.get(`desk_${w.id}`) ?? 0);
    const isDeskAvailable = formData.get(`desk_available_${w.id}`) === "on";

    return prisma.shippingRate.upsert({
      where: { wilayaId: w.id },
      update: { homeFee, deskFee, isDeskAvailable },
      create: { wilayaId: w.id, homeFee, deskFee, isDeskAvailable },
    });
  });

  await prisma.$transaction(updates);

  revalidatePath("/admin/settings");
  return { success: true, updatedCount: updates.length };
}
