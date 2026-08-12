// src/app/admin/(protected)/products/[id]/page.tsx
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { ProductForm, type ProductFormValues } from "../ProductForm";
import { getCategoryOptions } from "../get-category-options";

export default async function EditProductPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  const [product, categoryOptions] = await Promise.all([
    prisma.product.findUnique({
      where: { id },
      include: { variants: true, images: { orderBy: { displayOrder: "asc" } } },
    }),
    getCategoryOptions(),
  ]);

  if (!product) notFound();

  const initialValues: ProductFormValues = {
    id: product.id,
    name: product.name,
    slug: product.slug,
    description: product.description ?? "",
    price: Number(product.price),
    compareAtPrice: product.compareAtPrice ? Number(product.compareAtPrice) : null,
    sku: product.sku ?? "",
    categoryId: product.categoryId,
    season: product.season ?? "",
    isActive: product.isActive,
    isFeatured: product.isFeatured,
    variants: product.variants.map((v) => ({
      size: v.size ?? "",
      color: v.color ?? "",
      colorHex: v.colorHex ?? "",
      stock: v.stock,
    })),
    images: product.images.map((img) => ({ id: img.id, url: img.url })),
  };

  return (
    <div className="space-y-5">
      <div className="flex items-center gap-3">
        <Link
          href="/admin/products"
          className="flex size-8 items-center justify-center rounded-lg border border-ink-100 hover:bg-ink-50 dark:border-ink-700 dark:hover:bg-ink-800"
        >
          <ArrowRight className="size-4" />
        </Link>
        <h1 className="font-[family-name:var(--font-display)] text-xl font-semibold text-ink-900 dark:text-ink-50">
          {product.name}
        </h1>
      </div>

      <ProductForm initialValues={initialValues} categoryOptions={categoryOptions} />
    </div>
  );
}
