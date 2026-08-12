// src/app/(shop)/page.tsx
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { ProductCard, type ProductCardData } from "@/components/shop/ProductCard";

export default async function HomePage() {
  const [bestSellers, seasonal] = await Promise.all([getBestSellersThisWeek(), getSeasonalPicks()]);

  return (
    <main>
      {/* Hero */}
      <section className="relative overflow-hidden bg-ink-900 dark:bg-ink-950">
        <div className="mx-auto max-w-6xl px-4 py-20 text-center sm:py-28">
          <p className="text-sm font-medium tracking-widest text-gold-500">تشكيلة جديدة</p>
          <h1 className="mx-auto mt-3 max-w-2xl font-[family-name:var(--font-display)] text-3xl font-semibold text-white sm:text-4xl">
            أناقة يومية، توصيل لكل ولايات الجزائر
          </h1>
          <p className="mx-auto mt-3 max-w-md text-sm text-white/70">
            ملابس رجالية ونسائية مختارة بعناية — الدفع عند الاستلام
          </p>
          <div className="mt-7 flex justify-center gap-3">
            <Link href="/men" className="rounded-xl bg-gold-600 px-6 py-3 text-sm font-medium text-ink-950 hover:bg-gold-500">
              تسوّق رجالي
            </Link>
            <Link href="/women" className="rounded-xl border border-white/30 px-6 py-3 text-sm font-medium text-white hover:bg-white/10">
              تسوّق نسائي
            </Link>
          </div>
        </div>
      </section>

      {/* فئتا رجالي/نسائي */}
      <section className="mx-auto max-w-6xl px-4 py-12">
        <div className="grid gap-4 sm:grid-cols-2">
          <CategoryHeroCard href="/men" title="رجالي" subtitle="قمصان، سراويل، أحذية والمزيد" />
          <CategoryHeroCard href="/women" title="نسائي" subtitle="فساتين، عبايات، تنانير والمزيد" />
        </div>
      </section>

      {/* الأكثر مبيعًا هذا الأسبوع */}
      {bestSellers.length > 0 && (
        <ProductSection title="الأكثر مبيعًا هذا الأسبوع" products={bestSellers} />
      )}

      {/* التشكيلة الموسمية */}
      {seasonal.length > 0 && <ProductSection title="التشكيلة الموسمية" products={seasonal} />}
    </main>
  );
}

function CategoryHeroCard({ href, title, subtitle }: { href: string; title: string; subtitle: string }) {
  return (
    <Link
      href={href}
      className="group flex items-center justify-between rounded-2xl bg-ink-50 px-6 py-8 transition-colors hover:bg-ink-100 dark:bg-ink-900 dark:hover:bg-ink-800"
    >
      <div>
        <h2 className="font-[family-name:var(--font-display)] text-xl font-semibold text-ink-900 dark:text-ink-50">
          {title}
        </h2>
        <p className="mt-1 text-sm text-ink-600 dark:text-ink-100/60">{subtitle}</p>
      </div>
      <span className="text-2xl text-ink-400 transition-transform group-hover:-translate-x-1 rtl:group-hover:translate-x-1">
        ←
      </span>
    </Link>
  );
}

function ProductSection({ title, products }: { title: string; products: ProductCardData[] }) {
  return (
    <section className="mx-auto max-w-6xl px-4 py-8">
      <h2 className="mb-4 font-[family-name:var(--font-display)] text-xl font-semibold text-ink-900 dark:text-ink-50">
        {title}
      </h2>
      <div className="grid grid-cols-2 gap-x-4 gap-y-7 sm:grid-cols-3 lg:grid-cols-4">
        {products.map((p) => (
          <ProductCard key={p.slug} product={p} />
        ))}
      </div>
    </section>
  );
}

async function getBestSellersThisWeek(): Promise<ProductCardData[]> {
  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

  const grouped = (await prisma.orderItem.groupBy({
    by: ["productId"],
    where: { order: { createdAt: { gte: sevenDaysAgo }, status: { not: "CANCELLED" } } },
    _sum: { quantity: true },
    orderBy: { _sum: { quantity: "desc" } },
    take: 8,
  } as any)) as { productId: string; _sum: { quantity: number | null } }[];

  if (grouped.length === 0) {
    // متجر جديد بلا مبيعات فعلية بعد — نعرض المنتجات المُميَّزة بدل قسم فارغ
    return getFeaturedFallback();
  }

  const products = await prisma.product.findMany({
    where: { id: { in: grouped.map((g) => g.productId) }, isActive: true },
    include: { images: { take: 1, orderBy: { displayOrder: "asc" } } },
  });

  // نحافظ على ترتيب الأكثر مبيعًا (groupBy لا يضمن نفس ترتيب findMany)
  const byId = new Map(products.map((p) => [p.id, p]));
  return grouped
    .map((g) => byId.get(g.productId))
    .filter((p): p is NonNullable<typeof p> => Boolean(p))
    .map(toCardData);
}

async function getFeaturedFallback(): Promise<ProductCardData[]> {
  const products = await prisma.product.findMany({
    where: { isActive: true, isFeatured: true },
    take: 8,
    orderBy: { createdAt: "desc" },
    include: { images: { take: 1, orderBy: { displayOrder: "asc" } } },
  });
  return products.map(toCardData);
}

async function getSeasonalPicks(): Promise<ProductCardData[]> {
  const season = currentSeason();
  const products = await prisma.product.findMany({
    where: { isActive: true, OR: [{ season }, { season: "ALL_SEASON" }] },
    take: 8,
    orderBy: { createdAt: "desc" },
    include: { images: { take: 1, orderBy: { displayOrder: "asc" } } },
  });
  return products.map(toCardData);
}

function currentSeason(): "WINTER" | "SPRING" | "SUMMER" | "AUTUMN" {
  const month = new Date().getMonth() + 1; // 1-12
  if (month === 12 || month <= 2) return "WINTER";
  if (month <= 5) return "SPRING";
  if (month <= 8) return "SUMMER";
  return "AUTUMN";
}

function toCardData(p: {
  slug: string;
  name: string;
  price: unknown;
  compareAtPrice: unknown;
  images: { url: string }[];
  isFeatured: boolean;
}): ProductCardData {
  return {
    slug: p.slug,
    name: p.name,
    price: Number(p.price),
    compareAtPrice: p.compareAtPrice ? Number(p.compareAtPrice) : null,
    imageUrl: p.images[0]?.url ?? null,
    isFeatured: p.isFeatured,
  };
}
