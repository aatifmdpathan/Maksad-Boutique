import React, { useEffect, useState } from 'react';
import { Heart, LogOut, MapPin, Package, Plus, Trash2, User } from 'lucide-react';
import { ProductCard } from '../components/ProductCard.tsx';
import { useStore } from '../context/StoreContext.tsx';
import type { Order, SavedAddress } from '../types.ts';
import { formatINR, formatShortDate, safeImageSrc, safeJson, withBase } from '../utils/format.ts';

export function AccountPage() {
  const {
    customer,
    customerToken,
    logoutCustomer,
    refreshCustomer,
    products,
    wishlistIds,
    navigate,
    showToast,
  } = useStore();

  const [tab, setTab] = useState<'orders' | 'addresses' | 'wishlist'>('orders');
  const [orders, setOrders] = useState<Order[]>([]);
  const [loadingOrders, setLoadingOrders] = useState(false);

  // New Address Form
  const [addrOpen, setAddrOpen] = useState(false);
  const [label, setLabel] = useState('Home');
  const [fullName, setFullName] = useState(customer?.name || '');
  const [phone, setPhone] = useState(customer?.phone || '');
  const [city, setCity] = useState('');
  const [stateName, setStateName] = useState('');
  const [pinCode, setPinCode] = useState('');
  const [houseStreet, setHouseStreet] = useState('');
  const [fullAddress, setFullAddress] = useState('');

  useEffect(() => {
    if (!customerToken) return;
    setLoadingOrders(true);
    fetch(withBase('/api/account/orders'), {
      headers: { Authorization: `Bearer ${customerToken}` },
    })
      .then((r) => (r.ok ? safeJson<{ orders: Order[] }>(r) : null))
      .then((data) => setOrders(data?.orders || []))
      .catch(() => {})
      .finally(() => setLoadingOrders(false));
  }, [customerToken]);

  if (!customer || !customerToken) {
    return (
      <main className="max-w-xl mx-auto px-4 py-20 text-center space-y-4">
        <h1 className="font-display text-3xl font-semibold">Sign in to view your account</h1>
        <button
          type="button"
          onClick={() => navigate('/login')}
          className="px-6 py-3 rounded-xl bg-[#641C32] text-white text-sm font-medium"
        >
          Go to Sign In
        </button>
      </main>
    );
  }

  const wishlistProducts = products.filter((p) => wishlistIds.includes(p.id));

  async function handleAddAddress(e: React.FormEvent) {
    e.preventDefault();
    try {
      const res = await fetch(withBase('/api/account/addresses'), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${customerToken}`,
        },
        body: JSON.stringify({
          label,
          fullName,
          phone,
          email: customer?.email,
          country: 'India',
          state: stateName,
          city,
          pinCode,
          houseStreet,
          fullAddress,
        }),
      });
      if (res.ok) {
        setAddrOpen(false);
        setCity('');
        setStateName('');
        setPinCode('');
        setHouseStreet('');
        setFullAddress('');
        await refreshCustomer();
        showToast('Address saved to your profile.');
      } else {
        const err = await safeJson<{ error?: string }>(res);
        showToast(err?.error || 'Could not save address.', 'error');
      }
    } catch {
      showToast('Network error.', 'error');
    }
  }

  async function handleDeleteAddress(id: string) {
    try {
      const res = await fetch(`/api/account/addresses/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${customerToken}` },
      });
      if (res.ok) {
        await refreshCustomer();
        showToast('Address removed.');
      }
    } catch {
      // ignore
    }
  }

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-14">
      <div className="bg-white rounded-2xl p-6 sm:p-8 border border-[#292525]/10 flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-full bg-[#641C32] text-white flex items-center justify-center font-display text-xl font-semibold">
            {customer.name.charAt(0).toUpperCase()}
          </div>
          <div>
            <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#292525]">
              {customer.name}
            </h1>
            <p className="text-xs text-[#292525]/65">
              {customer.email} · {customer.phone}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            logoutCustomer();
            navigate('/');
          }}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-[#292525]/20 text-xs font-semibold hover:bg-[#FAF7F2] self-start sm:self-auto"
        >
          <LogOut className="w-3.5 h-3.5" />
          Sign Out
        </button>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 mb-8 border-b border-[#292525]/10 pb-3">
        <button
          type="button"
          onClick={() => setTab('orders')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold ${
            tab === 'orders' ? 'bg-[#641C32] text-white' : 'bg-white text-[#292525]/75'
          }`}
        >
          <Package className="w-4 h-4" />
          Order History ({orders.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('addresses')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold ${
            tab === 'addresses' ? 'bg-[#641C32] text-white' : 'bg-white text-[#292525]/75'
          }`}
        >
          <MapPin className="w-4 h-4" />
          Saved Addresses ({customer.addresses.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('wishlist')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold ${
            tab === 'wishlist' ? 'bg-[#641C32] text-white' : 'bg-white text-[#292525]/75'
          }`}
        >
          <Heart className="w-4 h-4" />
          Wishlist ({wishlistProducts.length})
        </button>
      </div>

      {tab === 'orders' && (
        <div className="space-y-4">
          {loadingOrders ? (
            <p className="text-sm text-[#292525]/65">Loading your orders...</p>
          ) : orders.length === 0 ? (
            <div className="bg-white rounded-2xl p-10 text-center border border-[#292525]/10 space-y-3">
              <User className="w-8 h-8 mx-auto text-[#641C32]" />
              <p className="font-display text-2xl">No orders placed yet</p>
              <button
                type="button"
                onClick={() => navigate('/shop')}
                className="px-6 py-2.5 rounded-xl bg-[#641C32] text-white text-sm font-medium"
              >
                Explore Pakistani Suits
              </button>
            </div>
          ) : (
            orders.map((order) => (
              <div
                key={order.id}
                className="bg-white rounded-2xl p-6 border border-[#292525]/10 space-y-4"
              >
                <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[#292525]/10">
                  <div>
                    <p className="text-sm font-semibold text-[#641C32] tabular-nums">
                      Order {order.orderNumber}
                    </p>
                    <p className="text-xs text-[#292525]/60">
                      Placed on {formatShortDate(order.createdAt)} · {order.paymentStatus}
                    </p>
                  </div>
                  <div className="flex items-center gap-4">
                    <span className="text-xs font-semibold px-3 py-1 rounded-lg bg-[#EAD6D5]/60 text-[#641C32]">
                      {order.orderStatus}
                    </span>
                    <span className="text-base font-semibold text-[#292525] tabular-nums">
                      {formatINR(order.grandTotal)}
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {order.items.map((item, idx) => (
                    <div key={idx} className="flex items-center gap-3">
                      <img
                        src={safeImageSrc(item.image)}
                        alt={item.name}
                        referrerPolicy="no-referrer"
                        className="w-12 h-16 object-cover rounded-lg"
                      />
                      <div>
                        <p className="text-sm font-medium text-[#292525]">{item.name}</p>
                        <p className="text-xs text-[#292525]/60">
                          Size {item.size} · {item.color} · Qty {item.quantity}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {tab === 'addresses' && (
        <div className="space-y-6">
          <button
            type="button"
            onClick={() => setAddrOpen((v) => !v)}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#641C32] text-white text-xs font-semibold"
          >
            <Plus className="w-4 h-4" />
            {addrOpen ? 'Cancel' : 'Add New Address'}
          </button>

          {addrOpen && (
            <form
              onSubmit={handleAddAddress}
              className="bg-white rounded-2xl p-6 border border-[#292525]/10 grid grid-cols-1 sm:grid-cols-2 gap-4"
            >
              <input
                type="text"
                required
                value={label}
                onChange={(e) => setLabel(e.target.value)}
                placeholder="Label (Home / Office)"
                className="px-3.5 py-2.5 rounded-xl border border-[#292525]/20 text-sm"
              />
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Recipient Name"
                className="px-3.5 py-2.5 rounded-xl border border-[#292525]/20 text-sm"
              />
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="Phone Number"
                className="px-3.5 py-2.5 rounded-xl border border-[#292525]/20 text-sm"
              />
              <input
                type="text"
                required
                value={pinCode}
                onChange={(e) => setPinCode(e.target.value)}
                placeholder="PIN Code"
                className="px-3.5 py-2.5 rounded-xl border border-[#292525]/20 text-sm"
              />
              <input
                type="text"
                required
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="City"
                className="px-3.5 py-2.5 rounded-xl border border-[#292525]/20 text-sm"
              />
              <input
                type="text"
                required
                value={stateName}
                onChange={(e) => setStateName(e.target.value)}
                placeholder="State"
                className="px-3.5 py-2.5 rounded-xl border border-[#292525]/20 text-sm"
              />
              <input
                type="text"
                required
                value={houseStreet}
                onChange={(e) => setHouseStreet(e.target.value)}
                placeholder="House / Flat / Street"
                className="sm:col-span-2 px-3.5 py-2.5 rounded-xl border border-[#292525]/20 text-sm"
              />
              <input
                type="text"
                required
                value={fullAddress}
                onChange={(e) => setFullAddress(e.target.value)}
                placeholder="Full Address"
                className="sm:col-span-2 px-3.5 py-2.5 rounded-xl border border-[#292525]/20 text-sm"
              />
              <button
                type="submit"
                className="sm:col-span-2 py-3 rounded-xl bg-[#641C32] text-white text-sm font-semibold"
              >
                Save Address
              </button>
            </form>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {customer.addresses.map((addr: SavedAddress) => (
              <div
                key={addr.id}
                className="bg-white rounded-2xl p-5 border border-[#292525]/10 flex justify-between gap-4"
              >
                <div className="space-y-1 text-sm">
                  <p className="text-xs font-semibold uppercase tracking-wider text-[#641C32]">
                    {addr.label}
                  </p>
                  <p className="font-semibold text-[#292525]">{addr.fullName}</p>
                  <p className="text-[#292525]/75">{addr.houseStreet}</p>
                  <p className="text-[#292525]/75">{addr.fullAddress}</p>
                  <p className="text-[#292525]/75">
                    {addr.city}, {addr.state} — {addr.pinCode}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleDeleteAddress(addr.id)}
                  aria-label="Delete address"
                  className="text-[#292525]/45 hover:text-[#641C32] self-start"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'wishlist' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {wishlistProducts.length === 0 ? (
            <p className="col-span-full text-sm text-[#292525]/65">
              Your wishlist is empty. Tap the heart icon on any suit to save it here.
            </p>
          ) : (
            wishlistProducts.map((p) => <ProductCard key={p.id} product={p} />)
          )}
        </div>
      )}
    </main>
  );
}
