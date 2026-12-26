import { createContext, useContext, useEffect, useState } from 'react';
import { priceOf } from '../utils/money';

const CartContext = createContext(null);
const STORAGE_KEY = 'organatural_cart';

// One cart line per product + variant (e.g. Date Bite 400g and 800g are separate lines).
const lineKey = (productId, variant) => `${productId}::${variant || ''}`;

export function CartProvider({ children }) {
  const [items, setItems] = useState(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
      return saved.map((i) => ({ ...i, key: i.key || lineKey(i.productId, i.variant) }));
    } catch {
      return [];
    }
  });
  const [lastAdded, setLastAdded] = useState(null);
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  }, [items]);

  const addItem = (product, quantity = 1, variant = null) => {
    const key = lineKey(product.id, variant?.name);
    const line = {
      key,
      productId: product.id,
      slug: product.slug,
      title: product.title,
      variant: variant?.name || null,
      price: priceOf(product, variant).now,
      image: product.images?.[0]?.url || null,
      quantity,
    };
    setItems((prev) => {
      const existing = prev.find((i) => i.key === key);
      if (existing) return prev.map((i) => (i.key === key ? { ...i, quantity: i.quantity + quantity } : i));
      return [...prev, line];
    });
    setLastAdded(line);
    setDrawerOpen(true);
  };

  const removeItem = (key) => setItems((prev) => prev.filter((i) => i.key !== key));

  const updateQuantity = (key, quantity) => {
    if (quantity <= 0) return removeItem(key);
    setItems((prev) => prev.map((i) => (i.key === key ? { ...i, quantity } : i)));
  };

  const clearCart = () => setItems([]);
  const dismissLastAdded = () => setLastAdded(null);
  const openDrawer = () => setDrawerOpen(true);
  const closeDrawer = () => setDrawerOpen(false);

  const subtotal = items.reduce((sum, i) => sum + i.price * i.quantity, 0);
  const totalItems = items.reduce((sum, i) => sum + i.quantity, 0);

  return (
    <CartContext.Provider
      value={{
        items,
        addItem,
        updateQuantity,
        removeItem,
        clearCart,
        subtotal,
        totalItems,
        lastAdded,
        dismissLastAdded,
        drawerOpen,
        openDrawer,
        closeDrawer,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  return useContext(CartContext);
}
