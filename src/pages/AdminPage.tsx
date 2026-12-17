import React, { useCallback, useEffect, useState } from 'react';
import {
  ArrowLeft,
  Edit3,
  LayoutDashboard,
  Lock,
  LogOut,
  Package,
  Plus,
  Printer,
  QrCode,
  Search,
  Settings,
  ShoppingBag,
  Tag,
  Trash2,
  Truck,
  Users,
  X,
} from 'lucide-react';
import { QrCodeGraphic } from '../components/QrCodeGraphic.tsx';
import { useStore } from '../context/StoreContext.tsx';
import type {
  ClothingSize,
  ContactMessage,
  Coupon,
  DeliverySettings,
  Order,
  Product,
  ProductCategory,
  QrMode,
} from '../types.ts';
import { formatINR, formatShortDate, isStaticHost, safeImageSrc, safeJson } from '../utils/format.ts';
import { buildProductQrTags } from '../utils/qr.ts';

type AdminTab = 'overview' | 'products' | 'orders' | 'customers' | 'coupons' | 'delivery';

const AVAILABLE_IMAGES = [
  { label: 'Deep Burgundy Raw Silk', url: '/src/assets/images/hero_pakistani_couture_1797037249404.jpg' },
  { label: 'Warm Ivory Chikankari', url: '/src/assets/images/suit_ivory_chikankari_1797037249382.jpg' },
  { label: 'Emerald Tilla Chiffon', url: '/src/assets/images/suit_emerald_chiffon_1797037248933.jpg' },
  { label: 'Soft Blush Luxury Pret', url: '/src/assets/images/suit_blush_festive_1797037248625.jpg' },
  { label: 'Plum Velvet Zardozi', url: '/src/assets/images/suit_midnight_velvet_1797037248878.jpg' },
  { label: 'Atelier Embroidery Frame', url: '/src/assets/images/atelier_craft_zardozi_1797037252141.jpg' },
];

const CATEGORIES: ProductCategory[] = [
  'Pakistani 3-Piece Suits',
  'Pakistani 2-Piece Suits',
  'Embroidered Suits',
  'Lawn Collection',
  'Chiffon Collection',
  'Festive Wear',
  'Casual Wear',
  'Party Wear',
  'Luxury Pret',
];

