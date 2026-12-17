import React from 'react';
import { CheckCircle2, MessageCircle, Package, ShoppingBag, Truck } from 'lucide-react';
import { useStore } from '../context/StoreContext.tsx';
import { formatINR, getEstimatedDeliveryWindow, safeImageSrc } from '../utils/format.ts';

export function OrderConfirmationPage() {
  const { lastOrder, navigate } = useStore();

  if (!lastOrder) {
    return (
      <main className="max-w-3xl mx-auto px-4 py-20 text-center space-y-4">
        <h1 className="font-display text-3xl font-semibold">No recent order found</h1>
        <button
          type="button"
          onClick={() => navigate('/shop')}
          className="px-6 py-3 rounded-xl bg-[#641C32] text-white text-sm font-medium"
        >
          Explore Collections
        </button>
      </main>
    );
  }

  const whatsappText = encodeURIComponent(
    `Hello Maksad Boutique Concierge, I just placed order ${lastOrder.orderNumber} for ${formatINR(
      lastOrder.grandTotal
    )}.`
  );

  return (
    <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
      <div className="bg-white rounded-3xl p-8 sm:p-12 border border-[#292525]/10 shadow-sm space-y-8">
        {/* Animated Success Header */}
        <div className="text-center space-y-4 pb-8 border-b border-[#292525]/10">
          <div className="w-16 h-16 mx-auto rounded-full bg-[#EAD6D5]/60 text-[#641C32] flex items-center justify-center animate-bounce">
            <CheckCircle2 className="w-9 h-9" />
          </div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#641C32]">
            Order Confirmed · {lastOrder.orderNumber}
          </p>
          <h1 className="font-display text-3xl sm:text-5xl font-semibold text-[#292525]">
            Thank You for Shopping With Maksad Boutique!
          </h1>
          <p className="text-sm text-[#292525]/70 max-w-lg mx-auto">
            A confirmation receipt has been prepared for{' '}
            <strong className="text-[#292525]">{lastOrder.contact.email}</strong>. Our atelier team
            is inspecting and hand-packing your ensemble.
          </p>
        </div>

        {/* Key Metadata Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 text-sm">
          <div className="bg-[#FAF7F2] p-4 rounded-xl border border-[#292525]/8">
            <p className="text-xs text-[#292525]/55">Order Number</p>
            <p className="font-semibold text-[#641C32] mt-1 tabular-nums">
              {lastOrder.orderNumber}
            </p>
          </div>
          <div className="bg-[#FAF7F2] p-4 rounded-xl border border-[#292525]/8">
            <p className="text-xs text-[#292525]/55">Estimated Delivery</p>
            <p className="font-semibold text-[#292525] mt-1">
              {getEstimatedDeliveryWindow(lastOrder.deliveryMethod)}
            </p>
          </div>
          <div className="bg-[#FAF7F2] p-4 rounded-xl border border-[#292525]/8">
            <p className="text-xs text-[#292525]/55">Payment Method</p>
            <p className="font-semibold text-[#292525] mt-1 uppercase">
              {lastOrder.paymentMethod === 'cod' ? 'Cash on Delivery' : lastOrder.paymentMethod}
            </p>
          </div>
          <div className="bg-[#FAF7F2] p-4 rounded-xl border border-[#292525]/8">
            <p className="text-xs text-[#292525]/55">Total Amount</p>
            <p className="font-semibold text-[#641C32] mt-1 tabular-nums">
              {formatINR(lastOrder.grandTotal)}
            </p>
          </div>
        </div>

        {/* Shipping & Items */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 pt-2">
          <div className="space-y-3">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-[#641C32] flex items-center gap-1.5">
              <Truck className="w-4 h-4" />
              Shipping Destination
            </h2>
            <div className="bg-[#FAF7F2] p-5 rounded-2xl border border-[#292525]/8 text-sm space-y-1">
              <p className="font-semibold text-[#292525]">
                {lastOrder.shippingAddress.fullName}
              </p>
              <p className="text-[#292525]/75">{lastOrder.shippingAddress.houseStreet}</p>
              <p className="text-[#292525]/75">{lastOrder.shippingAddress.fullAddress}</p>
              <p className="text-[#292525]/75">
                {lastOrder.shippingAddress.city}, {lastOrder.shippingAddress.state} —{' '}
                {lastOrder.shippingAddress.pinCode}
              </p>
              <p className="text-xs text-[#292525]/60 pt-1">
                Phone: {lastOrder.shippingAddress.phone}
              </p>
            </div>
          </div>

          <div className="space-y-3">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-[#641C32] flex items-center gap-1.5">
              <Package className="w-4 h-4" />
              Ordered Ensembles ({lastOrder.items.length})
            </h2>
            <div className="space-y-3">
              {lastOrder.items.map((item, idx) => (
                <div
                  key={idx}
                  className="flex items-center gap-3.5 bg-[#FAF7F2] p-3 rounded-xl border border-[#292525]/8"
                >
                  <img
                    src={safeImageSrc(item.image)}
                    alt={item.name}
                    referrerPolicy="no-referrer"
                    className="w-12 h-16 object-cover rounded-lg"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-[#292525] truncate">{item.name}</p>
                    <p className="text-xs text-[#292525]/60">
                      Size {item.size} · {item.color} · Qty {item.quantity}
                    </p>
                  </div>
                  <span className="text-sm font-semibold text-[#641C32] tabular-nums">
                    {formatINR(item.unitPrice * item.quantity)}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Actions */}
        <div className="pt-6 border-t border-[#292525]/10 flex flex-col sm:flex-row items-center justify-center gap-4">
          <button
            type="button"
            onClick={() => navigate('/shop')}
            className="w-full sm:w-auto px-7 py-3.5 rounded-xl bg-[#641C32] text-white text-sm font-semibold hover:bg-[#4A1324] inline-flex items-center justify-center gap-2"
          >
            <ShoppingBag className="w-4 h-4" />
            Continue Shopping
          </button>
          <a
            href={`https://wa.me/919820144500?text=${whatsappText}`}
            target="_blank"
            rel="noopener noreferrer"
            className="w-full sm:w-auto px-7 py-3.5 rounded-xl border border-[#292525]/20 text-[#292525] text-sm font-semibold hover:bg-[#FAF7F2] inline-flex items-center justify-center gap-2"
          >
            <MessageCircle className="w-4 h-4 text-emerald-700" />
            WhatsApp Customer Support
          </a>
        </div>
      </div>
    </main>
  );
}
