// src/store/cart-store.ts
//
// سلة بسيطة في الذاكرة (بدون localStorage — يتصفح المتجر أغلب الزبائن من رابط
// مباشر لمنتج واحد ثم "اطلب الآن"، فسلة تدوم بين الجلسات ليست ضرورية هنا).
// تدعم عنصرًا واحدًا (تدفق "اطلب الآن" المباشر) أو عدة عناصر بلا أي تعديل.
//
// npm install zustand

import { create } from "zustand";

export interface CartItem {
  productId: string;
  variantId?: string;
  name: string;
  image?: string;
  price: number;
  size?: string;
  color?: string;
  quantity: number;
  stock?: number; // للحد الأقصى في مُدرِّج الكمية، إن توفّر
}

interface CartState {
  items: CartItem[];
  isOpen: boolean;
  addItem: (item: Omit<CartItem, "quantity">, quantity?: number) => void;
  removeItem: (productId: string, variantId?: string) => void;
  setQuantity: (productId: string, variantId: string | undefined, quantity: number) => void;
  clear: () => void;
  openCart: () => void;
  closeCart: () => void;
}

function sameLine(a: CartItem, productId: string, variantId?: string) {
  return a.productId === productId && a.variantId === variantId;
}

export const useCartStore = create<CartState>((set) => ({
  items: [],
  isOpen: false,

  addItem: (item, quantity = 1) =>
    set((state) => {
      const existing = state.items.find((i) => sameLine(i, item.productId, item.variantId));
      if (existing) {
        return {
          items: state.items.map((i) =>
            sameLine(i, item.productId, item.variantId)
              ? { ...i, quantity: i.quantity + quantity }
              : i
          ),
        };
      }
      return { items: [...state.items, { ...item, quantity }] };
    }),

  removeItem: (productId, variantId) =>
    set((state) => ({
      items: state.items.filter((i) => !sameLine(i, productId, variantId)),
    })),

  setQuantity: (productId, variantId, quantity) =>
    set((state) => {
      if (quantity < 1) {
        return { items: state.items.filter((i) => !sameLine(i, productId, variantId)) };
      }
      return {
        items: state.items.map((i) =>
          sameLine(i, productId, variantId) ? { ...i, quantity } : i
        ),
      };
    }),

  clear: () => set({ items: [] }),
  openCart: () => set({ isOpen: true }),
  closeCart: () => set({ isOpen: false }),
}));

// Selectors جاهزة — تُغني عن إعادة حساب المجاميع في كل مكوّن يستعملها
export const selectCartCount = (state: CartState) =>
  state.items.reduce((sum, i) => sum + i.quantity, 0);

export const selectCartTotal = (state: CartState) =>
  state.items.reduce((sum, i) => sum + i.price * i.quantity, 0);
