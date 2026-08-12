// src/app/admin/layout.tsx
import { redirect } from "next/navigation";
import { getCurrentAdminUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { AdminNav } from "@/components/admin/AdminNav";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  // فحص الصلاحية الفعلي (يستعلم عن قاعدة البيانات: isActive، الدور...) —
  // src/proxy.ts تحقق فقط من صحة توقيع الجلسة قبل الوصول إلى هنا أصلًا
  const user = await getCurrentAdminUser();
  if (!user) redirect("/admin/login");

  const pendingShadowCount = await prisma.shadowOrder.count({
    where: { status: "PENDING_REVIEW" },
  });

  return (
    <div className="flex min-h-dvh bg-paper dark:bg-ink-950">
      <AdminNav userName={user.name} role={user.role} pendingShadowCount={pendingShadowCount} />
      <main className="min-w-0 flex-1 p-6 md:p-8">{children}</main>
    </div>
  );
}
