// src/app/(shop)/layout.tsx
import { Header } from "@/components/shop/Header";
import { CartDrawer } from "@/components/shop/CartDrawer";

export default function ShopLayout({ children }: { children: React.ReactNode }) {
  return (
    <>
      <Header />
      {children}
      <CartDrawer />
    </>
  );
}
