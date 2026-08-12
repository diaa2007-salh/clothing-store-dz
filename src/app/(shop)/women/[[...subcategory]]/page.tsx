// src/app/(shop)/women/[[...subcategory]]/page.tsx
import { CategoryBrowsePage, type BrowseSearchParams } from "@/components/shop/CategoryBrowsePage";

export default async function WomenPage({
  params,
  searchParams,
}: {
  params: Promise<{ subcategory?: string[] }>;
  searchParams: Promise<BrowseSearchParams>;
}) {
  const { subcategory } = await params;
  const resolvedSearchParams = await searchParams;

  return (
    <CategoryBrowsePage gender="WOMEN" subcategorySlug={subcategory?.[0]} searchParams={resolvedSearchParams} />
  );
}
