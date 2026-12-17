import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import type {
  CartItem,
  ClothingSize,
  Coupon,
  CustomerAccount,
  DeliverySettings,
  Order,
  Product,
} from '../types.ts';
import { isStaticHost, safeJson, withBase } from '../utils/format.ts';

interface ShopFilterPreset {
  category?: string;
  tag?: string;
  search?: string;
  saleOnly?: boolean;
  newOnly?: boolean;
}

interface StoreContextValue {
  route: string;
  navigate: (path: string, preset?: ShopFilterPreset) => void;
  shopPreset: ShopFilterPreset;
  setShopPreset: (preset: ShopFilterPreset) => void;

  products: Product[];
  loadingProducts: boolean;
  refreshProducts: () => Promise<void>;

  deliverySettings: DeliverySettings;
  refreshDeliverySettings: () => Promise<void>;

  cart: CartItem[];
  cartCount: number;
  cartSubtotal: number;
  addToCart: (product: Product, size: ClothingSize, colorName: string, quantity?: number, openDrawer?: boolean) => void;
  updateCartQuantity: (productId: string, size: ClothingSize, colorName: string, quantity: number) => void;
  removeFromCart: (productId: string, size: ClothingSize, colorName: string) => void;
  clearCart: () => void;

  appliedCoupon: { coupon: Coupon; discount: number } | null;
  applyCouponCode: (code: string) => Promise<{ ok: boolean; message: string }>;
  removeCoupon: () => void;

  wishlistIds: string[];
  toggleWishlist: (productId: string) => void;

  customer: CustomerAccount | null;
  customerToken: string | null;
  loginCustomer: (token: string, customer: CustomerAccount) => void;
  logoutCustomer: () => void;
  refreshCustomer: () => Promise<void>;

  adminToken: string | null;
  setAdminToken: (token: string | null) => void;

  lastOrder: Order | null;
  setLastOrder: (order: Order | null) => void;

  quickViewProduct: Product | null;
  setQuickViewProduct: (product: Product | null) => void;
  isCartDrawerOpen: boolean;
  setIsCartDrawerOpen: (open: boolean) => void;
  isSearchOpen: boolean;
  setIsSearchOpen: (open: boolean) => void;
  isSizeGuideOpen: boolean;
  setIsSizeGuideOpen: (open: boolean) => void;

  toast: { text: string; type: 'success' | 'error' } | null;
  showToast: (text: string, type?: 'success' | 'error') => void;
}

const DEFAULT_DELIVERY: DeliverySettings = {
  standardFee: 199,
  freeShippingThreshold: 4999,
  standardEstimateDays: '5–7 business days',
  expressFee: 499,
  expressEstimateDays: '2–3 business days',
  codEnabled: true,
  codFee: 0,
};

const StoreContext = createContext<StoreContextValue | null>(null);

const GUEST_CART_KEY = 'maksad_guest_cart_v1';
const GUEST_WISHLIST_KEY = 'maksad_guest_wishlist_v1';

