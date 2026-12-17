import React, { useState } from 'react';
import { ArrowLeft, ArrowRight, Minus, Plus, ShieldCheck, ShoppingBag, Tag, Trash2, X } from 'lucide-react';
import { useStore } from '../context/StoreContext.tsx';
import { formatINR, safeImageSrc } from '../utils/format.ts';

export function CartPage() {
  const {
    cart,
    cartSubtotal,
    deliverySettings,
    appliedCoupon,
    applyCouponCode,
    removeCoupon,
    updateCartQuantity,
    removeFromCart,
    navigate,
  } = useStore();

  const [couponInput, setCouponInput] = useState('');
  const [couponFeedback, setCouponFeedback] = useState<{ ok: boolean; text: string } | null>(null);
  const [applying, setApplying] = useState(false);

  const couponDiscount = appliedCoupon?.discount || 0;
  const afterDiscount = Math.max(0, cartSubtotal - couponDiscount);
  const standardShipping =
    cart.length === 0
      ? 0
      : afterDiscount >= deliverySettings.freeShippingThreshold
        ? 0
        : deliverySettings.standardFee;
  const grandTotal = afterDiscount + standardShipping;

  async function handleApplyCoupon(e: React.FormEvent) {
    e.preventDefault();
    setApplying(true);
    const res = await applyCouponCode(couponInput);
    setCouponFeedback({ ok: res.ok, text: res.message });
    if (res.ok) setCouponInput('');
    setApplying(false);
  }

  if (cart.length === 0) {
    return (
      <main className="max-w-4xl mx-auto px-4 py-20 text-center space-y-5">
        <div className="w-16 h-16 mx-auto rounded-full bg-[#EAD6D5]/60 flex items-center justify-center text-[#641C32]">
          <ShoppingBag className="w-7 h-7" />
        </div>
        <h1 className="font-display text-4xl font-semibold text-[#292525]">
          Your Shopping Bag is Empty
        </h1>
        <p className="text-sm text-[#292525]/70 max-w-md mx-auto">
          Discover heirloom Pakistani 3-piece suits, breezy chikankari lawn, and festive chiffon
          crafted for timeless grace.
        </p>
        <button
          type="button"
          onClick={() => navigate('/shop')}
          className="px-7 py-3.5 rounded-xl bg-[#641C32] text-white text-sm font-medium hover:bg-[#4A1324] transition-colors"
        >
          Continue Shopping
        </button>
      </main>
    );
  }

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-14">
      <div className="pb-6 border-b border-[#292525]/10 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#641C32]">
            Maksad Boutique
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#292525] mt-1">
            Shopping Bag
          </h1>
        </div>
        <button
          type="button"
          onClick={() => navigate('/shop')}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#641C32] hover:underline self-start sm:self-auto"
        >
          <ArrowLeft className="w-4 h-4" />
          Continue Shopping
        </button>
      </div>

      <div className="pt-8 grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
        {/* Cart Items */}
        <div className="lg:col-span-8 space-y-4">
          {cart.map((item) => (
            <div
              key={`${item.productId}-${item.size}-${item.color}`}
              className="bg-white rounded-2xl p-4 sm:p-5 border border-[#292525]/10 flex flex-col sm:flex-row gap-5"
            >
              <button
                type="button"
                onClick={() => navigate(`/product/${item.slug}`)}
                className="w-24 sm:w-28 aspect-[3/4] rounded-xl overflow-hidden bg-[#F2ECE3] shrink-0 cursor-pointer"
              >
                <img
                  src={safeImageSrc(item.image)}
                  alt={item.name}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </button>

              <div className="flex-1 flex flex-col justify-between gap-4">
                <div className="flex items-start justify-between gap-4">
                  <div className="space-y-1">
                    <button
                      type="button"
                      onClick={() => navigate(`/product/${item.slug}`)}
                      className="font-serif text-lg font-semibold text-[#292525] hover:text-[#641C32] text-left"
                    >
                      {item.name}
                    </button>
                    <p className="text-xs text-[#292525]/65">
                      Size: <strong className="text-[#292525]">{item.size}</strong> · Color:{' '}
                      <strong className="text-[#292525]">{item.color}</strong>
                    </p>
                    {item.fabric && <p className="text-xs text-[#292525]/55">{item.fabric}</p>}
                  </div>
                  <button
                    type="button"
                    onClick={() => removeFromCart(item.productId, item.size, item.color)}
                    aria-label="Remove product"
                    className="p-2 text-[#292525]/50 hover:text-[#641C32] rounded-lg hover:bg-[#FAF7F2]"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-[#292525]/8">
                  <div className="flex items-center gap-3">
                    <span className="text-xs text-[#292525]/60">Quantity</span>
                    <div className="inline-flex items-center border border-[#292525]/15 rounded-xl bg-[#FAF7F2]">
                      <button
                        type="button"
                        onClick={() =>
                          updateCartQuantity(
                            item.productId,
                            item.size,
                            item.color,
                            item.quantity - 1
                          )
                        }
                        aria-label="Decrease quantity"
                        className="p-2 text-[#292525] hover:text-[#641C32]"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="w-8 text-center text-sm font-semibold tabular-nums">
                        {item.quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() =>
                          updateCartQuantity(
                            item.productId,
                            item.size,
                            item.color,
                            item.quantity + 1
                          )
                        }
                        aria-label="Increase quantity"
                        className="p-2 text-[#292525] hover:text-[#641C32]"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="text-right tabular-nums">
                    <p className="text-base font-semibold text-[#641C32]">
                      {formatINR(item.price * item.quantity)}
                    </p>
                    <p className="text-xs text-[#292525]/55">
                      {formatINR(item.price)} each
                    </p>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Summary Card */}
        <aside className="lg:col-span-4 bg-white rounded-2xl p-6 border border-[#292525]/10 space-y-5 lg:sticky lg:top-24">
          <h2 className="font-display text-2xl font-semibold text-[#292525] pb-3 border-b border-[#292525]/10">
            Order Summary
          </h2>

          {/* Coupon Form */}
          <form onSubmit={handleApplyCoupon} className="space-y-2">
            <label htmlFor="cart-coupon" className="text-xs font-semibold text-[#292525]">
              Promo / Privilege Code
            </label>
            <div className="flex gap-2">
              <div className="relative flex-1">
                <Tag className="w-4 h-4 text-[#292525]/45 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  id="cart-coupon"
                  type="text"
                  value={couponInput}
                  onChange={(e) => setCouponInput(e.target.value)}
                  placeholder="Try MAKSAD10"
                  className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-[#292525]/15 text-sm uppercase focus:outline-none focus:border-[#641C32]"
                />
              </div>
              <button
                type="submit"
                disabled={applying}
                className="px-4 py-2.5 rounded-xl bg-[#292525] text-white text-xs font-semibold hover:bg-black"
              >
                Apply
              </button>
            </div>
            {couponFeedback && (
              <p
                className={`text-xs ${
                  couponFeedback.ok ? 'text-emerald-700' : 'text-red-600'
                }`}
              >
                {couponFeedback.text}
              </p>
            )}
            {appliedCoupon && (
              <div className="flex items-center justify-between bg-[#EAD6D5]/45 px-3 py-2 rounded-lg text-xs text-[#641C32] font-medium">
                <span>Applied: {appliedCoupon.coupon.code}</span>
                <button
                  type="button"
                  onClick={removeCoupon}
                  aria-label="Remove coupon"
                  className="hover:text-black"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}
          </form>

          <div className="space-y-2.5 pt-3 border-t border-[#292525]/10 text-sm tabular-nums">
            <div className="flex justify-between text-[#292525]/75">
              <span>Subtotal</span>
              <span>{formatINR(cartSubtotal)}</span>
            </div>
            {couponDiscount > 0 && (
              <div className="flex justify-between text-emerald-700 font-medium">
                <span>Coupon ({appliedCoupon?.coupon.code})</span>
                <span>-{formatINR(couponDiscount)}</span>
              </div>
            )}
            <div className="flex justify-between text-[#292525]/75">
              <span>Estimated Shipping</span>
              <span>
                {standardShipping === 0 ? 'Complimentary' : formatINR(standardShipping)}
              </span>
            </div>
            <div className="flex justify-between text-base font-semibold text-[#292525] pt-3 border-t border-[#292525]/10">
              <span>Total Payable</span>
              <span className="text-[#641C32] text-lg">{formatINR(grandTotal)}</span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => navigate('/checkout')}
            className="w-full py-3.5 px-5 rounded-xl bg-[#641C32] text-white text-sm font-semibold hover:bg-[#4A1324] transition-colors inline-flex items-center justify-center gap-2"
          >
            Proceed to Checkout
            <ArrowRight className="w-4 h-4" />
          </button>

          <p className="text-xs text-[#292525]/60 flex items-center justify-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-[#641C32]" />
            100% Secure Payment · COD & Razorpay Enabled
          </p>
        </aside>
      </div>
    </main>
  );
}
