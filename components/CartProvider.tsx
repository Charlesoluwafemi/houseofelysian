
"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

export type CartOption = {
  name: string;
  value: string;
};

export type CartItem = {
  productId: string;
  slug: string;
  name: string;
  variantId: string;
  sku: string;
  price: number;
  image: string;
  selectedOptions: CartOption[];
  quantity: number;
};

type CartContextType = {
  items: CartItem[];
  itemCount: number;
  subtotal: number;
  hydrated: boolean;
  addToCart: (item: Omit<CartItem, "quantity">, quantity?: number) => void;
  updateQuantity: (variantId: string, quantity: number) => void;
  removeFromCart: (variantId: string) => void;
  clearCart: () => void;
};

const CartContext = createContext<CartContextType | undefined>(undefined);

const STORAGE_KEY = "everything-hair-cart";

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    try {
      const storedCart = localStorage.getItem(STORAGE_KEY);

      if (storedCart) {
        const parsedCart = JSON.parse(storedCart);

        if (Array.isArray(parsedCart)) {
          setItems(parsedCart);
        }
      }
    } catch (error) {
      console.error("Could not load shopping cart:", error);
    } finally {
      setHydrated(true);
    }
  }, []);

  useEffect(() => {
    if (!hydrated) return;

    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    } catch (error) {
      console.error("Could not save shopping cart:", error);
    }
  }, [items, hydrated]);

  const addToCart = useCallback(
    (item: Omit<CartItem, "quantity">, quantity = 1) => {
      const safeQuantity = Math.max(1, Math.floor(quantity));

      setItems((currentItems) => {
        const existingItem = currentItems.find(
          (cartItem) => cartItem.variantId === item.variantId
        );

        if (existingItem) {
          return currentItems.map((cartItem) =>
            cartItem.variantId === item.variantId
              ? {
                  ...cartItem,
                  quantity: cartItem.quantity + safeQuantity,
                }
              : cartItem
          );
        }

        return [
          ...currentItems,
          {
            ...item,
            quantity: safeQuantity,
          },
        ];
      });
    },
    []
  );

  const updateQuantity = useCallback(
    (variantId: string, quantity: number) => {
      const safeQuantity = Math.floor(quantity);

      if (safeQuantity <= 0) {
        setItems((currentItems) =>
          currentItems.filter((item) => item.variantId !== variantId)
        );
        return;
      }

      setItems((currentItems) =>
        currentItems.map((item) =>
          item.variantId === variantId
            ? { ...item, quantity: safeQuantity }
            : item
        )
      );
    },
    []
  );

  const removeFromCart = useCallback((variantId: string) => {
    setItems((currentItems) =>
      currentItems.filter((item) => item.variantId !== variantId)
    );
  }, []);

  const clearCart = useCallback(() => {
    setItems([]);
  }, []);

  const itemCount = useMemo(
    () => items.reduce((total, item) => total + item.quantity, 0),
    [items]
  );

  const subtotal = useMemo(
    () =>
      items.reduce(
        (total, item) => total + item.price * item.quantity,
        0
      ),
    [items]
  );

  const value = useMemo(
    () => ({
      items,
      itemCount,
      subtotal,
      hydrated,
      addToCart,
      updateQuantity,
      removeFromCart,
      clearCart,
    }),
    [
      items,
      itemCount,
      subtotal,
      hydrated,
      addToCart,
      updateQuantity,
      removeFromCart,
      clearCart,
    ]
  );

  return (
    <CartContext.Provider value={value}>
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const context = useContext(CartContext);

  if (!context) {
    throw new Error("useCart must be used inside CartProvider");
  }

  return context;
}
