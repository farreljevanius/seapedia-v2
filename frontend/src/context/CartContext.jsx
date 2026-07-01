import { createContext, useContext, useState, useCallback } from 'react';
import { api } from '../utils/api';
import { useAuth } from './AuthContext';

const CartContext = createContext(null);

export function CartProvider({ children }) {
  const [cart, setCart] = useState(null);
  const { user } = useAuth();

  const refreshCart = useCallback(async () => {
    if (!user || user.activeRole !== 'BUYER') {
      setCart(null);
      return;
    }
    try {
      const data = await api.get('/buyer/cart');
      setCart(data);
    } catch {
      setCart(null);
    }
  }, [user]);

  const itemCount = cart?.summary?.itemCount ?? 0;

  return (
    <CartContext.Provider value={{ cart, refreshCart, itemCount }}>{children}</CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error('useCart must be used within CartProvider');
  return ctx;
}
