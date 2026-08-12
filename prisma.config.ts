// prisma.config.ts
// بداية من Prisma ORM v7، هذا الملف هو المصدر الرسمي لإعدادات الـ CLI،
// بما فيها رابط الاتصال بقاعدة البيانات (لم يعد يُكتب داخل schema.prisma).
import "dotenv/config";
import { defineConfig, env } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
    seed: "tsx prisma/seed.ts",
  },
  datasource: {
    url: env("DATABASE_URL"),
  },
});
