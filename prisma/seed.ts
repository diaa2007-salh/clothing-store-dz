// prisma/seed.ts
//
// يعبّئ: مستخدم إدارة أول + الـ 58 ولاية والـ 1541 بلدية كاملةً + أسعار
// توصيل مبدئية (Placeholder) لكل ولاية + شجرة الفئات كاملةً (رجالي/نسائي
// وفئاتهما الفرعية) + منتجات تجريبية (Mock) للاختبار المحلي.
//
// بيانات الولايات/البلديات مصدرها نفس ملفي JSON التي تستعملها القوائم
// المنسدلة في صفحة الـ Checkout مباشرة (src/lib/data/) — نفس المصدر بالضبط،
// لضمان تطابق تام بين المعرّفات في قاعدة البيانات والواجهة.
//
// ⚠️ اعتبارًا من يونيو 2026 رفعت الجزائر عدد الولايات رسميًا من 58 إلى 69
// (القانون 06-26)، مع فترة انتقالية للصلاحيات تمتد إلى 31 ديسمبر 2026. هذا
// السكربت يستعمل نظام الـ 58 ولاية المعتمد وقت طلبكم الأصلي — وهو أيضًا
// النظام الذي لا تزال عليه أغلب شركات التوصيل عمليًا خلال الفترة الانتقالية.
// التحويل لاحقًا إلى نظام الـ69 هو تحديث بيانات فقط (لا يمس schema.prisma).
//
// التشغيل: npx prisma db seed
// (تذكير: بداية من Prisma v7 هذا الأمر لم يعد يُشغَّل تلقائيًا بعد migrate dev/reset)

import "dotenv/config";
import bcrypt from "bcryptjs";
import { PrismaClient } from "../src/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import wilayas from "../src/lib/data/algeria-wilayas.json";
import communes from "../src/lib/data/algeria-communes.json";
import { CATALOG } from "./seed-data/catalog";

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
const prisma = new PrismaClient({ adapter });

async function seedAdmin() {
  // ⚠️ كلمة مرور مبدئية فقط. غيّرها فورًا بعد أول تسجيل دخول عبر
  // /admin/settings (يُبنى في مرحلة قادمة) أو عبر Prisma Studio مباشرة.
  const initialPassword = process.env.ADMIN_INITIAL_PASSWORD ?? "ChangeMe123!";
  const hashedPassword = await bcrypt.hash(initialPassword, 12);

  await prisma.user.upsert({
    where: { email: "admin@store.dz" },
    update: {},
    create: {
      email: "admin@store.dz",
      name: "Admin",
      password: hashedPassword,
      role: "ADMIN",
    },
  });
  console.log(`✅ مستخدم إدارة: admin@store.dz — بكلمة مرور "${initialPassword}" (غيّرها فورًا)`);
}

async function seedLocations() {
  await prisma.wilaya.createMany({ data: wilayas, skipDuplicates: true });
  console.log(`✅ ${wilayas.length} ولاية`);

  await prisma.commune.createMany({ data: communes, skipDuplicates: true });
  console.log(`✅ ${communes.length} بلدية`);
}

async function seedShippingRates() {
  // قيم مبدئية موحّدة (Placeholder) لكل الولايات — لا تعكس أسعارًا حقيقية من
  // أي شركة توصيل. اضبطوها لاحقًا لكل ولاية من /admin/shipping (مرحلة قادمة)
  // أو عبر Prisma Studio مباشرة حتى ذلك الحين.
  const DEFAULT_HOME_FEE = 600;
  const DEFAULT_DESK_FEE = 400;

  await prisma.shippingRate.createMany({
    data: wilayas.map((w) => ({
      wilayaId: w.id,
      homeFee: DEFAULT_HOME_FEE,
      deskFee: DEFAULT_DESK_FEE,
      isDeskAvailable: true,
    })),
    skipDuplicates: true,
  });
  console.log(`✅ أسعار توصيل مبدئية لكل الولايات (${DEFAULT_HOME_FEE} منزل / ${DEFAULT_DESK_FEE} مكتب دج — عدّلوها لاحقًا)`);
}

async function seedCatalog() {
  let categoryCount = 0;
  let productCount = 0;

  for (const [rootIndex, root] of CATALOG.entries()) {
    const rootCategory = await prisma.category.upsert({
      where: { slug: root.slug },
      update: {},
      create: { name: root.name, slug: root.slug, displayOrder: rootIndex },
    });
    categoryCount++;

    for (const [subIndex, sub] of root.subcategories.entries()) {
      const subCategory = await prisma.category.upsert({
        where: { slug: sub.slug },
        update: {},
        create: {
          name: sub.name,
          slug: sub.slug,
          parentId: rootCategory.id,
          displayOrder: subIndex,
        },
      });
      categoryCount++;

      for (const p of sub.products) {
        await prisma.product.upsert({
          where: { slug: p.slug },
          update: {},
          create: {
            name: p.name,
            slug: p.slug,
            description: p.description,
            price: p.price,
            compareAtPrice: p.compareAtPrice,
            categoryId: subCategory.id,
            gender: root.gender,
            isFeatured: p.isFeatured ?? false,
            images: {
              create: [
                {
                  url: `https://picsum.photos/seed/${p.imageSeed}/800/1000`,
                  altText: p.name,
                  displayOrder: 0,
                },
              ],
            },
            variants: { create: p.variants },
          },
        });
        productCount++;
      }
    }
  }

  console.log(`✅ ${categoryCount} فئة (جذر + فرعية) و ${productCount} منتج تجريبي`);
}

async function seedStoreSettings() {
  await prisma.storeSettings.upsert({
    where: { id: 1 },
    update: {},
    create: { id: 1, antiFraudEnabled: true },
  });
  console.log("✅ إعدادات المتجر (StoreSettings) — مكافحة الاحتيال مفعَّلة افتراضيًا");
}

async function main() {
  await seedAdmin();
  await seedLocations();
  await seedShippingRates();
  await seedStoreSettings();
  await seedCatalog();
  console.log("✅ Seed اكتمل بالكامل");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
