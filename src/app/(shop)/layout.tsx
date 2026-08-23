// src/app/(shop)/layout.tsx
import { Header } from "@/components/shop/Header";
import { CartDrawer } from "@/components/shop/CartDrawer";
import { AnnouncementBar } from "@/components/shop/AnnouncementBar";
import { MobileBottomNav } from "@/components/shop/MobileBottomNav";
import { WhatsAppFAB } from "@/components/shop/WhatsAppFAB";

export default function ShopLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      {/* حاوية لاصقة واحدة تضم الشريط الإعلاني + الهيدر كوحدة — تفادي حساب
          إزاحة top يدويًا بين مكوّنين لاصقين منفصلين */}
      <div className="sticky top-0 z-50">
        <AnnouncementBar />
        <Header />
      </div>

      {/* pb-16 يفسح المجال لشريط التنقّل السفلي على الجوال فلا يغطّي المحتوى */}
      <div className="pb-16 md:pb-0">{children}</div>

      <CartDrawer />
      <MobileBottomNav />
      <WhatsAppFAB />
    </>
  );
}
