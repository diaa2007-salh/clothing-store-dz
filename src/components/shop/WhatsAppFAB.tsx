"use client";

// src/components/shop/WhatsAppFAB.tsx

import { usePathname } from "next/navigation";
import { MessageCircle } from "lucide-react";
import { WHATSAPP_NUMBER } from "@/lib/config/shop";

export function WhatsAppFAB() {
  const pathname = usePathname();
  if (pathname === "/checkout") return null; // لا نشتّت الزبون أثناء الدفع

  return (
    <a
      href={`https://wa.me/${WHATSAPP_NUMBER}`}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="تواصل معنا عبر واتساب"
      className="fixed bottom-20 end-4 z-30 flex size-14 items-center justify-center rounded-full bg-success-600 text-white shadow-lg shadow-success-600/30 transition-transform hover:scale-105 md:bottom-6"
    >
      <MessageCircle className="size-6" fill="currentColor" />
    </a>
  );
}
