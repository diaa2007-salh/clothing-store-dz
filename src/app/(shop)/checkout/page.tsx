// src/app/(shop)/checkout/page.tsx
import type { Metadata } from "next";
import { CheckoutForm } from "@/components/checkout/CheckoutForm";

export const metadata: Metadata = {
  title: "إتمام الطلب",
};

export default function CheckoutPage() {
  return (
    <main className="min-h-dvh bg-paper dark:bg-ink-950">
      <CheckoutForm />
    </main>
  );
}
