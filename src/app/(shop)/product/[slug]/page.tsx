// src/app/(shop)/product/[slug]/page.tsx
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { ProductGallery } from "@/components/shop/ProductGallery";
import { AddToCartPanel } from "@/components/shop/AddToCartPanel";
import { ProductCard } from "@/components/shop/ProductCard";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const product = await prisma.product.findUnique({ where: { slug }, select: { name: true, description: true } });
  return { title: product?.name ?? "منتج", description: product?.description ?? undefined };
}

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;

  const product = await prisma.product.findUnique({
    where: { slug },
    include: {
      images: { orderBy: { displayOrder: "asc" } },
      variants: true,
      category: true,
    },
  });

  if (!product || !product.isActive) notFound();

  // زيادة عداد المشاهدات — "best effort"، لا يجب أن يُبطئ عرض الصفحة أو يُفشلها
  void prisma.product.update({ where: { id: product.id }, data: { viewCount: { increment: 1 } } }).catch(() => {});

  const relatedProducts = await prisma.product.findMany({
    where: { categoryId: product.categoryId, isActive: true, id: { not: product.id } },
    take: 4,
    include: { images: { take: 1, orderBy: { displayOrder: "asc" } } },
  });

  const hasDiscount = product.compareAtPrice && Number(product.compareAtPrice) > Number(product.price);

  return (
    <main className="mx-auto max-w-5xl space-y-12 px-4 py-6">
      <div className="grid gap-8 md:grid-cols-2">
        <ProductGallery images={product.images} productName={product.name} />

        <div className="space-y-5">
          <div>
            <p className="text-sm text-ink-600 dark:text-ink-100/60">{product.category.name}</p>
            <h1 className="font-[family-name:var(--font-display)] text-2xl font-semibold text-ink-900 dark:text-ink-50">
              {product.name}
            </h1>
            <div className="mt-2 flex items-center gap-2">
              <span className="ltr-nums text-xl font-semibold text-ink-900 dark:text-ink-50">
                {Number(product.price).toLocaleString("en-US")} دج
              </span>
              {hasDiscount && (
                <span className="ltr-nums text-sm text-ink-600 line-through dark:text-ink-100/40">
                  {Number(product.compareAtPrice).toLocaleString("en-US")} دج
                </span>
              )}
            </div>
          </div>

          {product.description && (
            <p className="text-sm leading-relaxed text-ink-700 dark:text-ink-100/80">{product.description}</p>
          )}

          <AddToCartPanel
            product={{
              id: product.id,
              slug: product.slug,
              name: product.name,
              price: Number(product.price),
              imageUrl: product.images[0]?.url ?? null,
            }}
            variants={product.variants}
          />
        </div>
      </div>

      {relatedProducts.length > 0 && (
        <div>
          <h2 className="mb-4 font-[family-name:var(--font-display)] text-lg font-semibold text-ink-900 dark:text-ink-50">
            منتجات مشابهة
          </h2>
          <div className="grid grid-cols-2 gap-x-4 gap-y-7 sm:grid-cols-4">
            {relatedProducts.map((p) => (
              <ProductCard
                key={p.id}
                product={{
                  slug: p.slug,
                  name: p.name,
                  price: Number(p.price),
                  compareAtPrice: p.compareAtPrice ? Number(p.compareAtPrice) : null,
                  imageUrl: p.images[0]?.url ?? null,
                }}
              />
            ))}
          </div>
        </div>
      )}
    </main>
  );
}
