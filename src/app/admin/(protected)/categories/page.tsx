// src/app/admin/(protected)/categories/page.tsx
import { prisma } from "@/lib/prisma";
import { CategoriesManager, type CategoryNode } from "./CategoriesManager";

export default async function CategoriesPage() {
  const categories = await prisma.category.findMany({
    orderBy: [{ parentId: "asc" }, { displayOrder: "asc" }],
    include: { _count: { select: { products: true } } },
  });

  const byId = new Map<string, CategoryNode>(
    categories.map((c) => [
      c.id,
      {
        id: c.id,
        name: c.name,
        slug: c.slug,
        parentId: c.parentId,
        displayOrder: c.displayOrder,
        isActive: c.isActive,
        productCount: c._count.products,
        children: [],
      },
    ])
  );

  const roots: CategoryNode[] = [];
  for (const node of byId.values()) {
    if (node.parentId) {
      byId.get(node.parentId)?.children.push(node);
    } else {
      roots.push(node);
    }
  }

  const rootOptions = roots.map((r) => ({ id: r.id, name: r.name }));

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div>
        <h1 className="font-[family-name:var(--font-display)] text-xl font-semibold text-ink-900 dark:text-ink-50">
          الفئات
        </h1>
        <p className="mt-0.5 text-sm text-ink-600 dark:text-ink-100/60">
          فئتا الجذر (رجالي/نسائي) وفئاتهما الفرعية — عمقان فقط، لا فئات فرعية داخل فئات فرعية
        </p>
      </div>

      <CategoriesManager tree={roots} roots={rootOptions} />
    </div>
  );
}
