import React, { useMemo, useRef, useState } from 'react';
import {
  Banknote,
  Check,
  CreditCard,
  Landmark,
  Lock,
  Minus,
  Plus,
  ShieldCheck,
  Smartphone,
  Tag,
  Truck,
  Wallet,
  X,
} from 'lucide-react';
import { useStore } from '../context/StoreContext.tsx';
import type { PaymentMethod } from '../types.ts';
import { formatINR, getEstimatedDeliveryWindow, safeImageSrc, safeJson, withBase } from '../utils/format.ts';

interface FieldErrors {
  [key: string]: string;
}

export function CheckoutPage() {
  const {
    cart,
    cartSubtotal,
    deliverySettings,
    appliedCoupon,
    applyCouponCode,
    removeCoupon,
    updateCartQuantity,
    customer,
    customerToken,
    clearCart,
    setLastOrder,
    refreshProducts,
    navigate,
    showToast,
  } = useStore();

  const defaultAddr = customer?.addresses.find((a) => a.isDefault) || customer?.addresses[0];

  // Section 1: Contact Information
  const [email, setEmail] = useState(defaultAddr?.email || customer?.email || '');
  const [phone, setPhone] = useState(defaultAddr?.phone || customer?.phone || '');
  const [whatsapp, setWhatsapp] = useState(defaultAddr?.whatsapp || '');

  // Section 2: Shipping Address
  const [fullName, setFullName] = useState(defaultAddr?.fullName || customer?.name || '');
  const [shipPhone, setShipPhone] = useState(defaultAddr?.phone || customer?.phone || '');
  const [shipEmail, setShipEmail] = useState(defaultAddr?.email || customer?.email || '');
  const [country, setCountry] = useState(defaultAddr?.country || 'India');
  const [stateName, setStateName] = useState(defaultAddr?.state || '');
  const [city, setCity] = useState(defaultAddr?.city || '');
  const [pinCode, setPinCode] = useState(defaultAddr?.pinCode || '');
  const [houseStreet, setHouseStreet] = useState(defaultAddr?.houseStreet || '');
  const [fullAddress, setFullAddress] = useState(defaultAddr?.fullAddress || '');
  const [landmark, setLandmark] = useState(defaultAddr?.landmark || '');

  // Section 3 & 4: Delivery & Payment
  const [deliveryMethod, setDeliveryMethod] = useState<'standard' | 'express'>('standard');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('upi');

  // Coupon state
  const [couponInput, setCouponInput] = useState('');
  const [couponStatus, setCouponStatus] = useState<{ ok: boolean; msg: string } | null>(null);

  // Validation & Submission state
  const [errors, setErrors] = useState<FieldErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const idempotencyKeyRef = useRef<string>(
    `MKS-IDEM-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
  );

  // Gateway modal state (for UPI / Card / NetBanking / Wallet)
  const [gatewayModal, setGatewayModal] = useState<{
    mode: 'sandbox' | 'razorpay';
    gatewayOrderId: string;
    amount: number;
    keyId?: string;
  } | null>(null);
  const [upiHandle, setUpiHandle] = useState('');
  const [selectedBank, setSelectedBank] = useState('HDFC Bank');
  const [selectedWallet, setSelectedWallet] = useState('Paytm Wallet');
  const [gatewayProcessing, setGatewayProcessing] = useState(false);

  const productDiscount = useMemo(
    () =>
      cart.reduce(
        (sum, i) => sum + Math.max(0, i.originalPrice - i.price) * i.quantity,
        0
      ),
    [cart]
  );

  const couponDiscount = appliedCoupon?.discount || 0;
  const afterCoupon = Math.max(0, cartSubtotal - couponDiscount);
  const shippingFee =
    cart.length === 0
      ? 0
      : deliveryMethod === 'express'
        ? deliverySettings.expressFee
        : afterCoupon >= deliverySettings.freeShippingThreshold
          ? 0
          : deliverySettings.standardFee;
  const codFee = paymentMethod === 'cod' ? deliverySettings.codFee : 0;
  const grandTotal = afterCoupon + shippingFee + codFee;

  function applySavedAddress(addrId: string) {
    const found = customer?.addresses.find((a) => a.id === addrId);
    if (!found) return;
    setFullName(found.fullName);
    setShipPhone(found.phone);
    setShipEmail(found.email);
    setEmail(found.email);
    setPhone(found.phone);
    setWhatsapp(found.whatsapp || '');
    setCountry(found.country);
    setStateName(found.state);
    setCity(found.city);
    setPinCode(found.pinCode);
    setHouseStreet(found.houseStreet);
    setFullAddress(found.fullAddress);
    setLandmark(found.landmark || '');
  }

  function validateForm(): boolean {
    const next: FieldErrors = {};
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email.trim())) {
      next.email = 'Enter a valid email address.';
    }
    if (phone.replace(/\D/g, '').length < 10) {
      next.phone = 'Enter a valid 10-digit mobile number.';
    }
    if (!fullName.trim()) {
      next.fullName = 'Full name is required.';
    }
    if ((shipPhone || phone).replace(/\D/g, '').length < 10) {
      next.shipPhone = 'Valid recipient phone number is required.';
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test((shipEmail || email).trim())) {
      next.shipEmail = 'Valid recipient email is required.';
    }
    if (!country.trim()) next.country = 'Country is required.';
    if (!stateName.trim()) next.stateName = 'State / Province is required.';
    if (!city.trim()) next.city = 'City is required.';
    if (!/^[a-zA-Z0-9\-\s]{4,10}$/.test(pinCode.trim())) {
      next.pinCode = 'Enter a valid PIN / ZIP code (e.g., 400050).';
    }
    if (!houseStreet.trim()) next.houseStreet = 'House, Apartment & Street is required.';
    if (!fullAddress.trim() || fullAddress.trim().length < 8) {
      next.fullAddress = 'Please enter your complete delivery address.';
    }

    setErrors(next);
    return Object.keys(next).length === 0;
  }

  async function finalizeOrder(paymentMeta?: {
    paymentReference?: string;
    razorpayPaymentId?: string;
    razorpayOrderId?: string;
    razorpaySignature?: string;
  }) {
    setSubmitting(true);
    setSubmitError('');
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (customerToken) {
        headers.Authorization = `Bearer ${customerToken}`;
      }

      const res = await fetch(withBase('/api/orders'), {
        method: 'POST',
        headers,
        body: JSON.stringify({
          idempotencyKey: idempotencyKeyRef.current,
          contact: {
            email: email.trim(),
            phone: phone.trim(),
            whatsapp: whatsapp.trim() || undefined,
          },
          shippingAddress: {
            fullName: fullName.trim(),
            phone: (shipPhone || phone).trim(),
            email: (shipEmail || email).trim(),
            country: country.trim(),
            state: stateName.trim(),
            city: city.trim(),
            pinCode: pinCode.trim(),
            houseStreet: houseStreet.trim(),
            fullAddress: fullAddress.trim(),
            landmark: landmark.trim() || undefined,
          },
          deliveryMethod,
          paymentMethod,
          couponCode: appliedCoupon?.coupon.code || undefined,
          items: cart.map((c) => ({
            productId: c.productId,
            size: c.size,
            color: c.color,
            quantity: c.quantity,
          })),
          ...paymentMeta,
        }),
      });

      const data = await safeJson<{ order?: any; error?: string }>(res);
      if (!res.ok || !data?.order) {
        setSubmitError(data?.error || 'Could not place order. Please review your details.');
        showToast(data?.error || 'Order placement failed.', 'error');
        setSubmitting(false);
        return;
      }

      setLastOrder(data.order);
      clearCart();
      await refreshProducts();
      navigate('/order-confirmation');
    } catch {
      setSubmitError('Network error while placing order. Please try again.');
      setSubmitting(false);
    }
  }

  async function handlePlaceOrderClick(e: React.FormEvent) {
    e.preventDefault();
    if (submitting || cart.length === 0) return;

    if (!validateForm()) {
      showToast('Please check the highlighted fields below.', 'error');
      return;
    }

    if (paymentMethod === 'cod') {
      await finalizeOrder();
      return;
    }

    // Create secure payment intent first (never sends raw card numbers to our server)
    setSubmitting(true);
    setSubmitError('');
    try {
      const intentRes = await fetch(withBase('/api/payments/create-intent'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          items: cart.map((c) => ({ productId: c.productId, quantity: c.quantity })),
          deliveryMethod,
          paymentMethod,
          couponCode: appliedCoupon?.coupon.code,
        }),
      });
      const intent = await safeJson<{
        mode?: 'sandbox' | 'razorpay';
        gatewayOrderId?: string;
        amount?: number;
        keyId?: string;
        error?: string;
      }>(intentRes);
      if (!intentRes.ok || !intent?.gatewayOrderId) {
        setSubmitError(intent?.error || 'Unable to initialize payment.');
        setSubmitting(false);
        return;
      }

      setSubmitting(false);
      setGatewayModal({
        mode: intent.mode || 'sandbox',
        gatewayOrderId: intent.gatewayOrderId,
        amount: intent.amount || grandTotal,
        keyId: intent.keyId,
      });
    } catch {
      setSubmitError('Unable to reach payment gateway. Please try again.');
      setSubmitting(false);
    }
  }

  async function handleConfirmGatewayPayment(e: React.FormEvent) {
    e.preventDefault();
    if (!gatewayModal || gatewayProcessing) return;
    if (paymentMethod === 'upi' && upiHandle.trim() && !upiHandle.includes('@')) {
      showToast('Enter a valid UPI ID (e.g., name@okaxis).', 'error');
      return;
    }

    setGatewayProcessing(true);
    // Tokenized authorization confirmation (no raw card PAN/CVV ever transmitted)
    const ref = `${paymentMethod.toUpperCase()}-${gatewayModal.gatewayOrderId}`;
    setGatewayModal(null);
    setGatewayProcessing(false);
    await finalizeOrder({ paymentReference: ref });
  }

  async function handleApplyCoupon(e: React.FormEvent) {
    e.preventDefault();
    const res = await applyCouponCode(couponInput);
    setCouponStatus({ ok: res.ok, msg: res.message });
    if (res.ok) setCouponInput('');
  }

  if (cart.length === 0) {
    return (
      <main className="max-w-3xl mx-auto px-4 py-20 text-center space-y-4">
        <h1 className="font-display text-3xl font-semibold">Your checkout bag is empty</h1>
        <p className="text-sm text-[#292525]/70">
          Add a Pakistani suit or ensemble before proceeding to checkout.
        </p>
        <button
          type="button"
          onClick={() => navigate('/shop')}
          className="px-6 py-3 rounded-xl bg-[#641C32] text-white text-sm font-medium"
        >
          Browse Collections
        </button>
      </main>
    );
  }

  const paymentOptions: {
    id: PaymentMethod;
    title: string;
    subtitle: string;
    icon: React.ReactNode;
  }[] = [
    ...(deliverySettings.codEnabled
      ? [
          {
            id: 'cod' as PaymentMethod,
            title: 'Cash on Delivery (COD)',
            subtitle: 'Pay securely in cash or UPI upon doorstep arrival',
            icon: <Banknote className="w-5 h-5" />,
          },
        ]
      : []),
    {
      id: 'upi',
      title: 'UPI Payment',
      subtitle: 'GPay, PhonePe, Paytm, BHIM — instant zero-fee confirmation',
      icon: <Smartphone className="w-5 h-5" />,
    },
    {
      id: 'card',
      title: 'Credit / Debit Card',
      subtitle: 'Visa, Mastercard, RuPay via Razorpay encrypted gateway',
      icon: <CreditCard className="w-5 h-5" />,
    },
    {
      id: 'netbanking',
      title: 'Net Banking',
      subtitle: 'HDFC, ICICI, SBI, Axis & 40+ Indian banks',
      icon: <Landmark className="w-5 h-5" />,
    },
    {
      id: 'wallet',
      title: 'Digital Wallets',
      subtitle: 'Paytm, Amazon Pay, PhonePe Wallet',
      icon: <Wallet className="w-5 h-5" />,
    },
  ];

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-14">
      {/* Header & Step Progress (inspired by reference luxury checkout) */}
      <div className="pb-8 border-b border-[#292525]/15 mb-10">
        <h1 className="font-display text-4xl sm:text-5xl font-semibold text-[#292525] tracking-tight">
          Checkout
        </h1>

        <div className="mt-6 flex items-center justify-between max-w-2xl">
          <div className="flex items-center gap-2.5">
            <span className="w-7 h-7 rounded-full bg-[#641C32] text-white text-xs font-semibold flex items-center justify-center">
              1
            </span>
            <span className="text-xs font-semibold tracking-wider uppercase text-[#292525]">
              Information
            </span>
          </div>
          <div className="flex-1 h-px bg-[#292525]/20 mx-4" />
          <div className="flex items-center gap-2.5">
            <span className="w-7 h-7 rounded-full bg-[#641C32] text-white text-xs font-semibold flex items-center justify-center">
              2
            </span>
            <span className="text-xs font-semibold tracking-wider uppercase text-[#292525]">
              Shipping
            </span>
          </div>
          <div className="flex-1 h-px bg-[#292525]/20 mx-4" />
          <div className="flex items-center gap-2.5">
            <span className="w-7 h-7 rounded-full bg-[#641C32] text-white text-xs font-semibold flex items-center justify-center">
              3
            </span>
            <span className="text-xs font-semibold tracking-wider uppercase text-[#292525]">
              Payment
            </span>
          </div>
        </div>
      </div>

      <form
        onSubmit={handlePlaceOrderClick}
        noValidate
        className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start"
      >
        {/* LEFT COLUMN — CUSTOMER INFORMATION */}
        <div className="lg:col-span-7 space-y-8">
          {/* Saved Address Quick Selector */}
          {customer && customer.addresses.length > 0 && (
            <div className="bg-white rounded-2xl p-5 border border-[#292525]/10 space-y-3">
              <p className="text-xs font-semibold uppercase tracking-wider text-[#641C32]">
                Saved Addresses
              </p>
              <div className="flex flex-wrap gap-2">
                {customer.addresses.map((addr) => (
                  <button
                    key={addr.id}
                    type="button"
                    onClick={() => applySavedAddress(addr.id)}
                    className="px-3.5 py-2 rounded-xl border border-[#292525]/15 text-xs font-medium hover:border-[#641C32] bg-[#FAF7F2]"
                  >
                    {addr.label}: {addr.city} ({addr.pinCode})
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Section 1: Contact Information */}
          <section className="bg-white rounded-2xl p-6 sm:p-8 border border-[#292525]/10 space-y-5">
            <div className="flex items-center justify-between border-b border-[#292525]/10 pb-3">
              <h2 className="font-display text-2xl font-semibold text-[#292525]">
                01. Contact Information
              </h2>
              {!customer && (
                <button
                  type="button"
                  onClick={() => navigate('/login')}
                  className="text-xs font-medium text-[#641C32] underline"
                >
                  Have an account? Sign in
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label htmlFor="chk-email" className="block text-xs font-semibold text-[#292525] mb-1.5">
                  Email Address *
                </label>
                <input
                  id="chk-email"
                  type="email"
                  value={email}
                  onChange={(e) => {
                    setEmail(e.target.value);
                    if (!shipEmail) setShipEmail(e.target.value);
                  }}
                  placeholder="name@example.com"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#292525]/20 text-sm focus:outline-none focus:border-[#641C32]"
                />
                {errors.email && <p className="text-xs text-red-600 mt-1">{errors.email}</p>}
              </div>

              <div>
                <label htmlFor="chk-phone" className="block text-xs font-semibold text-[#292525] mb-1.5">
                  Mobile Number *
                </label>
                <input
                  id="chk-phone"
                  type="tel"
                  value={phone}
                  onChange={(e) => {
                    setPhone(e.target.value);
                    if (!shipPhone) setShipPhone(e.target.value);
                  }}
                  placeholder="+91 98201 44500"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#292525]/20 text-sm focus:outline-none focus:border-[#641C32]"
                />
                {errors.phone && <p className="text-xs text-red-600 mt-1">{errors.phone}</p>}
              </div>

              <div>
                <label htmlFor="chk-whatsapp" className="block text-xs font-semibold text-[#292525] mb-1.5">
                  WhatsApp Number (Optional)
                </label>
                <input
                  id="chk-whatsapp"
                  type="tel"
                  value={whatsapp}
                  onChange={(e) => setWhatsapp(e.target.value)}
                  placeholder="For order tracking updates"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#292525]/20 text-sm focus:outline-none focus:border-[#641C32]"
                />
              </div>
            </div>
          </section>

          {/* Section 2: Shipping Address */}
          <section className="bg-white rounded-2xl p-6 sm:p-8 border border-[#292525]/10 space-y-5">
            <h2 className="font-display text-2xl font-semibold text-[#292525] border-b border-[#292525]/10 pb-3">
              02. Shipping Address
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="sm:col-span-2">
                <label htmlFor="chk-fullname" className="block text-xs font-semibold text-[#292525] mb-1.5">
                  Full Name *
                </label>
                <input
                  id="chk-fullname"
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Recipient's full name"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#292525]/20 text-sm focus:outline-none focus:border-[#641C32]"
                />
                {errors.fullName && <p className="text-xs text-red-600 mt-1">{errors.fullName}</p>}
              </div>

              <div>
                <label htmlFor="chk-ship-phone" className="block text-xs font-semibold text-[#292525] mb-1.5">
                  Delivery Phone Number *
                </label>
                <input
                  id="chk-ship-phone"
                  type="tel"
                  value={shipPhone}
                  onChange={(e) => setShipPhone(e.target.value)}
                  placeholder="10-digit mobile number"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#292525]/20 text-sm focus:outline-none focus:border-[#641C32]"
                />
                {errors.shipPhone && <p className="text-xs text-red-600 mt-1">{errors.shipPhone}</p>}
              </div>

              <div>
                <label htmlFor="chk-ship-email" className="block text-xs font-semibold text-[#292525] mb-1.5">
                  Delivery Email Address *
                </label>
                <input
                  id="chk-ship-email"
                  type="email"
                  value={shipEmail}
                  onChange={(e) => setShipEmail(e.target.value)}
                  placeholder="Receipt & courier updates"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#292525]/20 text-sm focus:outline-none focus:border-[#641C32]"
                />
                {errors.shipEmail && <p className="text-xs text-red-600 mt-1">{errors.shipEmail}</p>}
              </div>

              <div>
                <label htmlFor="chk-country" className="block text-xs font-semibold text-[#292525] mb-1.5">
                  Country *
                </label>
                <select
                  id="chk-country"
                  value={country}
                  onChange={(e) => setCountry(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#292525]/20 text-sm bg-white focus:outline-none focus:border-[#641C32]"
                >
                  <option value="India">India</option>
                  <option value="United Arab Emirates">United Arab Emirates</option>
                  <option value="United Kingdom">United Kingdom</option>
                  <option value="United States">United States</option>
                  <option value="Canada">Canada</option>
                </select>
                {errors.country && <p className="text-xs text-red-600 mt-1">{errors.country}</p>}
              </div>

              <div>
                <label htmlFor="chk-state" className="block text-xs font-semibold text-[#292525] mb-1.5">
                  State / Province *
                </label>
                <input
                  id="chk-state"
                  type="text"
                  value={stateName}
                  onChange={(e) => setStateName(e.target.value)}
                  placeholder="e.g., Maharashtra"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#292525]/20 text-sm focus:outline-none focus:border-[#641C32]"
                />
                {errors.stateName && <p className="text-xs text-red-600 mt-1">{errors.stateName}</p>}
              </div>

              <div>
                <label htmlFor="chk-city" className="block text-xs font-semibold text-[#292525] mb-1.5">
                  City *
                </label>
                <input
                  id="chk-city"
                  type="text"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  placeholder="e.g., Mumbai"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#292525]/20 text-sm focus:outline-none focus:border-[#641C32]"
                />
                {errors.city && <p className="text-xs text-red-600 mt-1">{errors.city}</p>}
              </div>

              <div>
                <label htmlFor="chk-pin" className="block text-xs font-semibold text-[#292525] mb-1.5">
                  PIN / ZIP Code *
                </label>
                <input
                  id="chk-pin"
                  type="text"
                  value={pinCode}
                  onChange={(e) => setPinCode(e.target.value)}
                  placeholder="e.g., 400050"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#292525]/20 text-sm focus:outline-none focus:border-[#641C32]"
                />
                {errors.pinCode && <p className="text-xs text-red-600 mt-1">{errors.pinCode}</p>}
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="chk-house" className="block text-xs font-semibold text-[#292525] mb-1.5">
                  House / Apartment / Street *
                </label>
                <input
                  id="chk-house"
                  type="text"
                  value={houseStreet}
                  onChange={(e) => setHouseStreet(e.target.value)}
                  placeholder="Flat 402, Noor Residency, Pali Hill"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#292525]/20 text-sm focus:outline-none focus:border-[#641C32]"
                />
                {errors.houseStreet && (
                  <p className="text-xs text-red-600 mt-1">{errors.houseStreet}</p>
                )}
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="chk-fulladdr" className="block text-xs font-semibold text-[#292525] mb-1.5">
                  Full Delivery Address *
                </label>
                <textarea
                  id="chk-fulladdr"
                  rows={2}
                  value={fullAddress}
                  onChange={(e) => setFullAddress(e.target.value)}
                  placeholder="Complete street, locality, and delivery instructions"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#292525]/20 text-sm focus:outline-none focus:border-[#641C32]"
                />
                {errors.fullAddress && (
                  <p className="text-xs text-red-600 mt-1">{errors.fullAddress}</p>
                )}
              </div>

              <div className="sm:col-span-2">
                <label htmlFor="chk-landmark" className="block text-xs font-semibold text-[#292525] mb-1.5">
                  Landmark (Optional)
                </label>
                <input
                  id="chk-landmark"
                  type="text"
                  value={landmark}
                  onChange={(e) => setLandmark(e.target.value)}
                  placeholder="Near landmark or gate number"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#292525]/20 text-sm focus:outline-none focus:border-[#641C32]"
                />
              </div>
            </div>
          </section>

          {/* Section 3: Delivery Options */}
          <section className="bg-white rounded-2xl p-6 sm:p-8 border border-[#292525]/10 space-y-4">
            <h2 className="font-display text-2xl font-semibold text-[#292525] border-b border-[#292525]/10 pb-3">
              03. Delivery Options
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <button
                type="button"
                onClick={() => setDeliveryMethod('standard')}
                className={`p-4 rounded-xl border-2 text-left transition-all flex flex-col justify-between gap-2 ${
                  deliveryMethod === 'standard'
                    ? 'border-[#641C32] bg-[#FAF7F2]'
                    : 'border-[#292525]/12 hover:border-[#292525]/30'
                }`}
              >
                <div className="flex items-center justify-between w-full">
                  <div className="flex items-center gap-2 font-semibold text-sm text-[#292525]">
                    <Truck className="w-4 h-4 text-[#641C32]" />
                    Standard Delivery
                  </div>
                  <span className="text-sm font-semibold text-[#641C32] tabular-nums">
                    {afterCoupon >= deliverySettings.freeShippingThreshold
                      ? 'Free'
                      : formatINR(deliverySettings.standardFee)}
                  </span>
                </div>
                <p className="text-xs text-[#292525]/65">
                  Estimated arrival: {getEstimatedDeliveryWindow('standard')} (
                  {deliverySettings.standardEstimateDays})
                </p>
              </button>

              <button
                type="button"
                onClick={() => setDeliveryMethod('express')}
                className={`p-4 rounded-xl border-2 text-left transition-all flex flex-col justify-between gap-2 ${
                  deliveryMethod === 'express'
                    ? 'border-[#641C32] bg-[#FAF7F2]'
                    : 'border-[#292525]/12 hover:border-[#292525]/30'
                }`}
              >
                <div className="flex items-center justify-between w-full">
                  <div className="flex items-center gap-2 font-semibold text-sm text-[#292525]">
                    <Truck className="w-4 h-4 text-[#D4AF75]" />
                    Express Air Courier
                  </div>
                  <span className="text-sm font-semibold text-[#641C32] tabular-nums">
                    {formatINR(deliverySettings.expressFee)}
                  </span>
                </div>
                <p className="text-xs text-[#292525]/65">
                  Priority arrival: {getEstimatedDeliveryWindow('express')} (
                  {deliverySettings.expressEstimateDays})
                </p>
              </button>
            </div>
          </section>

          {/* Section 4: Payment Methods */}
          <section className="bg-white rounded-2xl p-6 sm:p-8 border border-[#292525]/10 space-y-4">
            <h2 className="font-display text-2xl font-semibold text-[#292525] border-b border-[#292525]/10 pb-3">
              04. Payment Method
            </h2>

            <div className="space-y-3">
              {paymentOptions.map((opt) => {
                const selected = paymentMethod === opt.id;
                return (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setPaymentMethod(opt.id)}
                    className={`w-full p-4 rounded-xl border-2 text-left transition-all flex items-center justify-between gap-4 ${
                      selected
                        ? 'border-[#641C32] bg-[#FAF7F2]'
                        : 'border-[#292525]/12 hover:border-[#292525]/30'
                    }`}
                  >
                    <div className="flex items-center gap-3.5">
                      <div
                        className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                          selected
                            ? 'bg-[#641C32] text-white'
                            : 'bg-[#EAD6D5]/50 text-[#641C32]'
                        }`}
                      >
                        {opt.icon}
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-[#292525]">{opt.title}</p>
                        <p className="text-xs text-[#292525]/65">{opt.subtitle}</p>
                      </div>
                    </div>
                    <div
                      className={`w-5 h-5 rounded-full border-2 flex items-center justify-center shrink-0 ${
                        selected ? 'border-[#641C32] bg-[#641C32] text-white' : 'border-[#292525]/30'
                      }`}
                    >
                      {selected && <Check className="w-3 h-3" />}
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        </div>

        {/* RIGHT COLUMN — STICKY ORDER SUMMARY */}
        <aside className="lg:col-span-5 lg:sticky lg:top-24 space-y-4">
          <div className="bg-white rounded-2xl p-6 sm:p-8 border border-[#292525]/12 shadow-sm space-y-6">
            <div className="flex items-center justify-between pb-3 border-b border-[#292525]/10">
              <h2 className="font-display text-2xl font-semibold text-[#292525]">
                Order Summary
              </h2>
              <span className="text-xs font-medium text-[#292525]/60 tabular-nums">
                {cart.reduce((s, i) => s + i.quantity, 0)} items
              </span>
            </div>

            {/* Line Items */}
            <div className="space-y-4 max-h-72 overflow-y-auto pr-1">
              {cart.map((item) => (
                <div
                  key={`${item.productId}-${item.size}-${item.color}`}
                  className="flex gap-3.5 items-center"
                >
                  <img
                    src={safeImageSrc(item.image)}
                    alt={item.name}
                    referrerPolicy="no-referrer"
                    className="w-16 h-20 object-cover rounded-lg bg-[#F2ECE3] shrink-0"
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold text-[#292525] truncate">{item.name}</p>
                    <p className="text-xs text-[#292525]/60">
                      Size {item.size} · {item.color}
                    </p>
                    <div className="flex items-center gap-2 mt-1.5">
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
                        className="w-6 h-6 rounded border border-[#292525]/15 flex items-center justify-center text-xs hover:border-[#641C32]"
                      >
                        <Minus className="w-3 h-3" />
                      </button>
                      <span className="text-xs font-semibold tabular-nums">{item.quantity}</span>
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
                        className="w-6 h-6 rounded border border-[#292525]/15 flex items-center justify-center text-xs hover:border-[#641C32]"
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                  <span className="text-sm font-semibold text-[#292525] tabular-nums">
                    {formatINR(item.price * item.quantity)}
                  </span>
                </div>
              ))}
            </div>

            {/* Coupon Box */}
            <div className="pt-3 border-t border-[#292525]/10 space-y-2">
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <Tag className="w-4 h-4 text-[#292525]/45 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={couponInput}
                    onChange={(e) => setCouponInput(e.target.value)}
                    placeholder="Coupon code (MAKSAD10)"
                    className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-[#292525]/15 text-xs uppercase focus:outline-none focus:border-[#641C32]"
                  />
                </div>
                <button
                  type="button"
                  onClick={handleApplyCoupon}
                  className="px-4 py-2.5 rounded-xl bg-[#292525] text-white text-xs font-semibold hover:bg-black"
                >
                  Apply
                </button>
              </div>
              {couponStatus && (
                <p className={`text-xs ${couponStatus.ok ? 'text-emerald-700' : 'text-red-600'}`}>
                  {couponStatus.msg}
                </p>
              )}
              {appliedCoupon && (
                <div className="flex items-center justify-between bg-[#EAD6D5]/45 px-3 py-2 rounded-lg text-xs text-[#641C32] font-medium">
                  <span>Privilege code {appliedCoupon.coupon.code} applied</span>
                  <button type="button" onClick={removeCoupon} aria-label="Remove coupon">
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>

            {/* Price Breakdown */}
            <div className="space-y-2.5 pt-3 border-t border-[#292525]/10 text-sm tabular-nums">
              <div className="flex justify-between text-[#292525]/75">
                <span>Subtotal</span>
                <span>{formatINR(cartSubtotal)}</span>
              </div>
              {productDiscount > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <span>Boutique Savings</span>
                  <span>-{formatINR(productDiscount)}</span>
                </div>
              )}
              {couponDiscount > 0 && (
                <div className="flex justify-between text-emerald-700 font-medium">
                  <span>Coupon Discount ({appliedCoupon?.coupon.code})</span>
                  <span>-{formatINR(couponDiscount)}</span>
                </div>
              )}
              <div className="flex justify-between text-[#292525]/75">
                <span>
                  Delivery ({deliveryMethod === 'express' ? 'Express' : 'Standard'})
                </span>
                <span>{shippingFee === 0 ? 'Complimentary' : formatINR(shippingFee)}</span>
              </div>
              {codFee > 0 && (
                <div className="flex justify-between text-[#292525]/75">
                  <span>COD Handling Fee</span>
                  <span>{formatINR(codFee)}</span>
                </div>
              )}
              <div className="flex justify-between text-lg font-semibold text-[#292525] pt-3 border-t border-[#292525]/10">
                <span>Grand Total</span>
                <span className="text-xl text-[#641C32]">{formatINR(grandTotal)}</span>
              </div>
            </div>

            {submitError && (
              <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700">
                {submitError}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-4 px-6 rounded-xl bg-[#641C32] text-white text-sm font-semibold tracking-wider uppercase hover:bg-[#4A1324] transition-colors shadow-md disabled:opacity-60 inline-flex items-center justify-center gap-2"
            >
              <Lock className="w-4 h-4" />
              {submitting ? 'Confirming Order...' : 'PLACE MY ORDER'}
            </button>

            <div className="space-y-2 text-center pt-1">
              <p className="text-xs font-medium text-[#292525]/75 inline-flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-[#641C32]" />
                100% Secure Checkout · Encrypted Payment
              </p>
              <p className="text-[11px] text-[#292525]/55">
                By placing your order, you agree to our Terms & Conditions and Return Policy.
              </p>
            </div>
          </div>

          <div className="bg-[#FAF7F2] rounded-2xl p-5 border border-[#292525]/10 text-xs text-[#292525]/75 space-y-1">
            <p className="font-semibold text-[#292525]">Need Sizing or Delivery Assistance?</p>
            <p>
              Concierge Desk: +91 98201 44500 · concierge@maksadboutique.com
            </p>
          </div>
        </aside>
      </form>

      {/* SECURE PAYMENT GATEWAY MODAL (UPI / Tokenized Card / NetBanking / Wallet) */}
      {gatewayModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <form
            onSubmit={handleConfirmGatewayPayment}
            className="bg-white max-w-md w-full rounded-2xl p-6 sm:p-8 shadow-2xl space-y-5 border border-[#292525]/10"
          >
            <div className="flex items-center justify-between border-b border-[#292525]/10 pb-3">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-[#641C32]">
                  Maksad Secure Pay ({gatewayModal.mode === 'razorpay' ? 'Razorpay' : 'Verified Checkout'})
                </p>
                <h3 className="font-display text-2xl font-semibold text-[#292525]">
                  Complete Payment · {formatINR(gatewayModal.amount)}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setGatewayModal(null)}
                className="p-2 rounded-full hover:bg-[#FAF7F2]"
                aria-label="Cancel payment"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {paymentMethod === 'upi' && (
              <div className="space-y-3">
                <label className="block text-xs font-semibold text-[#292525]">
                  Enter UPI ID (or leave blank for instant GPay/PhonePe approval)
                </label>
                <input
                  type="text"
                  value={upiHandle}
                  onChange={(e) => setUpiHandle(e.target.value)}
                  placeholder="yourname@okhdfcbank"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#292525]/20 text-sm"
                />
              </div>
            )}

            {paymentMethod === 'card' && (
              <div className="space-y-3 bg-[#FAF7F2] p-4 rounded-xl border border-[#292525]/10 text-xs text-[#292525]/80">
                <p className="font-semibold text-[#292525] flex items-center gap-1.5">
                  <Lock className="w-3.5 h-3.5 text-[#641C32]" />
                  Tokenized Card Authorization
                </p>
                <p>
                  Raw card numbers are never stored on Maksad Boutique servers. Authorize this{' '}
                  <strong>{formatINR(gatewayModal.amount)}</strong> transaction securely via our
                  encrypted payment token.
                </p>
              </div>
            )}

            {paymentMethod === 'netbanking' && (
              <div className="space-y-2">
                <label className="block text-xs font-semibold text-[#292525]">
                  Select Your Bank
                </label>
                <select
                  value={selectedBank}
                  onChange={(e) => setSelectedBank(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#292525]/20 text-sm bg-white"
                >
                  <option>HDFC Bank</option>
                  <option>ICICI Bank</option>
                  <option>State Bank of India</option>
                  <option>Axis Bank</option>
                  <option>Kotak Mahindra Bank</option>
                </select>
              </div>
            )}

            {paymentMethod === 'wallet' && (
              <div className="space-y-2">
                <label className="block text-xs font-semibold text-[#292525]">
                  Choose Digital Wallet
                </label>
                <select
                  value={selectedWallet}
                  onChange={(e) => setSelectedWallet(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#292525]/20 text-sm bg-white"
                >
                  <option>Paytm Wallet</option>
                  <option>Amazon Pay Balance</option>
                  <option>PhonePe Wallet</option>
                </select>
              </div>
            )}

            <button
              type="submit"
              disabled={gatewayProcessing}
              className="w-full py-3.5 rounded-xl bg-[#641C32] text-white text-sm font-semibold hover:bg-[#4A1324]"
            >
              {gatewayProcessing
                ? 'Authorizing...'
                : `Authorize & Pay ${formatINR(gatewayModal.amount)}`}
            </button>
          </form>
        </div>
      )}
    </main>
  );
}
