// src/app/admin/(protected)/products/page.tsx
import Link from "next/link";
import { Plus } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { Pagination } from "@/components/ui/Pagination";
import { ProductRowActions } from "./ProductRowActions";

const PAGE_SIZE = 20;

export default async function ProductsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; gender?: string; status?: string; page?: string }>;
}) {
  const { q, gender, status, page: pageParam } = await searchParams;
  const page = Math.max(1, Number(pageParam) || 1);

  const where: Record<string, unknown> = {};
  if (q) where.name = { contains: q, mode: "insensitive" };
  if (gender && gender !== "ALL") where.gender = gender;
  if (status === "ACTIVE") where.isActive = true;
  if (status === "INACTIVE") where.isActive = false;

  const [products, total] = await Promise.all([
    prisma.product.findMany({
      where,
      orderBy: { createdAt: "desc" },
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      include: { images: { take: 1, orderBy: { displayOrder: "asc" } }, category: true, variants: true },
    }),
    prisma.product.count({ where }),
  ]);

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-[family-name:var(--font-display)] text-xl font-semibold text-ink-900 dark:text-ink-50">
          المنتجات <span className="text-ink-600 dark:text-ink-100/60 ltr-nums">({total})</span>
        </h1>
        <Link
          href="/admin/products/new"
          className="flex items-center gap-2 rounded-xl bg-ink-800 px-4 py-2 text-sm font-medium text-white hover:bg-ink-700 dark:bg-gold-600 dark:text-ink-950"
        >
          <Plus className="size-4" /> منتج جديد
        </Link>
      </div>

      <form className="flex flex-wrap gap-2" method="get">
        <input
          type="text"
          name="q"
          defaultValue={q}
          placeholder="بحث بالاسم..."
          className="min-w-56 flex-1 rounded-xl border border-ink-100 bg-white px-3.5 py-2 text-sm outline-none focus:ring-2 focus:ring-gold-500 dark:border-ink-700 dark:bg-ink-900"
        />
        <select
          name="gender"
          defaultValue={gender ?? "ALL"}
          className="rounded-xl border border-ink-100 bg-white px-3.5 py-2 text-sm outline-none focus:ring-2 focus:ring-gold-500 dark:border-ink-700 dark:bg-ink-900"
        >
          <option value="ALL">كل الأجناس</option>
          <option value="MEN">رجالي</option>
          <option value="WOMEN">نسائي</option>
        </select>
        <select
          name="status"
          defaultValue={status ?? "ALL"}
          className="rounded-xl border border-ink-100 bg-white px-3.5 py-2 text-sm outline-none focus:ring-2 focus:ring-gold-500 dark:border-ink-700 dark:bg-ink-900"
        >
          <option value="ALL">كل الحالات</option>
          <option value="ACTIVE">نشط</option>
          <option value="INACTIVE">معطّل</option>
        </select>
        <button
          type="submit"
          className="rounded-xl bg-ink-800 px-4 py-2 text-sm font-medium text-white hover:bg-ink-700 dark:bg-gold-600 dark:text-ink-950"
        >
          تصفية
        </button>
      </form>

      <div className="overflow-x-auto rounded-2xl border border-ink-100 bg-white dark:border-ink-700 dark:bg-ink-900">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-ink-100 text-xs text-ink-600 dark:border-ink-700 dark:text-ink-100/60">
              <th className="px-4 py-3 text-start font-medium">المنتج</th>
              <th className="px-4 py-3 text-start font-medium">الفئة</th>
              <th className="px-4 py-3 text-start font-medium">السعر</th>
              <th className="px-4 py-3 text-start font-medium">المخزون</th>
              <th className="px-4 py-3 text-end font-medium">الحالة</th>
            </tr>
          </thead>
          <tbody>
            {products.map((p) => (
              <tr
                key={p.id}
                className="border-b border-ink-100 last:border-0 hover:bg-ink-50 dark:border-ink-700 dark:hover:bg-ink-800/60"
              >
                <td className="px-4 py-3">
                  <Link href={`/admin/products/${p.id}`} className="flex items-center gap-3">
                    {p.images[0] ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={p.images[0].url} alt="" className="size-10 rounded-lg object-cover" />
                    ) : (
                      <div className="size-10 rounded-lg bg-ink-100 dark:bg-ink-800" />
                    )}
                    <span className="font-medium text-ink-800 hover:underline dark:text-gold-500">{p.name}</span>
                    {p.isFeatured && (
                      <span className="rounded-full bg-gold-100 px-2 py-0.5 text-xs text-gold-700">مُميَّز</span>
                    )}
                  </Link>
                </td>
                <td className="px-4 py-3 text-ink-600 dark:text-ink-100/70">{p.category.name}</td>
                <td className="px-4 py-3 ltr-nums text-ink-900 dark:text-ink-50">
                  {Number(p.price).toLocaleString("en-US")} دج
                </td>
                <td className="px-4 py-3 ltr-nums text-ink-600 dark:text-ink-100/70">
                  {p.variants.reduce((sum, v) => sum + v.stock, 0)}
                </td>
                <td className="px-4 py-3">
                  <ProductRowActions productId={p.id} isActive={p.isActive} />
                </td>
              </tr>
            ))}

            {products.length === 0 && (
              <tr>
                <td colSpan={5} className="px-4 py-10 text-center text-ink-600 dark:text-ink-100/60">
                  لا توجد منتجات مطابقة
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <Pagination page={page} totalPages={totalPages} basePath="/admin/products" currentParams={{ q, gender, status }} />
    </div>
  );
}
