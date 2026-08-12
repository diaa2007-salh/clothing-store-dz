// src/app/admin/(protected)/products/get-category-options.ts
import { prisma } from "@/lib/prisma";
import type { CategoryOption } from "./ProductForm";

/** فقط الفئات الفرعية (لها parentId) قابلة لاستقبال منتجات — لا تُنشأ منتجات
 * مباشرة تحت فئة الجذر (رجالي/نسائي) نفسها في هذا التصميم. */
export async function getCategoryOptions(): Promise<CategoryOption[]> {
  const categories = await prisma.category.findMany({
    where: { parentId: { not: null } },
    include: { parent: true },
    orderBy: [{ parentId: "asc" }, { displayOrder: "asc" }],
  });

  return categories
    .filter((c) => c.parent)
    .map((c) => ({ id: c.id, name: c.name, rootName: c.parent!.name }));
}
