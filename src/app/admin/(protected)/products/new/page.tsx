// src/app/admin/(protected)/products/new/page.tsx
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { prisma } from "@/lib/prisma";
import { ProductForm, type CategoryOption } from "../ProductForm";
import { getCategoryOptions } from "../get-category-options";

export default async function NewProductPage() {
  const categoryOptions = await getCategoryOptions();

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
          منتج جديد
        </h1>
      </div>

      <ProductForm categoryOptions={categoryOptions} />
    </div>
  );
}
