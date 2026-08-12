"use server";

// src/app/admin/(protected)/categories/actions.ts
//
// إدارة الفئات محصورة بدور ADMIN (وليس STAFF) — تعديل الفئات يمس واجهة
// المتجر العامة مباشرة، بخلاف معالجة الطلبات التي تتحمّلها STAFF أيضًا.

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getCurrentAdminUser } from "@/lib/auth";
import { slugify, withRandomSuffix } from "@/lib/slugify";

export interface CategoryActionState {
  error?: string;
  success?: boolean;
}

const categorySchema = z.object({
  name: z.string().trim().min(2, "الاسم قصير جدًا").max(60),
  slug: z.string().trim().max(80).optional(),
  parentId: z.string().trim().optional(),
  displayOrder: z.coerce.number().int().default(0),
});

async function requireAdmin() {
  const user = await getCurrentAdminUser();
  if (!user || user.role !== "ADMIN") {
    throw new Error("هذا الإجراء يتطلب صلاحية مدير (ADMIN)");
  }
  return user;
}

export async function createCategory(
  _prevState: CategoryActionState,
  formData: FormData
): Promise<CategoryActionState> {
  try {
    await requireAdmin();
  } catch (e) {
    return { error: (e as Error).message };
  }

  const parsed = categorySchema.safeParse({
    name: formData.get("name"),
    slug: formData.get("slug") || undefined,
    parentId: formData.get("parentId") || undefined,
    displayOrder: formData.get("displayOrder") || 0,
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "بيانات غير صحيحة" };
  }

  const data = parsed.data;
  const baseSlug = slugify(data.slug || data.name);

  try {
    await prisma.category.create({
      data: {
        name: data.name,
        slug: baseSlug,
        parentId: data.parentId || null,
        displayOrder: data.displayOrder,
      },
    });
  } catch (e) {
    if (isUniqueConstraintError(e)) {
      // تعارض في الـ slug (اسم مكرر ينتج نفس المعرّف) — نعيد المحاولة مرة
      // واحدة بلاحقة عشوائية بدل إفشال العملية على الأدمن مباشرة
      await prisma.category.create({
        data: {
          name: data.name,
          slug: withRandomSuffix(baseSlug),
          parentId: data.parentId || null,
          displayOrder: data.displayOrder,
        },
      });
    } else {
      return { error: "تعذّر إنشاء الفئة" };
    }
  }

  revalidatePath("/admin/categories");
  return { success: true };
}

export async function updateCategory(
  _prevState: CategoryActionState,
  formData: FormData
): Promise<CategoryActionState> {
  try {
    await requireAdmin();
  } catch (e) {
    return { error: (e as Error).message };
  }

  const id = String(formData.get("id") ?? "");
  if (!id) return { error: "معرّف الفئة مفقود" };

  const parsed = categorySchema.safeParse({
    name: formData.get("name"),
    slug: formData.get("slug") || undefined,
    parentId: formData.get("parentId") || undefined,
    displayOrder: formData.get("displayOrder") || 0,
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "بيانات غير صحيحة" };
  }

  const data = parsed.data;
  const isActive = formData.get("isActive") === "on";

  // فئة لا يمكن أن تكون أبًا لنفسها
  if (data.parentId === id) {
    return { error: "لا يمكن أن تكون الفئة فرعًا لنفسها" };
  }

  try {
    await prisma.category.update({
      where: { id },
      data: {
        name: data.name,
        slug: slugify(data.slug || data.name),
        parentId: data.parentId || null,
        displayOrder: data.displayOrder,
        isActive,
      },
    });
  } catch (e) {
    if (isUniqueConstraintError(e)) {
      return { error: "هذا الـ Slug مستعمل في فئة أخرى" };
    }
    return { error: "تعذّر تحديث الفئة" };
  }

  revalidatePath("/admin/categories");
  return { success: true };
}

export async function toggleCategoryActive(id: string): Promise<void> {
  await requireAdmin();

  const category = await prisma.category.findUnique({ where: { id } });
  if (!category) return;

  await prisma.category.update({
    where: { id },
    data: { isActive: !category.isActive },
  });

  revalidatePath("/admin/categories");
}

export interface DeleteCategoryResult {
  success: boolean;
  error?: string;
}

export async function deleteCategory(id: string): Promise<DeleteCategoryResult> {
  await requireAdmin();

  try {
    await prisma.category.delete({ where: { id } });
  } catch (e) {
    if (isForeignKeyConstraintError(e)) {
      return {
        success: false,
        error:
          "لا يمكن حذف هذه الفئة لأنها تحتوي منتجات أو فئات فرعية — انقلها أو احذفها أولًا",
      };
    }
    return { success: false, error: "تعذّر حذف الفئة" };
  }

  revalidatePath("/admin/categories");
  return { success: true };
}

// Prisma الحقيقي يطرح PrismaClientKnownRequestError بخاصية code (مثل P2002،
// P2003) — نتحقق منها بأمان دون استيراد نوع الخطأ مباشرة، لتفادي أي تعارض
// إصدار بين @prisma/client الفعلي ووقت البناء هنا
function isUniqueConstraintError(e: unknown): boolean {
  return typeof e === "object" && e !== null && "code" in e && e.code === "P2002";
}

function isForeignKeyConstraintError(e: unknown): boolean {
  return (
    typeof e === "object" &&
    e !== null &&
    "code" in e &&
    (e.code === "P2003" || e.code === "P2014")
  );
}
