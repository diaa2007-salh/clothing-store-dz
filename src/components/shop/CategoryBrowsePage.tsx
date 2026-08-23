// src/components/shop/CategoryBrowsePage.tsx
import { prisma } from "@/lib/prisma";
import { ProductCard } from "./ProductCard";
import { FilterToolbar } from "./FilterToolbar";
import { Pagination } from "@/components/ui/Pagination";

const PAGE_SIZE = 12;

export interface BrowseSearchParams {
  sort?: string;
  minPrice?: string;
  maxPrice?: string;
  sizes?: string | string[];
  page?: string;
}

export async function CategoryBrowsePage({
  gender,
  subcategorySlug,
  searchParams,
}: {
  gender: "MEN" | "WOMEN";
  subcategorySlug?: string;
  searchParams: BrowseSearchParams;
}) {
  const genderPath = gender === "MEN" ? "men" : "women";
  const sizes = Array.isArray(searchParams.sizes)
    ? searchParams.sizes
    : searchParams.sizes
      ? [searchParams.sizes]
      : [];
  const page = Math.max(1, Number(searchParams.page) || 1);

  const rootCategory = await prisma.category.findUnique({ where: { slug: genderPath } });
  const subcategories = rootCategory
    ? await prisma.category.findMany({
        where: { parentId: rootCategory.id },
        orderBy: { displayOrder: "asc" },
      })
    : [];

  const activeCategory = subcategorySlug ? subcategories.find((c) => c.slug === subcategorySlug) : undefined;

  const categoryFilter = activeCategory
    ? { categoryId: activeCategory.id }
    : rootCategory
      ? { category: { parentId: rootCategory.id } }
      : {};

  const where = {
    isActive: true,
    gender,
    ...categoryFilter,
    ...(searchParams.minPrice || searchParams.maxPrice
      ? {
          price: {
            ...(searchParams.minPrice ? { gte: Number(searchParams.minPrice) } : {}),
            ...(searchParams.maxPrice ? { lte: Number(searchParams.maxPrice) } : {}),
          },
        }
      : {}),
    ...(sizes.length > 0 ? { variants: { some: { size: { in: sizes } } } } : {}),
  };

  const orderBy =
    searchParams.sort === "best-selling"
      ? { salesCount: "desc" as const }
      : searchParams.sort === "price-asc"
        ? { price: "asc" as const }
        : searchParams.sort === "price-desc"
          ? { price: "desc" as const }
          : { createdAt: "desc" as const };

  const [products, total] = await Promise.all([
    prisma.product.findMany({
      where,
      orderBy,
      skip: (page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      include: {
        // take: 2 (كان 1) — الصورة الثانية تُستعمل الآن في تأثير الـ hover بالبطاقة
        images: { take: 2, orderBy: { displayOrder: "asc" } },
        variants: { select: { id: true, size: true, color: true, stock: true } },
      },
    }),
    prisma.product.count({ where }),
  ]);

  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const title = activeCategory?.name ?? (gender === "MEN" ? "رجالي" : "نسائي");

  return (
    <main className="mx-auto max-w-6xl space-y-5 px-4 py-6">
      <h1 className="font-[family-name:var(--font-display)] text-2xl font-semibold text-ink-900 dark:text-ink-50">
        {title}
      </h1>

      <FilterToolbar
        gender={genderPath}
        subcategories={subcategories.map((c) => ({ slug: c.slug, name: c.name }))}
        activeSubcategorySlug={activeCategory?.slug}
        currentQuery={{
          sort: searchParams.sort,
          minPrice: searchParams.minPrice,
          maxPrice: searchParams.maxPrice,
          sizes,
        }}
      />

      {products.length === 0 ? (
        <p className="py-16 text-center text-ink-600 dark:text-ink-100/60">لا توجد منتجات مطابقة لهذه التصفية</p>
      ) : (
        <div className="grid grid-cols-2 gap-x-4 gap-y-7 sm:grid-cols-3 lg:grid-cols-4">
          {products.map((p) => (
            <ProductCard
              key={p.id}
              product={{
                id: p.id,
                slug: p.slug,
                name: p.name,
                price: Number(p.price),
                compareAtPrice: p.compareAtPrice ? Number(p.compareAtPrice) : null,
                imageUrl: p.images[0]?.url ?? null,
                secondaryImageUrl: p.images[1]?.url ?? null,
                isFeatured: p.isFeatured,
                variants: p.variants,
              }}
            />
          ))}
        </div>
      )}

      <Pagination
        page={page}
        totalPages={totalPages}
        basePath={activeCategory ? `/${genderPath}/${activeCategory.slug}` : `/${genderPath}`}
        currentParams={{ sort: searchParams.sort, minPrice: searchParams.minPrice, maxPrice: searchParams.maxPrice }}
      />
    </main>
  );
}
