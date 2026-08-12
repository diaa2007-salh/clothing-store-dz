// src/app/admin/(protected)/settings/page.tsx
import { prisma } from "@/lib/prisma";
import { getStoreSettings } from "@/lib/settings";
import { PasswordForm } from "./PasswordForm";
import { AntiFraudToggle } from "./AntiFraudToggle";
import { ShippingRatesForm, type WilayaRateRow } from "./ShippingRatesForm";

export default async function SettingsPage() {
  const [settings, wilayas] = await Promise.all([
    getStoreSettings(),
    prisma.wilaya.findMany({ orderBy: { id: "asc" }, include: { shippingRate: true } }),
  ]);

  const rateRows: WilayaRateRow[] = wilayas.map((w) => ({
    id: w.id,
    code: w.code,
    name: w.name,
    homeFee: Number(w.shippingRate?.homeFee ?? 0),
    deskFee: Number(w.shippingRate?.deskFee ?? 0),
    isDeskAvailable: w.shippingRate?.isDeskAvailable ?? true,
  }));

  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <h1 className="font-[family-name:var(--font-display)] text-xl font-semibold text-ink-900 dark:text-ink-50">
        الإعدادات
      </h1>

      <section className="space-y-3">
        <h2 className="text-sm font-semibold text-ink-600 dark:text-ink-100/70">الأمان</h2>
        <PasswordForm />
      </section>

      <section className="space-y-3">
        <h2 className="text-sm font-semibold text-ink-600 dark:text-ink-100/70">مكافحة الاحتيال</h2>
        <AntiFraudToggle initialEnabled={settings.antiFraudEnabled} />
      </section>

      <section className="space-y-3">
        <h2 className="text-sm font-semibold text-ink-600 dark:text-ink-100/70">أسعار التوصيل حسب الولاية</h2>
        <ShippingRatesForm rows={rateRows} />
      </section>
    </div>
  );
}
