import { createContext, useContext, useEffect, useState } from 'react';
import api from '../api/client';
import { useAuth } from './AuthContext';

const WishlistContext = createContext(null);

export function WishlistProvider({ children }) {
  const { customer } = useAuth();
  const [productIds, setProductIds] = useState(new Set());
  const [loaded, setLoaded] = useState(false);

  const refresh = () => {
    if (!customer) {
      setProductIds(new Set());
      setLoaded(true);
      return;
    }
    api.get('/wishlist/my')
      .then((res) => {
        setProductIds(new Set(res.data.map((item) => item.productId)));
      })
      .catch(() => setProductIds(new Set()))
      .finally(() => setLoaded(true));
  };

  useEffect(refresh, [customer]);

  const isWishlisted = (productId) => productIds.has(productId);

  const toggleWishlist = async (productId) => {
    if (!customer) return false;
    if (productIds.has(productId)) {
      await api.delete(`/wishlist/${productId}`);
      setProductIds((prev) => {
        const next = new Set(prev);
        next.delete(productId);
        return next;
      });
    } else {
      await api.post('/wishlist', { productId });
      setProductIds((prev) => new Set(prev).add(productId));
    }
    return true;
  };

  return (
    <WishlistContext.Provider value={{ isWishlisted, toggleWishlist, loaded, refresh }}>
      {children}
    </WishlistContext.Provider>
  );
}

export function useWishlist() {
  return useContext(WishlistContext);
}
