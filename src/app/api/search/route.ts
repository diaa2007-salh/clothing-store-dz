// src/app/api/search/route.ts
//
// بحث بسيط بالاسم (contains, case-insensitive) — كافٍ لحجم كتالوج متجر ملابس
// عادي. لو تجاوز الكتالوج بضع آلاف منتج مستقبلًا، فكّروا في Meilisearch/Typesense
// بدل تحميل قاعدة البيانات مباشرة بكل كتابة حرف.

import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET(request: NextRequest) {
  const q = request.nextUrl.searchParams.get("q")?.trim() ?? "";

  if (q.length < 2) {
    return NextResponse.json({ success: true, results: [] });
  }

  const products = await prisma.product.findMany({
    where: { isActive: true, name: { contains: q, mode: "insensitive" } },
    take: 6,
    orderBy: { salesCount: "desc" },
    include: { images: { take: 1, orderBy: { displayOrder: "asc" } } },
  });

  return NextResponse.json({
    success: true,
    results: products.map((p) => ({
      slug: p.slug,
      name: p.name,
      price: Number(p.price),
      imageUrl: p.images[0]?.url ?? null,
    })),
  });
}
