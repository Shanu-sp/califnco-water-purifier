import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { CartItem, Product } from '@/src/types';
import { useAuth } from '@/src/context/AuthContext';

interface CartContextValue {
  items: CartItem[];
  totalItems: number;
  subtotal: number;
  retailTotal: number;
  dealerSavings: number;
  getEffectivePrice: (product: Product) => number;
  addToCart: (product: Product, quantity?: number) => void;
  updateQuantity: (productId: string, quantity: number) => void;
  removeFromCart: (productId: string) => void;
  clearCart: () => void;
}

const CART_STORAGE_KEY = 'califnco_cart_v1';

const CartContext = createContext<CartContextValue>({} as CartContextValue);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const { isApprovedDealer } = useAuth();
  const [items, setItems] = useState<CartItem[]>([]);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(CART_STORAGE_KEY)
      .then((raw) => {
        if (raw) {
          const parsed = JSON.parse(raw) as CartItem[];
          if (Array.isArray(parsed)) setItems(parsed);
        }
      })
      .catch(() => {})
      .finally(() => setHydrated(true));
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    AsyncStorage.setItem(CART_STORAGE_KEY, JSON.stringify(items)).catch(() => {});
  }, [items, hydrated]);

  const getEffectivePrice = (product: Product) => {
    return isApprovedDealer ? product.wholesalePrice : product.retailPrice;
  };

  const addToCart = (product: Product, quantity = 1) => {
    const qtyToAdd = Math.max(1, quantity);
    setItems((prev) => {
      const idx = prev.findIndex((i) => i.product.id === product.id);
      if (idx === -1) {
        return [...prev, { product, quantity: Math.min(qtyToAdd, Math.max(1, product.stock)) }];
      }
      const next = [...prev];
      const updatedQty = Math.min(next[idx].quantity + qtyToAdd, Math.max(1, product.stock));
      next[idx] = { product, quantity: updatedQty };
      return next;
    });
  };

  const updateQuantity = (productId: string, quantity: number) => {
    if (quantity <= 0) {
      removeFromCart(productId);
      return;
    }
    setItems((prev) =>
      prev.map((item) =>
        item.product.id === productId
          ? { ...item, quantity: Math.min(quantity, Math.max(1, item.product.stock)) }
          : item
      )
    );
  };

  const removeFromCart = (productId: string) => {
    setItems((prev) => prev.filter((item) => item.product.id !== productId));
  };

  const clearCart = () => {
    setItems([]);
  };

  const summary = useMemo(() => {
    let totalItems = 0;
    let subtotal = 0;
    let retailTotal = 0;

    for (const item of items) {
      totalItems += item.quantity;
      const unitPrice = isApprovedDealer ? item.product.wholesalePrice : item.product.retailPrice;
      subtotal += unitPrice * item.quantity;
      retailTotal += item.product.retailPrice * item.quantity;
    }

    return {
      totalItems,
      subtotal,
      retailTotal,
      dealerSavings: Math.max(0, retailTotal - subtotal),
    };
  }, [items, isApprovedDealer]);

  return (
    <CartContext.Provider
      value={{
        items,
        ...summary,
        getEffectivePrice,
        addToCart,
        updateQuantity,
        removeFromCart,
        clearCart,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  return useContext(CartContext);
}
