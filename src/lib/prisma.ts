// src/lib/prisma.ts
//
// Prisma ORM v7 أزال محرك Rust المُدمج، وأصبح على كل مشروع أن يزوّد الاتصال
// بقاعدة البيانات عبر "Driver Adapter" صريح. بالنسبة لـ PostgreSQL، هذا يعني
// تثبيت الحزمتين: @prisma/adapter-pg و pg.
//
//   npm install @prisma/client @prisma/adapter-pg pg
//
// و PrismaClient تُستورد الآن من مجلد الإخراج المُولَّد (output) في schema.prisma
// (../src/generated/prisma) وليس من الحزمة العامة "@prisma/client".

import { PrismaClient } from "@/generated/prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";

const adapter = new PrismaPg({
  connectionString: process.env.DATABASE_URL,
  // بعض مزوّدي الاستضافة (مثال: بعض إعدادات Supabase/Neon) تتطلب هذا في الإنتاج
  // إن ظهر الخطأ P1010 المتعلق بشهادة SSL بعد الترقية لـ v7:
  // ssl: { rejectUnauthorized: false },
});

// نمط الـ singleton المعتاد مع Next.js: نمنع إنشاء اتصال جديد بقاعدة البيانات
// عند كل Hot Reload في وضع التطوير.
const globalForPrisma = globalThis as unknown as {
  prisma?: PrismaClient;
};

export const prisma: PrismaClient =
  globalForPrisma.prisma ?? new PrismaClient({ adapter });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