function normalizeRoute(pathname: string): string {
  const base = (import.meta.env?.BASE_URL || '/').replace(/\/+$/, '');
  let p = pathname || '/';
  if (base && p.startsWith(base)) {
    p = p.slice(base.length) || '/';
  }
  if (p === '/index.html') {
    p = '/';
  }
  if (p.length > 1 && p.endsWith('/')) {
    p = p.replace(/\/+$/, '');
  }
  return p.startsWith('/') ? p : `/${p}`;
}

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [route, setRoute] = useState<string>(() => normalizeRoute(window.location.pathname));
  const [shopPreset, setShopPreset] = useState<ShopFilterPreset>({});

  const [products, setProducts] = useState<Product[]>([]);
  const [loadingProducts, setLoadingProducts] = useState(true);
  const [deliverySettings, setDeliverySettings] = useState<DeliverySettings>(DEFAULT_DELIVERY);

  const [cart, setCart] = useState<CartItem[]>(() => {
    try {
      const saved = localStorage.getItem(GUEST_CART_KEY);
      return saved ? (JSON.parse(saved) as CartItem[]) : [];
    } catch {
      return [];
    }
  });

  const [wishlistIds, setWishlistIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(GUEST_WISHLIST_KEY);
      return saved ? (JSON.parse(saved) as string[]) : [];
    } catch {
      return [];
    }
  });

  // Security rule: keep auth Bearer tokens in React memory only (never localStorage/sessionStorage)
  const [customerToken, setCustomerToken] = useState<string | null>(null);
  const [customer, setCustomer] = useState<CustomerAccount | null>(null);
  const [adminToken, setAdminToken] = useState<string | null>(null);

  const [appliedCoupon, setAppliedCoupon] = useState<{ coupon: Coupon; discount: number } | null>(null);
  const [lastOrder, setLastOrder] = useState<Order | null>(null);

  const [quickViewProduct, setQuickViewProduct] = useState<Product | null>(null);
  const [isCartDrawerOpen, setIsCartDrawerOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isSizeGuideOpen, setIsSizeGuideOpen] = useState(false);
  const [toast, setToast] = useState<{ text: string; type: 'success' | 'error' } | null>(null);

  const showToast = useCallback((text: string, type: 'success' | 'error' = 'success') => {
    setToast({ text, type });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(t);
  }, [toast]);

  const navigate = useCallback((path: string, preset?: ShopFilterPreset) => {
    const cleanPath = normalizeRoute(path);
    if (preset) {
      setShopPreset(preset);
    } else if (cleanPath === '/shop') {
      setShopPreset({});
    }
    setRoute(cleanPath);
    window.history.pushState({}, '', withBase(cleanPath));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  useEffect(() => {
    const onPopState = () => {
      setRoute(normalizeRoute(window.location.pathname));
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const refreshProducts = useCallback(async () => {
    if (isStaticHost()) {
      setLoadingProducts(false);
      return;
    }
    try {
      setLoadingProducts(true);
      const res = await fetch(withBase('/api/products'));
      if (res.ok) {
        const data = await safeJson<{ products: Product[] }>(res);
        if (data?.products) {
          setProducts(data.products);
        }
      }
    } catch {
      // handled silently
    } finally {
      setLoadingProducts(false);
    }
  }, []);

  const refreshDeliverySettings = useCallback(async () => {
    if (isStaticHost()) return;
    try {
      const res = await fetch(withBase('/api/settings/delivery'));
      if (res.ok) {
        const data = await safeJson<{ settings: DeliverySettings }>(res);
        if (data?.settings) {
          setDeliverySettings(data.settings);
        }
      }
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    refreshProducts();
    refreshDeliverySettings();
  }, [refreshProducts, refreshDeliverySettings]);

  // Persist guest cart & sync signed-in cart
  useEffect(() => {
    try {
      localStorage.setItem(GUEST_CART_KEY, JSON.stringify(cart));
    } catch {
      // ignore storage quota errors
    }
    if (customerToken) {
      fetch('/api/cart', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${customerToken}`,
        },
        body: JSON.stringify({ cart }),
      }).catch(() => {});
    }
  }, [cart, customerToken]);

  useEffect(() => {
    try {
      localStorage.setItem(GUEST_WISHLIST_KEY, JSON.stringify(wishlistIds));
    } catch {
      // ignore
    }
  }, [wishlistIds]);

  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const cartSubtotal = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);

  // Recompute coupon discount dynamically if subtotal changes
  useEffect(() => {
    if (!appliedCoupon) return;
    const { coupon } = appliedCoupon;
    if (cartSubtotal < coupon.minOrderAmount) {
      setAppliedCoupon(null);
      return;
    }
    const newDiscount =
      coupon.type === 'percent'
        ? Math.round((cartSubtotal * coupon.value) / 100)
        : Math.min(cartSubtotal, Math.round(coupon.value));
    if (newDiscount !== appliedCoupon.discount) {
      setAppliedCoupon({ coupon, discount: newDiscount });
    }
  }, [cartSubtotal, appliedCoupon]);

  const addToCart = useCallback(
    (
      product: Product,
      size: ClothingSize,
      colorName: string,
      quantity = 1,
      openDrawer = true
    ) => {
      if (product.stock <= 0) {
        showToast('This piece is currently out of stock.', 'error');
        return;
      }
      const chosenColor =
        product.colors.find((c) => c.name === colorName) ||
        product.colors[0] || { name: 'Signature', hex: '#641C32' };

      setCart((prev) => {
        const idx = prev.findIndex(
          (i) => i.productId === product.id && i.size === size && i.color === chosenColor.name
        );
        if (idx >= 0) {
          const updated = [...prev];
          const nextQty = Math.min(product.stock, updated[idx].quantity + quantity);
          updated[idx] = { ...updated[idx], quantity: nextQty };
          return updated;
        }
        return [
          ...prev,
          {
            productId: product.id,
            slug: product.slug,
            name: product.name,
            image: product.images[0],
            price: product.price,
            originalPrice: product.originalPrice,
            size,
            color: chosenColor.name,
            colorHex: chosenColor.hex,
            quantity: Math.min(product.stock, quantity),
            fabric: product.fabric,
          },
        ];
      });

      showToast(`${product.name} (${size}) added to your bag`);
      if (openDrawer) {
        setIsCartDrawerOpen(true);
      }
    },
    [showToast]
  );

  const updateCartQuantity = useCallback(
    (productId: string, size: ClothingSize, colorName: string, quantity: number) => {
      if (quantity <= 0) {
        setCart((prev) =>
          prev.filter(
            (i) => !(i.productId === productId && i.size === size && i.color === colorName)
          )
        );
        return;
      }
      setCart((prev) =>
        prev.map((i) =>
          i.productId === productId && i.size === size && i.color === colorName
            ? { ...i, quantity: Math.min(10, quantity) }
            : i
        )
      );
    },
    []
  );

  const removeFromCart = useCallback(
    (productId: string, size: ClothingSize, colorName: string) => {
      setCart((prev) =>
        prev.filter(
          (i) => !(i.productId === productId && i.size === size && i.color === colorName)
        )
      );
    },
    []
  );

  const clearCart = useCallback(() => {
    setCart([]);
    setAppliedCoupon(null);
  }, []);

  const applyCouponCode = useCallback(
    async (code: string): Promise<{ ok: boolean; message: string }> => {
      const trimmed = code.trim().toUpperCase();
      if (!trimmed) return { ok: false, message: 'Enter a coupon code.' };
      try {
        const res = await fetch(
          withBase(`/api/coupons/validate?code=${encodeURIComponent(trimmed)}&subtotal=${cartSubtotal}`)
        );
        const data = await safeJson<{
          coupon?: Coupon;
          discount?: number;
          error?: string;
        }>(res);
        if (!res.ok || !data?.coupon) {
          return { ok: false, message: data?.error || 'Invalid coupon code.' };
        }
        setAppliedCoupon({ coupon: data.coupon, discount: data.discount || 0 });
        return {
          ok: true,
          message: `Code ${data.coupon.code} applied! You save ₹${(data.discount || 0).toLocaleString('en-IN')}.`,
        };
      } catch {
        return { ok: false, message: 'Could not validate coupon right now.' };
      }
    },
    [cartSubtotal]
  );

  const removeCoupon = useCallback(() => {
    setAppliedCoupon(null);
  }, []);

  const toggleWishlist = useCallback(
    async (productId: string) => {
      const exists = wishlistIds.includes(productId);
      setWishlistIds((prev) =>
        exists ? prev.filter((id) => id !== productId) : [...prev, productId]
      );
      showToast(exists ? 'Removed from wishlist' : 'Saved to wishlist');

      if (customerToken) {
        try {
          await fetch('/api/wishlist/toggle', {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              Authorization: `Bearer ${customerToken}`,
            },
            body: JSON.stringify({ productId }),
          });
        } catch {
          // ignore
        }
      }
    },
    [wishlistIds, customerToken, showToast]
  );

  const loginCustomer = useCallback((token: string, account: CustomerAccount) => {
    setCustomerToken(token);
    setCustomer(account);
    if (account.wishlistIds?.length) {
      setWishlistIds((prev) => Array.from(new Set([...prev, ...account.wishlistIds])));
    }
  }, []);

  const logoutCustomer = useCallback(() => {
    setCustomerToken(null);
    setCustomer(null);
    showToast('Signed out');
  }, [showToast]);

  const refreshCustomer = useCallback(async () => {
    if (!customerToken) return;
    try {
      const res = await fetch(withBase('/api/auth/me'), {
        headers: { Authorization: `Bearer ${customerToken}` },
      });
      if (res.ok) {
        const data = await safeJson<{ customer: CustomerAccount }>(res);
        if (data?.customer) {
          setCustomer(data.customer);
        }
      }
    } catch {
      // ignore
    }
  }, [customerToken]);

  return (
    <StoreContext.Provider
      value={{
        route,
        navigate,
        shopPreset,
        setShopPreset,
        products,
        loadingProducts,
        refreshProducts,
        deliverySettings,
        refreshDeliverySettings,
        cart,
        cartCount,
        cartSubtotal,
        addToCart,
        updateCartQuantity,
        removeFromCart,
        clearCart,
        appliedCoupon,
        applyCouponCode,
        removeCoupon,
        wishlistIds,
        toggleWishlist,
        customer,
        customerToken,
        loginCustomer,
        logoutCustomer,
        refreshCustomer,
        adminToken,
        setAdminToken,
        lastOrder,
        setLastOrder,
        quickViewProduct,
        setQuickViewProduct,
        isCartDrawerOpen,
        setIsCartDrawerOpen,
        isSearchOpen,
        setIsSearchOpen,
        isSizeGuideOpen,
        setIsSizeGuideOpen,
        toast,
        showToast,
      }}
    >
      {children}
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error('useStore must be used inside StoreProvider');
  return ctx;
}