export function AdminPage() {
  const {
    adminToken,
    setAdminToken,
    navigate,
    refreshProducts,
    refreshDeliverySettings,
    showToast,
  } = useStore();

  const [statusLoading, setStatusLoading] = useState(true);
  const [adminConfigured, setAdminConfigured] = useState(true);
  const [passcode, setPasscode] = useState('');
  const [confirmPasscode, setConfirmPasscode] = useState('');
  const [authError, setAuthError] = useState('');

  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [overview, setOverview] = useState<{
    metrics: {
      netRevenue: number;
      totalOrders: number;
      averageOrder: number;
      registeredCustomers: number;
      totalProducts: number;
      totalStockUnits: number;
    };
    monthlySeries: { label: string; online: number; boutique: number }[];
    recentOrders: Order[];
  } | null>(null);
  const [hoveredMonth, setHoveredMonth] = useState<string | null>(null);

  const [products, setProducts] = useState<Product[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [customers, setCustomers] = useState<
    {
      id: string;
      name: string;
      email: string;
      phone: string;
      orderCount: number;
      totalSpent: number;
      createdAt: string;
    }[]
  >([]);
  const [messages, setMessages] = useState<ContactMessage[]>([]);
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [delivery, setDelivery] = useState<DeliverySettings | null>(null);

  const [searchQuery, setSearchQuery] = useState('');
  const [editingProduct, setEditingProduct] = useState<Partial<Product> | null>(null);
  const [qrModalProduct, setQrModalProduct] = useState<Product | null>(null);
  const [inspectingOrder, setInspectingOrder] = useState<Order | null>(null);
  const [confirmClearOrders, setConfirmClearOrders] = useState(false);
  const [confirmClearProducts, setConfirmClearProducts] = useState(false);

  // New coupon form
  const [newCouponCode, setNewCouponCode] = useState('');
  const [newCouponType, setNewCouponType] = useState<'percent' | 'flat'>('percent');
  const [newCouponValue, setNewCouponValue] = useState(10);
  const [newCouponMin, setNewCouponMin] = useState(2000);
  const [newCouponDesc, setNewCouponDesc] = useState('');

  useEffect(() => {
    if (isStaticHost()) {
      setStatusLoading(false);
      return;
    }
    fetch('/api/admin/status')
      .then((r) => (r.ok ? safeJson<{ configured: boolean }>(r) : null))
      .then((d) => {
        if (d) setAdminConfigured(d.configured);
      })
      .catch(() => {})
      .finally(() => setStatusLoading(false));
  }, []);

  const loadAdminData = useCallback(async () => {
    if (!adminToken) return;
    const headers = { Authorization: `Bearer ${adminToken}` };
    try {
      const [ovRes, prRes, orRes, cuRes, cpRes, dlRes, msRes] = await Promise.all([
        fetch('/api/admin/overview', { headers }),
        fetch('/api/admin/products', { headers }),
        fetch('/api/admin/orders', { headers }),
        fetch('/api/admin/customers', { headers }),
        fetch('/api/admin/coupons', { headers }),
        fetch('/api/settings/delivery'),
        fetch('/api/admin/messages', { headers }),
      ]);

      if (ovRes.status === 403) {
        setAdminToken(null);
        return;
      }

      if (ovRes.ok) setOverview(await ovRes.json());
      if (prRes.ok) {
        const d = (await prRes.json()) as { products: Product[] };
        setProducts(d.products);
      }
      if (orRes.ok) {
        const d = (await orRes.json()) as { orders: Order[] };
        setOrders(d.orders);
      }
      if (cuRes.ok) {
        const d = (await cuRes.json()) as { customers: typeof customers };
        setCustomers(d.customers);
      }
      if (cpRes.ok) {
        const d = (await cpRes.json()) as { coupons: Coupon[] };
        setCoupons(d.coupons);
      }
      if (dlRes.ok) {
        const d = (await dlRes.json()) as { settings: DeliverySettings };
        setDelivery(d.settings);
      }
      if (msRes.ok) {
        const d = (await msRes.json()) as { messages: ContactMessage[] };
        setMessages(d.messages);
      }
    } catch {
      // ignore
    }
  }, [adminToken, setAdminToken]);

  useEffect(() => {
    loadAdminData();
  }, [loadAdminData]);

  async function handleClaimAdmin(e: React.FormEvent) {
    e.preventDefault();
    setAuthError('');
    if (passcode.length < 6) {
      setAuthError('Passcode must be at least 6 characters.');
      return;
    }
    if (passcode !== confirmPasscode) {
      setAuthError('Passcodes do not match.');
      return;
    }
    try {
      const res = await fetch('/api/admin/claim', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passcode }),
      });
      const data = await safeJson<{ token?: string; error?: string }>(res);
      if (!res.ok || !data?.token) {
        setAuthError(data?.error || 'Could not claim admin access.');
        return;
      }
      setAdminConfigured(true);
      setAdminToken(data.token);
      setPasscode('');
      setConfirmPasscode('');
      showToast('Atelier Admin configured and unlocked.');
    } catch {
      setAuthError('Unable to reach server.');
    }
  }

  async function handleAdminLogin(e: React.FormEvent) {
    e.preventDefault();
    setAuthError('');
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passcode }),
      });
      const data = await safeJson<{ token?: string; error?: string }>(res);
      if (!res.ok || !data?.token) {
        setAuthError(data?.error || 'Invalid passcode.');
        return;
      }
      setAdminToken(data.token);
      setPasscode('');
    } catch {
      setAuthError('Unable to reach server.');
    }
  }

  async function handleSaveProduct(e: React.FormEvent) {
    e.preventDefault();
    if (!editingProduct || !adminToken) return;
    const isEdit = Boolean(editingProduct.id);
    const url = isEdit ? `/api/admin/products/${editingProduct.id}` : '/api/admin/products';
    const res = await fetch(url, {
      method: isEdit ? 'PUT' : 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify(editingProduct),
    });
    if (res.ok) {
      setEditingProduct(null);
      await Promise.all([loadAdminData(), refreshProducts()]);
      showToast(isEdit ? 'Product updated.' : 'New ensemble published.');
    } else {
      const err = await safeJson<{ error?: string }>(res);
      showToast(err?.error || 'Save failed.', 'error');
    }
  }

  async function handleDeleteProduct(id: string) {
    if (!adminToken) return;
    const res = await fetch(`/api/admin/products/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    if (res.ok) {
      await Promise.all([loadAdminData(), refreshProducts()]);
      showToast('Product removed.');
    }
  }

  async function handleDeleteAllProducts() {
    if (!adminToken) return;
    const res = await fetch('/api/admin/products', {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    if (res.ok) {
      setConfirmClearProducts(false);
      await Promise.all([loadAdminData(), refreshProducts()]);
      showToast('All products deleted.');
    }
  }

  async function handleUpdateOrder(
    orderId: string,
    patch: { orderStatus?: Order['orderStatus']; paymentStatus?: Order['paymentStatus'] }
  ) {
    if (!adminToken) return;
    const res = await fetch(`/api/admin/orders/${orderId}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify(patch),
    });
    if (res.ok) {
      await loadAdminData();
      showToast('Order status updated.');
    }
  }

  async function handleDeleteOrder(orderId: string) {
    if (!adminToken) return;
    const res = await fetch(`/api/admin/orders/${orderId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    if (res.ok) {
      await loadAdminData();
      showToast('Order deleted.');
    }
  }

  async function handleDeleteAllOrders() {
    if (!adminToken) return;
    const res = await fetch('/api/admin/orders', {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    if (res.ok) {
      setConfirmClearOrders(false);
      await loadAdminData();
      showToast('All orders deleted.');
    }
  }

  async function handleCreateCoupon(e: React.FormEvent) {
    e.preventDefault();
    if (!adminToken) return;
    const res = await fetch('/api/admin/coupons', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({
        code: newCouponCode,
        type: newCouponType,
        value: newCouponValue,
        minOrderAmount: newCouponMin,
        description: newCouponDesc,
      }),
    });
    if (res.ok) {
      setNewCouponCode('');
      setNewCouponDesc('');
      await loadAdminData();
      showToast('Coupon created.');
    } else {
      const err = await safeJson<{ error?: string }>(res);
      showToast(err?.error || 'Could not create coupon.', 'error');
    }
  }

  async function handleToggleCoupon(c: Coupon) {
    if (!adminToken) return;
    await fetch(`/api/admin/coupons/${c.id}`, {
      method: 'PATCH',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify({ active: !c.active }),
    });
    await loadAdminData();
  }

  async function handleDeleteCoupon(id: string) {
    if (!adminToken) return;
    await fetch(`/api/admin/coupons/${id}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    await loadAdminData();
  }

  async function handleSaveDelivery(e: React.FormEvent) {
    e.preventDefault();
    if (!adminToken || !delivery) return;
    const res = await fetch('/api/admin/settings/delivery', {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${adminToken}`,
      },
      body: JSON.stringify(delivery),
    });
    if (res.ok) {
      await Promise.all([loadAdminData(), refreshDeliverySettings()]);
      showToast('Delivery settings updated.');
    }
  }

  // AUTHENTICATION GATE (First-Run Claim or Login)
  if (!adminToken) {
    return (
      <main className="min-h-[80vh] flex items-center justify-center px-4 py-16">
        <div className="max-w-md w-full bg-white rounded-3xl p-8 border border-[#292525]/10 shadow-sm space-y-6">
          <div className="space-y-2 text-center">
            <div className="w-12 h-12 mx-auto rounded-full bg-[#161314] text-[#D4AF75] flex items-center justify-center">
              <Lock className="w-5 h-5" />
            </div>
            <p className="text-xs font-semibold uppercase tracking-widest text-[#641C32]">
              Maksad Atelier Console
            </p>
            <h1 className="font-display text-3xl font-semibold text-[#292525]">
              {statusLoading
                ? 'Checking Console...'
                : adminConfigured
                  ? 'Admin Sign In'
                  : 'Set Up Admin Passcode'}
            </h1>
            <p className="text-xs text-[#292525]/65">
              {adminConfigured
                ? 'Enter your Atelier Admin passcode to manage inventory, orders, coupons, and delivery.'
                : 'First-run setup: create a secure admin passcode (min 6 characters) to lock and access your boutique dashboard.'}
            </p>
          </div>

          {!statusLoading && (
            <form
              onSubmit={adminConfigured ? handleAdminLogin : handleClaimAdmin}
              className="space-y-4"
            >
              <div>
                <label className="block text-xs font-semibold text-[#292525] mb-1">
                  {adminConfigured ? 'Admin Passcode' : 'Create Admin Passcode'}
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={passcode}
                  onChange={(e) => setPasscode(e.target.value)}
                  placeholder="Enter passcode"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#292525]/20 text-sm"
                />
              </div>

              {!adminConfigured && (
                <div>
                  <label className="block text-xs font-semibold text-[#292525] mb-1">
                    Confirm Passcode
                  </label>
                  <input
                    type="password"
                    required
                    minLength={6}
                    value={confirmPasscode}
                    onChange={(e) => setConfirmPasscode(e.target.value)}
                    placeholder="Re-enter passcode"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#292525]/20 text-sm"
                  />
                </div>
              )}

              {authError && (
                <p className="text-xs text-red-600 bg-red-50 border border-red-200 px-3 py-2 rounded-lg">
                  {authError}
                </p>
              )}

              <button
                type="submit"
                className="w-full py-3.5 rounded-xl bg-[#161314] text-white text-sm font-semibold hover:bg-black"
              >
                {adminConfigured ? 'Unlock Admin Dashboard' : 'Claim & Unlock Admin'}
              </button>
            </form>
          )}

          <button
            type="button"
            onClick={() => navigate('/')}
            className="w-full text-xs text-[#292525]/65 hover:text-[#641C32] inline-flex items-center justify-center gap-1"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Return to Storefront
          </button>
        </div>
      </main>
    );
  }

  const filteredOrders = orders.filter(
    (o) =>
      !searchQuery ||
      o.orderNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
      o.shippingAddress.fullName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      o.contact.email.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const filteredProducts = products.filter(
    (p) =>
      !searchQuery ||
      p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.sku.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.category.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const navItems: { id: AdminTab; label: string; icon: React.ReactNode; count?: number }[] = [
    { id: 'overview', label: 'Dashboard', icon: <LayoutDashboard className="w-4 h-4" /> },
    { id: 'orders', label: 'Orders', icon: <ShoppingBag className="w-4 h-4" />, count: orders.length },
    { id: 'products', label: 'Products', icon: <Package className="w-4 h-4" />, count: products.length },
    { id: 'customers', label: 'Customers', icon: <Users className="w-4 h-4" /> },
    { id: 'coupons', label: 'Coupons', icon: <Tag className="w-4 h-4" /> },
    { id: 'delivery', label: 'Delivery Settings', icon: <Settings className="w-4 h-4" /> },
  ];

  const maxChartVal = overview
    ? Math.max(...overview.monthlySeries.map((m) => m.online + m.boutique), 100000)
    : 500000;

  return (
    <div className="min-h-screen bg-[#F9F8F6] flex flex-col lg:flex-row">
      {/* Dark Atelier Sidebar (inspired by reference luxury dashboard) */}
      <aside className={`lg:w-64 bg-[#161314] text-[#FAF7F2] flex flex-col justify-between p-5 shrink-0 ${qrModalProduct ? 'print:hidden' : ''}`}>
        <div className="space-y-8">
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => navigate('/')}
              className="font-display text-2xl font-semibold text-white tracking-tight text-left"
            >
              maksad
            </button>
            <button
              type="button"
              onClick={() => navigate('/')}
              className="text-xs text-white/60 hover:text-white"
            >
              Storefront ↗
            </button>
          </div>

          <div className="space-y-1">
            <p className="text-[11px] uppercase tracking-wider text-white/40 px-3 pb-2">
              Overview
            </p>
            {navItems.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-sm transition-colors ${
                  activeTab === item.id
                    ? 'bg-white/12 text-white font-medium'
                    : 'text-white/65 hover:text-white hover:bg-white/5'
                }`}
              >
                <span className="flex items-center gap-3">
                  {item.icon}
                  {item.label}
                </span>
                {item.count !== undefined && (
                  <span className="text-xs bg-white/15 px-2 py-0.5 rounded-full tabular-nums">
                    {item.count}
                  </span>
                )}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-4 pt-8">
          <button
            type="button"
            onClick={() => {
              setActiveTab('products');
              setEditingProduct({
                name: '',
                sku: `MKS-${100 + products.length}`,
                category: 'Pakistani 3-Piece Suits',
                workmanship: 'Hand-guided zardozi',
                piecesIncluded: 'Shirt, Trouser & Dupatta',
                description: '',
                price: 8990,
                originalPrice: 10990,
                stock: 15,
                images: [AVAILABLE_IMAGES[0].url],
                colors: [{ name: 'Deep Burgundy', hex: '#641C32' }],
                sizes: ['XS', 'S', 'M', 'L', 'XL'],
                isNewArrival: true,
                isBestSeller: false,
                isFeatured: true,
                qrEnabled: true,
                qrMode: 'per_size',
              });
            }}
            className="w-full bg-white text-[#161314] rounded-2xl p-4 text-center space-y-1.5 hover:bg-[#FAF7F2] transition-colors"
          >
            <div className="w-8 h-8 mx-auto rounded-full bg-[#161314] text-white flex items-center justify-center">
              <Plus className="w-4 h-4" />
            </div>
            <p className="text-xs font-semibold">Add new product</p>
            <p className="text-[11px] text-[#292525]/60">Publish to catalog</p>
          </button>

          <button
            type="button"
            onClick={() => setAdminToken(null)}
            className="w-full flex items-center justify-center gap-2 text-xs text-white/60 hover:text-white py-2"
          >
            <LogOut className="w-3.5 h-3.5" />
            Lock Admin Session
          </button>
        </div>
      </aside>

      {/* Main Workspace */}
      <div className={`flex-1 p-5 sm:p-8 lg:p-10 space-y-8 overflow-x-hidden ${qrModalProduct ? 'print:hidden' : ''}`}>
        {/* Top Admin Header */}
        <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-semibold text-[#292525]">
              Maksad Atelier Dashboard
            </h1>
            <p className="text-xs text-[#292525]/60">
              Manage boutique inventory, customer orders, promo codes, and courier rates
            </p>
          </div>

          <div className="relative w-full sm:w-72">
            <Search className="w-4 h-4 text-[#292525]/45 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search orders, SKUs, suits..."
              className="w-full pl-10 pr-4 py-2.5 bg-white border border-[#292525]/10 rounded-xl text-sm focus:outline-none focus:border-[#641C32]"
            />
          </div>
        </header>

        {/* OVERVIEW TAB */}
        {activeTab === 'overview' && overview && (
          <div className="space-y-6">
            {/* 3 KPI Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              <div className="bg-white rounded-2xl p-6 border border-[#292525]/8 space-y-2">
                <p className="text-xs font-medium text-[#292525]/60">Net Revenue</p>
                <p className="text-3xl font-semibold text-[#292525] tabular-nums">
                  {formatINR(overview.metrics.netRevenue)}
                </p>
                <p className="text-xs text-emerald-700 font-medium">
                  Active across {overview.metrics.totalOrders} orders
                </p>
              </div>
              <div className="bg-white rounded-2xl p-6 border border-[#292525]/8 space-y-2">
                <p className="text-xs font-medium text-[#292525]/60">Total Orders</p>
                <p className="text-3xl font-semibold text-[#292525] tabular-nums">
                  {overview.metrics.totalOrders}
                </p>
                <p className="text-xs text-[#292525]/60">
                  {overview.metrics.registeredCustomers} registered accounts
                </p>
              </div>
              <div className="bg-white rounded-2xl p-6 border border-[#292525]/8 space-y-2">
                <p className="text-xs font-medium text-[#292525]/60">Average Order Value</p>
                <p className="text-3xl font-semibold text-[#292525] tabular-nums">
                  {formatINR(overview.metrics.averageOrder)}
                </p>
                <p className="text-xs text-[#292525]/60 tabular-nums">
                  {overview.metrics.totalStockUnits} pieces in atelier stock
                </p>
              </div>
            </div>

            {/* Monthly Sales Chart */}
            <div className="bg-white rounded-2xl p-6 border border-[#292525]/8 space-y-5">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-[#292525]/60">Overall Sales (Jul – Dec)</p>
                  <p className="text-2xl font-semibold text-[#292525] tabular-nums">
                    {formatINR(
                      overview.monthlySeries.reduce((s, m) => s + m.online + m.boutique, 0)
                    )}
                  </p>
                </div>
                <span className="text-xs text-[#292525]/60">Online & Atelier</span>
              </div>

              <div className="grid grid-cols-6 gap-3 sm:gap-5 items-end h-52 pt-4">
                {overview.monthlySeries.map((m) => {
                  const total = m.online + m.boutique;
                  const pct = Math.max(18, Math.round((total / maxChartVal) * 100));
                  const isHover = hoveredMonth === m.label;
                  return (
                    <div
                      key={m.label}
                      onMouseEnter={() => setHoveredMonth(m.label)}
                      onMouseLeave={() => setHoveredMonth(null)}
                      className="flex flex-col items-center gap-2 h-full justify-end relative"
                    >
                      {isHover && (
                        <div className="absolute -top-2 z-10 bg-white border border-[#292525]/12 shadow-lg rounded-xl px-3 py-2 text-[11px] whitespace-nowrap tabular-nums">
                          <p className="font-semibold text-[#292525]">Online: {formatINR(m.online)}</p>
                          <p className="text-[#292525]/65">Boutique: {formatINR(m.boutique)}</p>
                        </div>
                      )}
                      <div
                        style={{ height: `${pct}%` }}
                        className={`w-full max-w-[64px] rounded-xl transition-colors flex flex-col overflow-hidden ${
                          isHover ? 'bg-[#641C32]' : 'bg-[#EFECE6]'
                        }`}
                      >
                        <div
                          className={`h-3 w-full ${
                            isHover ? 'bg-[#D4AF75]' : 'bg-[#641C32]/25'
                          }`}
                        />
                      </div>
                      <span className="text-xs text-[#292525]/70">{m.label}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Recent Orders Table */}
            <div className="bg-white rounded-2xl p-6 border border-[#292525]/8 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-base font-semibold text-[#292525]">Recent Orders</h2>
                <button
                  type="button"
                  onClick={() => setActiveTab('orders')}
                  className="text-xs font-semibold text-[#641C32] underline"
                >
                  View All Orders
                </button>
              </div>
              {overview.recentOrders.length === 0 ? (
                <p className="text-xs text-[#292525]/60 py-6 text-center">
                  No orders yet. New customer orders will appear here automatically.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs tabular-nums">
                    <thead>
                      <tr className="border-b border-[#292525]/10 text-[#292525]/55">
                        <th className="py-2.5 pr-4">Order No.</th>
                        <th className="py-2.5 px-4">Customer</th>
                        <th className="py-2.5 px-4">Phone</th>
                        <th className="py-2.5 px-4">Total</th>
                        <th className="py-2.5 px-4">Payment</th>
                        <th className="py-2.5 pl-4">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#292525]/8">
                      {overview.recentOrders.map((o) => (
                        <tr key={o.id} className="hover:bg-[#FAF7F2]">
                          <td className="py-3 pr-4 font-semibold text-[#641C32]">
                            {o.orderNumber}
                          </td>
                          <td className="py-3 px-4 font-medium text-[#292525]">
                            {o.shippingAddress.fullName}
                          </td>
                          <td className="py-3 px-4 text-[#292525]/70">{o.contact.phone}</td>
                          <td className="py-3 px-4 font-semibold">{formatINR(o.grandTotal)}</td>
                          <td className="py-3 px-4 text-[#292525]/75">{o.paymentStatus}</td>
                          <td className="py-3 pl-4">
                            <span className="px-2.5 py-1 rounded bg-[#161314] text-white font-medium">
                              {o.orderStatus}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {/* PRODUCTS TAB */}
        {activeTab === 'products' && (
          <div className="bg-white rounded-2xl p-6 border border-[#292525]/8 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-lg font-semibold text-[#292525]">
                Product Inventory ({filteredProducts.length})
              </h2>
              <div className="flex flex-wrap items-center gap-2">
                {products.length > 0 && (
                  confirmClearProducts ? (
                    <div className="flex items-center gap-2 text-xs">
                      <span className="text-red-700 font-medium">
                        Delete all {products.length} products?
                      </span>
                      <button
                        type="button"
                        onClick={handleDeleteAllProducts}
                        className="px-3 py-1.5 rounded-lg bg-red-600 text-white font-semibold hover:bg-red-700"
                      >
                        Confirm Delete All
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmClearProducts(false)}
                        className="px-3 py-1.5 rounded-lg border border-[#292525]/20 font-medium"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmClearProducts(true)}
                      className="px-3.5 py-2 rounded-xl border border-red-200 text-red-700 text-xs font-semibold hover:bg-red-50 inline-flex items-center gap-1.5"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      Delete All Products
                    </button>
                  )
                )}
                <button
                  type="button"
                  onClick={() =>
                    setEditingProduct({
                      name: '',
                      sku: `MKS-${100 + products.length}`,
                      category: 'Pakistani 3-Piece Suits',
                      workmanship: 'Hand-guided zardozi',
                      piecesIncluded: 'Shirt, Trouser & Dupatta',
                      description: '',
                      price: 8990,
                      originalPrice: 10990,
                      stock: 15,
                      images: [AVAILABLE_IMAGES[0].url],
                      colors: [{ name: 'Deep Burgundy', hex: '#641C32' }],
                      sizes: ['XS', 'S', 'M', 'L', 'XL'],
                      isNewArrival: true,
                      isBestSeller: false,
                      isFeatured: true,
                      qrEnabled: true,
                      qrMode: 'per_size',
                    })
                  }
                  className="px-4 py-2 rounded-xl bg-[#641C32] text-white text-xs font-semibold inline-flex items-center gap-1.5"
                >
                  <Plus className="w-4 h-4" />
                  Add Product
                </button>
              </div>
            </div>

            {filteredProducts.length === 0 ? (
              <p className="text-xs text-[#292525]/60 py-10 text-center">
                No products in catalog. Click "Add Product" to publish your first ensemble.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs tabular-nums">
                  <thead>
                    <tr className="border-b border-[#292525]/10 text-[#292525]/55">
                      <th className="py-2.5 pr-4">Ensemble</th>
                      <th className="py-2.5 px-4">SKU</th>
                      <th className="py-2.5 px-4">Category</th>
                      <th className="py-2.5 px-4">Price</th>
                      <th className="py-2.5 px-4">Stock</th>
                      <th className="py-2.5 pl-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#292525]/8">
                    {filteredProducts.map((p) => {
                      const productQrTags =
                        p.qrEnabled === false
                          ? []
                          : p.qrTags && p.qrTags.length > 0
                            ? p.qrTags
                            : buildProductQrTags(p);
                      return (
                        <tr key={p.id} className="hover:bg-[#FAF7F2]">
                          <td className="py-3 pr-4">
                            <div className="flex items-center gap-3">
                              <img
                                src={safeImageSrc(p.images[0])}
                                alt={p.name}
                                className="w-10 h-12 object-cover rounded-lg bg-[#F2ECE3]"
                              />
                              <div>
                                <p className="font-semibold text-[#292525]">{p.name}</p>
                                <p className="text-[11px] text-[#292525]/60">
                                  {productQrTags.length > 0
                                    ? `${productQrTags.length} QR ${productQrTags.length === 1 ? 'tag' : 'tags'} (${p.qrMode === 'per_piece' ? 'Per piece' : 'Per size'})`
                                    : p.sizes.join(', ')}
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="py-3 px-4 text-[#292525]/70">{p.sku}</td>
                          <td className="py-3 px-4">{p.category}</td>
                          <td className="py-3 px-4">
                            <span className="font-semibold text-[#641C32]">{formatINR(p.price)}</span>
                            {p.discountPercent > 0 && (
                              <span className="ml-1.5 text-[11px] text-emerald-700">
                                ({p.discountPercent}% off)
                              </span>
                            )}
                          </td>
                          <td className="py-3 px-4 font-semibold">{p.stock}</td>
                          <td className="py-3 pl-4 text-right space-x-1.5 whitespace-nowrap">
                            {p.qrEnabled !== false && (
                              <button
                                type="button"
                                onClick={() => setQrModalProduct(p)}
                                aria-label="View QR tags"
                                className="px-2.5 py-1.5 rounded-lg border border-[#641C32]/25 text-[#641C32] hover:bg-[#EAD6D5]/40 inline-flex items-center gap-1 text-[11px] font-semibold align-middle"
                              >
                                <QrCode className="w-3.5 h-3.5" />
                                QR ({productQrTags.length})
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => setEditingProduct(p)}
                              aria-label="Edit product"
                              className="p-1.5 rounded-lg hover:bg-[#EAD6D5]/50 text-[#292525] align-middle"
                            >
                              <Edit3 className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteProduct(p.id)}
                              aria-label="Delete product"
                              className="p-1.5 rounded-lg hover:bg-red-50 text-red-600 align-middle"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* ORDERS TAB */}
        {activeTab === 'orders' && (
          <div className="bg-white rounded-2xl p-6 border border-[#292525]/8 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="text-lg font-semibold text-[#292525]">
                Order Management ({filteredOrders.length})
              </h2>
              {orders.length > 0 && (
                confirmClearOrders ? (
                  <div className="flex items-center gap-2 text-xs">
                    <span className="text-red-700 font-medium">Delete all {orders.length} orders?</span>
                    <button
                      type="button"
                      onClick={handleDeleteAllOrders}
                      className="px-3 py-1.5 rounded-lg bg-red-600 text-white font-semibold hover:bg-red-700"
                    >
                      Confirm Delete All
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmClearOrders(false)}
                      className="px-3 py-1.5 rounded-lg border border-[#292525]/20 font-medium"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmClearOrders(true)}
                    className="px-3.5 py-2 rounded-xl border border-red-200 text-red-700 text-xs font-semibold hover:bg-red-50 inline-flex items-center gap-1.5"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Delete All Orders
                  </button>
                )
              )}
            </div>
            {filteredOrders.length === 0 ? (
              <p className="text-xs text-[#292525]/60 py-10 text-center">
                No orders found.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs tabular-nums">
                  <thead>
                    <tr className="border-b border-[#292525]/10 text-[#292525]/55">
                      <th className="py-2.5 pr-4">Order</th>
                      <th className="py-2.5 px-4">Customer</th>
                      <th className="py-2.5 px-4">Date</th>
                      <th className="py-2.5 px-4">Total</th>
                      <th className="py-2.5 px-4">Payment Status</th>
                      <th className="py-2.5 px-4">Order Status</th>
                      <th className="py-2.5 pl-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#292525]/8">
                    {filteredOrders.map((o) => (
                      <tr key={o.id} className="hover:bg-[#FAF7F2]">
                        <td className="py-3 pr-4 font-semibold text-[#641C32]">{o.orderNumber}</td>
                        <td className="py-3 px-4">
                          <p className="font-semibold text-[#292525]">
                            {o.shippingAddress.fullName}
                          </p>
                          <p className="text-[11px] text-[#292525]/60">{o.contact.email}</p>
                        </td>
                        <td className="py-3 px-4">{formatShortDate(o.createdAt)}</td>
                        <td className="py-3 px-4 font-semibold">{formatINR(o.grandTotal)}</td>
                        <td className="py-3 px-4">
                          <select
                            value={o.paymentStatus}
                            onChange={(e) =>
                              handleUpdateOrder(o.id, {
                                paymentStatus: e.target.value as Order['paymentStatus'],
                              })
                            }
                            className="bg-white border border-[#292525]/15 rounded-lg px-2 py-1 text-xs"
                          >
                            <option value="Pending">Pending</option>
                            <option value="Paid">Paid</option>
                            <option value="COD - Pay on Delivery">COD - Pay on Delivery</option>
                            <option value="Refunded">Refunded</option>
                          </select>
                        </td>
                        <td className="py-3 px-4">
                          <select
                            value={o.orderStatus}
                            onChange={(e) =>
                              handleUpdateOrder(o.id, {
                                orderStatus: e.target.value as Order['orderStatus'],
                              })
                            }
                            className="bg-white border border-[#292525]/15 rounded-lg px-2 py-1 text-xs font-medium"
                          >
                            <option value="Pending">Pending</option>
                            <option value="Confirmed">Confirmed</option>
                            <option value="Hand-Finished">Hand-Finished</option>
                            <option value="Shipped">Shipped</option>
                            <option value="Delivered">Delivered</option>
                            <option value="Cancelled">Cancelled</option>
                          </select>
                        </td>
                        <td className="py-3 pl-4 text-right space-x-2">
                          <button
                            type="button"
                            onClick={() => setInspectingOrder(o)}
                            className="text-xs font-semibold text-[#641C32] underline"
                          >
                            Inspect
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteOrder(o.id)}
                            aria-label="Delete order"
                            className="p-1.5 rounded-lg hover:bg-red-50 text-red-600 align-middle"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* CUSTOMERS TAB */}
        {activeTab === 'customers' && (
          <div className="space-y-6">
            <div className="bg-white rounded-2xl p-6 border border-[#292525]/8 space-y-4">
              <h2 className="text-lg font-semibold text-[#292525]">
                Registered Customers ({customers.length})
              </h2>
              {customers.length === 0 ? (
                <p className="text-xs text-[#292525]/65">
                  Customer profiles appear here as clients register accounts.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs tabular-nums">
                    <thead>
                      <tr className="border-b border-[#292525]/10 text-[#292525]/55">
                        <th className="py-2 pr-4">Name</th>
                        <th className="py-2 px-4">Email</th>
                        <th className="py-2 px-4">Phone</th>
                        <th className="py-2 px-4">Orders</th>
                        <th className="py-2 pl-4">Total Spent</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#292525]/8">
                      {customers.map((c) => (
                        <tr key={c.id}>
                          <td className="py-3 pr-4 font-semibold">{c.name}</td>
                          <td className="py-3 px-4">{c.email}</td>
                          <td className="py-3 px-4">{c.phone}</td>
                          <td className="py-3 px-4">{c.orderCount}</td>
                          <td className="py-3 pl-4 font-semibold">{formatINR(c.totalSpent)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <div className="bg-white rounded-2xl p-6 border border-[#292525]/8 space-y-4">
              <h2 className="text-lg font-semibold text-[#292525]">
                Concierge Inquiries ({messages.length})
              </h2>
              {messages.length === 0 ? (
                <p className="text-xs text-[#292525]/65">No contact messages submitted yet.</p>
              ) : (
                <div className="space-y-3">
                  {messages.map((m) => (
                    <div key={m.id} className="p-4 rounded-xl bg-[#FAF7F2] text-xs space-y-1">
                      <p className="font-semibold text-[#292525]">
                        {m.subject} — {m.name} ({m.email})
                      </p>
                      <p className="text-[#292525]/75">{m.message}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {/* COUPONS TAB */}
        {activeTab === 'coupons' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <form
              onSubmit={handleCreateCoupon}
              className="lg:col-span-5 bg-white rounded-2xl p-6 border border-[#292525]/8 space-y-4"
            >
              <h2 className="text-lg font-semibold text-[#292525]">Create Coupon</h2>
              <input
                type="text"
                required
                value={newCouponCode}
                onChange={(e) => setNewCouponCode(e.target.value.toUpperCase())}
                placeholder="Code (e.g., FESTIVE15)"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#292525]/15 text-sm uppercase"
              />
              <div className="grid grid-cols-2 gap-3">
                <select
                  value={newCouponType}
                  onChange={(e) => setNewCouponType(e.target.value as 'percent' | 'flat')}
                  className="px-3.5 py-2.5 rounded-xl border border-[#292525]/15 text-sm bg-white"
                >
                  <option value="percent">Percentage (%)</option>
                  <option value="flat">Flat Amount (₹)</option>
                </select>
                <input
                  type="number"
                  required
                  min={1}
                  value={newCouponValue}
                  onChange={(e) => setNewCouponValue(Number(e.target.value))}
                  placeholder="Value"
                  className="px-3.5 py-2.5 rounded-xl border border-[#292525]/15 text-sm"
                />
              </div>
              <input
                type="number"
                min={0}
                value={newCouponMin}
                onChange={(e) => setNewCouponMin(Number(e.target.value))}
                placeholder="Min Order Amount (₹)"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#292525]/15 text-sm"
              />
              <input
                type="text"
                value={newCouponDesc}
                onChange={(e) => setNewCouponDesc(e.target.value)}
                placeholder="Short description"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#292525]/15 text-sm"
              />
              <button
                type="submit"
                className="w-full py-3 rounded-xl bg-[#641C32] text-white text-sm font-semibold"
              >
                Create Privilege Code
              </button>
            </form>

            <div className="lg:col-span-7 bg-white rounded-2xl p-6 border border-[#292525]/8 space-y-3">
              <h2 className="text-lg font-semibold text-[#292525]">Active & Saved Coupons</h2>
              {coupons.map((c) => (
                <div
                  key={c.id}
                  className="p-4 rounded-xl bg-[#FAF7F2] border border-[#292525]/8 flex items-center justify-between gap-4"
                >
                  <div>
                    <p className="text-sm font-semibold text-[#641C32]">{c.code}</p>
                    <p className="text-xs text-[#292525]/70">{c.description}</p>
                    <p className="text-[11px] text-[#292525]/55 tabular-nums">
                      Min order: {formatINR(c.minOrderAmount)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleToggleCoupon(c)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold ${
                        c.active ? 'bg-emerald-700 text-white' : 'bg-[#292525]/15 text-[#292525]'
                      }`}
                    >
                      {c.active ? 'Active' : 'Paused'}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteCoupon(c.id)}
                      aria-label="Delete coupon"
                      className="p-1.5 text-red-600 hover:bg-red-50 rounded-lg"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* DELIVERY SETTINGS TAB */}
        {activeTab === 'delivery' && delivery && (
          <form
            onSubmit={handleSaveDelivery}
            className="max-w-2xl bg-white rounded-2xl p-6 sm:p-8 border border-[#292525]/8 space-y-5"
          >
            <div className="flex items-center gap-2 pb-3 border-b border-[#292525]/10">
              <Truck className="w-5 h-5 text-[#641C32]" />
              <h2 className="text-lg font-semibold text-[#292525]">
                Courier & Cash on Delivery Settings
              </h2>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <div>
                <label className="block text-xs font-semibold mb-1">Standard Delivery Fee (₹)</label>
                <input
                  type="number"
                  min={0}
                  value={delivery.standardFee}
                  onChange={(e) =>
                    setDelivery({ ...delivery, standardFee: Number(e.target.value) })
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#292525]/15"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">
                  Free Standard Threshold (₹)
                </label>
                <input
                  type="number"
                  min={0}
                  value={delivery.freeShippingThreshold}
                  onChange={(e) =>
                    setDelivery({ ...delivery, freeShippingThreshold: Number(e.target.value) })
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#292525]/15"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Standard Estimate</label>
                <input
                  type="text"
                  value={delivery.standardEstimateDays}
                  onChange={(e) =>
                    setDelivery({ ...delivery, standardEstimateDays: e.target.value })
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#292525]/15"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Express Courier Fee (₹)</label>
                <input
                  type="number"
                  min={0}
                  value={delivery.expressFee}
                  onChange={(e) =>
                    setDelivery({ ...delivery, expressFee: Number(e.target.value) })
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#292525]/15"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Express Estimate</label>
                <input
                  type="text"
                  value={delivery.expressEstimateDays}
                  onChange={(e) =>
                    setDelivery({ ...delivery, expressEstimateDays: e.target.value })
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#292525]/15"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">COD Fee (₹)</label>
                <input
                  type="number"
                  min={0}
                  value={delivery.codFee}
                  onChange={(e) => setDelivery({ ...delivery, codFee: Number(e.target.value) })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#292525]/15"
                />
              </div>
            </div>

            <label className="flex items-center gap-2.5 text-sm font-medium">
              <input
                type="checkbox"
                checked={delivery.codEnabled}
                onChange={(e) => setDelivery({ ...delivery, codEnabled: e.target.checked })}
                className="accent-[#641C32] w-4 h-4"
              />
              Enable Cash on Delivery (COD) at Checkout
            </label>

            <button
              type="submit"
              className="px-6 py-3 rounded-xl bg-[#641C32] text-white text-sm font-semibold hover:bg-[#4A1324]"
            >
              Save Delivery Settings
            </button>
          </form>
        )}
      </div>

      {/* PRODUCT ADD/EDIT MODAL */}
      {editingProduct && (
        <div
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setEditingProduct(null)}
        >
          <form
            onSubmit={handleSaveProduct}
            onClick={(e) => e.stopPropagation()}
            className="bg-white max-w-2xl w-full max-h-[90vh] overflow-y-auto rounded-2xl p-6 sm:p-8 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between pb-3 border-b border-[#292525]/10">
              <h3 className="font-display text-2xl font-semibold">
                {editingProduct.id ? 'Edit Ensemble' : 'Add New Pakistani Ensemble'}
              </h3>
              <button
                type="button"
                onClick={() => setEditingProduct(null)}
                aria-label="Close modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold mb-1">Product Name *</label>
                <input
                  type="text"
                  required
                  value={editingProduct.name || ''}
                  onChange={(e) => setEditingProduct({ ...editingProduct, name: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#292525]/20"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">Category</label>
                <select
                  value={editingProduct.category || 'Pakistani 3-Piece Suits'}
                  onChange={(e) =>
                    setEditingProduct({
                      ...editingProduct,
                      category: e.target.value as ProductCategory,
                    })
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#292525]/20 bg-white"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">SKU Code</label>
                <input
                  type="text"
                  value={editingProduct.sku || ''}
                  onChange={(e) =>
                    setEditingProduct({ ...editingProduct, sku: e.target.value.toUpperCase() })
                  }
                  placeholder={`MKS-${100 + products.length}`}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#292525]/20 uppercase"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">Selling Price (₹) *</label>
                <input
                  type="number"
                  required
                  min={100}
                  value={editingProduct.price ?? 0}
                  onChange={(e) =>
                    setEditingProduct({ ...editingProduct, price: Number(e.target.value) })
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#292525]/20"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">Original Price (₹)</label>
                <input
                  type="number"
                  min={100}
                  value={editingProduct.originalPrice ?? 0}
                  onChange={(e) =>
                    setEditingProduct({
                      ...editingProduct,
                      originalPrice: Number(e.target.value),
                    })
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#292525]/20"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">Stock Quantity</label>
                <input
                  type="number"
                  min={0}
                  value={editingProduct.stock ?? 0}
                  onChange={(e) =>
                    setEditingProduct({ ...editingProduct, stock: Number(e.target.value) })
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#292525]/20"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1">Primary Lookbook Photo</label>
                <select
                  value={editingProduct.images?.[0] || AVAILABLE_IMAGES[0].url}
                  onChange={(e) =>
                    setEditingProduct({
                      ...editingProduct,
                      images: [e.target.value, ...(editingProduct.images?.slice(1) || [])],
                    })
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#292525]/20 bg-white"
                >
                  {AVAILABLE_IMAGES.map((img) => (
                    <option key={img.url} value={img.url}>
                      {img.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold mb-1.5">Available Sizes (Piece Options)</label>
                <div className="flex flex-wrap gap-2">
                  {(['XS', 'S', 'M', 'L', 'XL', 'XXL'] as ClothingSize[]).map((sz) => {
                    const checked = (editingProduct.sizes || []).includes(sz);
                    return (
                      <button
                        key={sz}
                        type="button"
                        onClick={() => {
                          const curr = editingProduct.sizes || [];
                          setEditingProduct({
                            ...editingProduct,
                            sizes: checked ? curr.filter((s) => s !== sz) : [...curr, sz],
                          });
                        }}
                        className={`px-3 py-1.5 rounded-lg text-xs font-semibold border ${
                          checked
                            ? 'bg-[#641C32] text-white border-[#641C32]'
                            : 'bg-[#FAF7F2] text-[#292525] border-[#292525]/15'
                        }`}
                      >
                        {sz}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* QR Option & Piece Tag Generator */}
              <div className="sm:col-span-2 rounded-xl border border-[#292525]/12 bg-[#FAF7F2] p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="flex items-center gap-2 text-xs font-semibold text-[#292525] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={editingProduct.qrEnabled ?? true}
                      onChange={(e) =>
                        setEditingProduct({ ...editingProduct, qrEnabled: e.target.checked })
                      }
                      className="accent-[#641C32] w-4 h-4"
                    />
                    <QrCode className="w-4 h-4 text-[#641C32]" />
                    Generate QR Code for Every Piece Option
                  </label>
                </div>

                {(editingProduct.qrEnabled ?? true) && (() => {
                  const previewSlug =
                    editingProduct.slug ||
                    `${(editingProduct.name || 'ensemble')
                      .toLowerCase()
                      .replace(/[^a-z0-9]+/g, '-')
                      .replace(/^-|-$/g, '') || 'ensemble'}-preview`;
                  const previewTags = buildProductQrTags({
                    sku: editingProduct.sku || `MKS-${100 + products.length}`,
                    slug: previewSlug,
                    sizes: editingProduct.sizes,
                    stock: editingProduct.stock,
                    qrEnabled: true,
                    qrMode: editingProduct.qrMode || 'per_size',
                  });

                  return (
                    <div className="space-y-3">
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {(
                          [
                            {
                              id: 'per_size' as QrMode,
                              title: 'QR per Size Option',
                              desc: '1 unique QR tag for each selected size (XS – XXL)',
                            },
                            {
                              id: 'per_piece' as QrMode,
                              title: 'QR per Individual Piece',
                              desc: '1 serialized QR tag for every piece in stock (#01..#N)',
                            },
                          ] as const
                        ).map((opt) => {
                          const selected = (editingProduct.qrMode || 'per_size') === opt.id;
                          return (
                            <button
                              key={opt.id}
                              type="button"
                              onClick={() =>
                                setEditingProduct({ ...editingProduct, qrMode: opt.id })
                              }
                              className={`text-left p-3 rounded-xl border transition-colors ${
                                selected
                                  ? 'bg-white border-[#641C32] ring-1 ring-[#641C32]'
                                  : 'bg-white/60 border-[#292525]/15 hover:border-[#641C32]/50'
                              }`}
                            >
                              <p className="text-xs font-semibold text-[#292525]">{opt.title}</p>
                              <p className="text-[11px] text-[#292525]/60 mt-0.5">{opt.desc}</p>
                            </button>
                          );
                        })}
                      </div>

                      <div className="space-y-2">
                        <p className="text-[11px] font-semibold text-[#641C32] tabular-nums">
                          Preview ({previewTags.length} QR {previewTags.length === 1 ? 'code' : 'codes'} will be created):
                        </p>
                        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 max-h-48 overflow-y-auto pr-1">
                          {previewTags.slice(0, 12).map((tag) => (
                            <div
                              key={tag.id}
                              className="bg-white rounded-lg p-2 border border-[#292525]/10 flex flex-col items-center text-center gap-1"
                            >
                              <QrCodeGraphic value={tag.url} size={64} alt={tag.label} />
                              <span className="text-[11px] font-semibold text-[#292525] leading-tight">
                                {tag.label}
                              </span>
                              <span className="text-[10px] text-[#292525]/55 font-mono truncate max-w-full">
                                {tag.code}
                              </span>
                            </div>
                          ))}
                        </div>
                        {previewTags.length > 12 && (
                          <p className="text-[11px] text-[#292525]/60">
                            + {previewTags.length - 12} more piece QR tags available in the QR Tags sheet after saving.
                          </p>
                        )}
                      </div>
                    </div>
                  );
                })()}
              </div>

              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold mb-1">Description</label>
                <textarea
                  rows={3}
                  value={editingProduct.description || ''}
                  onChange={(e) =>
                    setEditingProduct({ ...editingProduct, description: e.target.value })
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#292525]/20"
                />
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setEditingProduct(null)}
                className="px-5 py-2.5 rounded-xl border border-[#292525]/20 text-sm font-medium"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-6 py-2.5 rounded-xl bg-[#641C32] text-white text-sm font-semibold"
              >
                Save Product
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ORDER INSPECTION MODAL */}
      {inspectingOrder && (
        <div
          className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4"
          onClick={() => setInspectingOrder(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="bg-white max-w-lg w-full rounded-2xl p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[#292525]/10 pb-3">
              <h3 className="font-display text-2xl font-semibold text-[#641C32]">
                Order {inspectingOrder.orderNumber}
              </h3>
              <button
                type="button"
                onClick={() => setInspectingOrder(null)}
                aria-label="Close order details"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="text-xs space-y-1 text-[#292525]/80">
              <p>
                <strong>Customer:</strong> {inspectingOrder.shippingAddress.fullName}
              </p>
              <p>
                <strong>Contact:</strong> {inspectingOrder.contact.email} ·{' '}
                {inspectingOrder.contact.phone}
              </p>
              <p>
                <strong>Address:</strong> {inspectingOrder.shippingAddress.houseStreet},{' '}
                {inspectingOrder.shippingAddress.fullAddress},{' '}
                {inspectingOrder.shippingAddress.city} ({inspectingOrder.shippingAddress.pinCode})
              </p>
              <p>
                <strong>Payment:</strong> {inspectingOrder.paymentMethod.toUpperCase()} —{' '}
                {inspectingOrder.paymentStatus}
              </p>
            </div>
            <div className="space-y-2 border-t border-[#292525]/10 pt-3">
              {inspectingOrder.items.map((item, i) => (
                <div key={i} className="flex justify-between text-xs">
                  <span>
                    {item.name} ({item.size}, {item.color}) × {item.quantity}
                  </span>
                  <span className="font-semibold tabular-nums">
                    {formatINR(item.unitPrice * item.quantity)}
                  </span>
                </div>
              ))}
              <div className="flex justify-between text-sm font-semibold pt-2 border-t border-[#292525]/10 tabular-nums">
                <span>Grand Total</span>
                <span className="text-[#641C32]">{formatINR(inspectingOrder.grandTotal)}</span>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* QR TAGS SHEET MODAL */}
      {qrModalProduct && (() => {
        const modalTags =
          qrModalProduct.qrTags && qrModalProduct.qrTags.length > 0
            ? qrModalProduct.qrTags
            : buildProductQrTags(qrModalProduct);

        return (
          <div
            className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4 print:static print:bg-white print:p-0"
            onClick={() => setQrModalProduct(null)}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="bg-white max-w-4xl w-full max-h-[90vh] overflow-y-auto rounded-2xl p-6 sm:p-8 space-y-6 shadow-2xl print:max-h-none print:shadow-none print:p-2"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#292525]/10">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#641C32]">
                    {qrModalProduct.sku} · {qrModalProduct.qrMode === 'per_piece' ? 'Serialized Per-Piece Tags' : 'Per-Size Option Tags'}
                  </p>
                  <h3 className="font-display text-2xl font-semibold text-[#292525]">
                    {qrModalProduct.name} — Piece QR Labels ({modalTags.length})
                  </h3>
                </div>
                <div className="flex items-center gap-2 print:hidden">
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="px-4 py-2 rounded-xl bg-[#641C32] text-white text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-[#4A1324]"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    Print QR Sheet
                  </button>
                  <button
                    type="button"
                    onClick={() => setQrModalProduct(null)}
                    aria-label="Close QR labels"
                    className="p-2 rounded-full hover:bg-[#FAF7F2]"
                  >
                    <X className="w-5 h-5" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4">
                {modalTags.map((tag) => (
                  <div
                    key={tag.id}
                    className="rounded-xl border border-[#292525]/12 bg-[#FAF7F2]/60 p-4 flex flex-col items-center text-center gap-2 break-inside-avoid"
                  >
                    <QrCodeGraphic
                      value={tag.url}
                      size={120}
                      alt={`${qrModalProduct.name} ${tag.label}`}
                      downloadName={tag.code}
                    />
                    <div className="space-y-0.5">
                      <p className="text-xs font-semibold text-[#292525] line-clamp-1">
                        {qrModalProduct.name}
                      </p>
                      <p className="text-xs font-semibold text-[#641C32]">{tag.label}</p>
                      <p className="text-[11px] font-mono text-[#292525]/65">{tag.code}</p>
                      <p className="text-xs font-semibold text-[#292525] tabular-nums">
                        {formatINR(qrModalProduct.price)}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        );
      })()}
    </div>
  );
}
