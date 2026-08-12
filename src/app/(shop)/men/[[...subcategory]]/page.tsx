// src/app/(shop)/men/[[...subcategory]]/page.tsx
//
// [[...subcategory]] (catch-all اختياري) يطابق كلا من /men و /men/shirts
// بملف واحد، بدل صفحتين منفصلتين بنفس المنطق تقريبًا.

import { CategoryBrowsePage, type BrowseSearchParams } from "@/components/shop/CategoryBrowsePage";

export default async function MenPage({
  params,
  searchParams,
}: {
  params: Promise<{ subcategory?: string[] }>;
  searchParams: Promise<BrowseSearchParams>;
}) {
  const { subcategory } = await params;
  const resolvedSearchParams = await searchParams;

  return (
    <CategoryBrowsePage gender="MEN" subcategorySlug={subcategory?.[0]} searchParams={resolvedSearchParams} />
  );
}
