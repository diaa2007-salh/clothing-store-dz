"use server";

// src/app/admin/(protected)/products/actions.ts
//
// إدارة المنتجات محصورة بدور ADMIN (وليس STAFF)، كإدارة الفئات — انظر
// categories/actions.ts للتبرير.
//
// عقد النموذج المتوقَّع (سيُبنى في مرحلة قادمة) لحقل المقاسات/الألوان:
// حقل مخفي اسمه "variants" يحوي JSON على شكل
// '[{"size":"M","color":"أزرق","colorHex":"#1E3A8A","stock":10}, ...]'
// بدل محاولة تمثيل مصفوفة متغيّرة الطول عبر FormData مباشرة.

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { getCurrentAdminUser } from "@/lib/auth";
import { slugify, withRandomSuffix } from "@/lib/slugify";
import { uploadProductImage } from "@/lib/upload";

export interface ProductActionState {
  error?: string;
  success?: boolean;
}

const variantSchema = z.object({
  size: z.string().trim().max(20).optional(),
  color: z.string().trim().max(30).optional(),
  colorHex: z
    .string()
    .trim()
    .regex(/^#[0-9a-fA-F]{6}$/)
    .optional(),
  stock: z.coerce.number().int().min(0).default(0),
});

const productSchema = z.object({
  name: z.string().trim().min(2, "الاسم قصير جدًا").max(100),
  slug: z.string().trim().max(120).optional(),
  description: z.string().trim().max(2000).optional(),
  price: z.coerce.number().min(0, "السعر يجب أن يكون 0 أو أكثر"),
  compareAtPrice: z.coerce.number().min(0).optional(),
  sku: z.string().trim().max(50).optional(),
  categoryId: z.string().min(1, "اختر فئة"),
  // gender ليس حقلاً في هذا المخطط عمدًا: schema.prisma يُبقيه على Product
  // كنسخة سريعة الفلترة (denormalized) بجانب التصنيف الهرمي، ويحذّر أن على
  // طبقة التطبيق إبقاءه متزامنًا مع الفئة. بدل الوثوق بحقل مُرسَل من النموذج
  // (قد يُهمَل تحديثه عند تغيير الفئة)، نشتقّه هنا دائمًا من فئة الجذر —
  // انظر resolveCategoryGender أسفله. هذا يُغلق احتمال عدم التطابق نهائيًا.
  season: z.enum(["SUMMER", "WINTER", "SPRING", "AUTUMN", "ALL_SEASON"]).optional(),
});

/** يشتق الجنس من فئة الجذر (رجالي/نسائي) بدل الوثوق بحقل مُرسَل من النموذج.
 * ⚠️ يفترض أن slug فئتي الجذر البذريتين يبقى "men"/"women" كما زرعهما
 * seed.ts — إن أعاد الأدمن تسميتهما لاحقًا يفشل الاشتقاق ويُرجع خطأ واضحًا
 * بدل تخمين قيمة قد تكون خاطئة. */
async function resolveCategoryGender(categoryId: string): Promise<"MEN" | "WOMEN" | null> {
  const category = await prisma.category.findUnique({ where: { id: categoryId } });
  if (!category) return null;

  const root = category.parentId
    ? await prisma.category.findUnique({ where: { id: category.parentId } })
    : category;

  if (root?.slug === "men") return "MEN";
  if (root?.slug === "women") return "WOMEN";
  return null;
}

async function requireAdmin() {
  const user = await getCurrentAdminUser();
  if (!user || user.role !== "ADMIN") {
    throw new Error("هذا الإجراء يتطلب صلاحية مدير (ADMIN)");
  }
  return user;
}

function parseVariants(raw: string | null): z.infer<typeof variantSchema>[] | null {
  if (!raw) return [];
  try {
    const json = JSON.parse(raw);
    const result = z.array(variantSchema).safeParse(json);
    return result.success ? result.data : null;
  } catch {
    return null;
  }
}

async function collectImageUploads(formData: FormData) {
  const files = formData
    .getAll("images")
    .filter((entry): entry is File => entry instanceof File && entry.size > 0);

  const uploaded: { url: string; altText: string }[] = [];
  for (const file of files) {
    const result = await uploadProductImage(file);
    if (!result.ok || !result.url) {
      return { ok: false as const, error: result.error ?? "فشل رفع إحدى الصور" };
    }
    uploaded.push({ url: result.url, altText: "" });
  }
  return { ok: true as const, images: uploaded };
}

export async function createProduct(
  _prevState: ProductActionState,
  formData: FormData
): Promise<ProductActionState> {
  try {
    await requireAdmin();
  } catch (e) {
    return { error: (e as Error).message };
  }

  const parsed = productSchema.safeParse({
    name: formData.get("name"),
    slug: formData.get("slug") || undefined,
    description: formData.get("description") || undefined,
    price: formData.get("price"),
    compareAtPrice: formData.get("compareAtPrice") || undefined,
    sku: formData.get("sku") || undefined,
    categoryId: formData.get("categoryId"),
    season: formData.get("season") || undefined,
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "بيانات غير صحيحة" };
  }

  const gender = await resolveCategoryGender(String(formData.get("categoryId") ?? ""));
  if (!gender) {
    return { error: "تعذّر تحديد الجنس (رجالي/نسائي) من الفئة المختارة" };
  }

  const variants = parseVariants(formData.get("variants") as string | null);
  if (variants === null) {
    return { error: "صيغة المقاسات/الألوان غير صحيحة" };
  }

  const imagesResult = await collectImageUploads(formData);
  if (!imagesResult.ok) {
    return { error: imagesResult.error };
  }

  const data = parsed.data;
  const baseSlug = slugify(data.slug || data.name);

  const createData = {
    name: data.name,
    description: data.description,
    price: data.price,
    compareAtPrice: data.compareAtPrice,
    sku: data.sku,
    categoryId: data.categoryId,
    gender,
    season: data.season,
    variants: { create: variants },
    images: {
      create: imagesResult.images.map((img, i) => ({ ...img, displayOrder: i })),
    },
  };

  try {
    await prisma.product.create({ data: { ...createData, slug: baseSlug } });
  } catch (e) {
    if (isUniqueConstraintError(e)) {
      // تعارض slug أو sku — نعيد المحاولة مرة واحدة بلاحقة عشوائية للـ slug فقط
      try {
        await prisma.product.create({ data: { ...createData, slug: withRandomSuffix(baseSlug) } });
      } catch {
        return { error: "رمز المنتج (SKU) مستعمل في منتج آخر" };
      }
    } else {
      return { error: "تعذّر إنشاء المنتج" };
    }
  }

  revalidatePath("/admin/products");
  return { success: true };
}

export async function updateProduct(
  _prevState: ProductActionState,
  formData: FormData
): Promise<ProductActionState> {
  try {
    await requireAdmin();
  } catch (e) {
    return { error: (e as Error).message };
  }

  const id = String(formData.get("id") ?? "");
  if (!id) return { error: "معرّف المنتج مفقود" };

  const parsed = productSchema.safeParse({
    name: formData.get("name"),
    slug: formData.get("slug") || undefined,
    description: formData.get("description") || undefined,
    price: formData.get("price"),
    compareAtPrice: formData.get("compareAtPrice") || undefined,
    sku: formData.get("sku") || undefined,
    categoryId: formData.get("categoryId"),
    season: formData.get("season") || undefined,
  });

  if (!parsed.success) {
    return { error: parsed.error.issues[0]?.message ?? "بيانات غير صحيحة" };
  }

  const gender = await resolveCategoryGender(String(formData.get("categoryId") ?? ""));
  if (!gender) {
    return { error: "تعذّر تحديد الجنس (رجالي/نسائي) من الفئة المختارة" };
  }

  // ملاحظة تصميم: تحديث المتغيّرات (variants) هنا "استبدال كامل" (حذف القديم
  // وإضافة الجديد) بدل مطابقة عنصر-بعنصر، لتبسيط النموذج. هذا يعمل بأمان حتى
  // لمنتج له تاريخ طلبات لأن OrderItem.variant مضبوطة على onDelete: SetNull
  // في schema.prisma — الطلب القديم يحتفظ بسعره وكميته ومنتجه كاملةً، ويفقد
  // فقط الإشارة الحيّة لخيار المقاس/اللون تحديدًا إن حُذف. إن أردتم لاحقًا
  // مطابقة أدق (تحديث بدل حذف/إعادة إنشاء) يمكن تمرير id لكل Variant قائم.
  const variants = parseVariants(formData.get("variants") as string | null);
  if (variants === null) {
    return { error: "صيغة المقاسات/الألوان غير صحيحة" };
  }

  const imagesResult = await collectImageUploads(formData);
  if (!imagesResult.ok) {
    return { error: imagesResult.error };
  }

  const data = parsed.data;
  const isActive = formData.get("isActive") === "on";
  const isFeatured = formData.get("isFeatured") === "on";

  try {
    await prisma.$transaction([
      prisma.productVariant.deleteMany({ where: { productId: id } }),
      prisma.product.update({
        where: { id },
        data: {
          name: data.name,
          slug: slugify(data.slug || data.name),
          description: data.description,
          price: data.price,
          compareAtPrice: data.compareAtPrice,
          sku: data.sku,
          categoryId: data.categoryId,
          gender,
          season: data.season,
          isActive,
          isFeatured,
          variants: { create: variants },
          ...(imagesResult.images.length > 0
            ? { images: { create: imagesResult.images.map((img, i) => ({ ...img, displayOrder: i })) } }
            : {}),
        },
      }),
    ]);
  } catch (e) {
    if (isUniqueConstraintError(e)) {
      return { error: "الـ Slug أو رمز المنتج (SKU) مستعمل في منتج آخر" };
    }
    return { error: "تعذّر تحديث المنتج" };
  }

  revalidatePath("/admin/products");
  revalidatePath(`/admin/products/${id}`);
  return { success: true };
}

export async function toggleProductActive(id: string): Promise<void> {
  await requireAdmin();

  const product = await prisma.product.findUnique({ where: { id } });
  if (!product) return;

  await prisma.product.update({
    where: { id },
    data: { isActive: !product.isActive },
  });

  revalidatePath("/admin/products");
}

export interface DeleteProductResult {
  success: boolean;
  error?: string;
}

export async function deleteProduct(id: string): Promise<DeleteProductResult> {
  await requireAdmin();

  try {
    await prisma.product.delete({ where: { id } });
  } catch (e) {
    if (isForeignKeyConstraintError(e)) {
      return {
        success: false,
        error:
          "لا يمكن حذف هذا المنتج لوجوده ضمن طلبات سابقة — استعمل تعطيله (Toggle) بدل الحذف للحفاظ على سجل الطلبات",
      };
    }
    return { success: false, error: "تعذّر حذف المنتج" };
  }

  revalidatePath("/admin/products");
  return { success: true };
}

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
