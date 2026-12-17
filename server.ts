import 'dotenv/config';
import express, { type Request, type Response, type NextFunction } from 'express';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import {
  extractBearerToken,
  hashPassword,
  safeComparePasscode,
  signToken,
  verifyPassword,
  verifyToken,
} from './server/auth.ts';
import { readDb, writeDb } from './server/db.ts';
import { buildProductQrTags } from './src/utils/qr.ts';
import type {
  CartItem,
  ClothingSize,
  Coupon,
  Order,
  OrderItem,
  PaymentMethod,
  Product,
  ProductCategory,
  QrMode,
  SavedAddress,
} from './src/types.ts';

const PORT = Number(process.env.PORT || 3000);
const IS_PROD = process.env.NODE_ENV === 'production';

const app = express();
app.set('trust proxy', 1);
app.use(express.json({ limit: '1mb' }));

// Security headers
app.use((_req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
  next();
});

// Helper: clean strings & limit length
function cleanStr(val: unknown, maxLen = 300): string {
  if (typeof val !== 'string') return '';
  return val.trim().slice(0, maxLen);
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email);
}

function isValidPhone(phone: string): boolean {
  const digits = phone.replace(/\D/g, '');
  return digits.length >= 10 && digits.length <= 15;
}

function isValidPin(pin: string): boolean {
  return /^[a-zA-Z0-9\-\s]{4,10}$/.test(pin.trim());
}

interface AuthenticatedRequest extends Request {
  auth?: {
    sub: string;
    role: 'customer' | 'admin';
    email?: string;
  };
}

function requireCustomer(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  const token = extractBearerToken(req.headers.authorization);
  const payload = token ? verifyToken(token) : null;
  if (!payload || payload.role !== 'customer') {
    res.status(401).json({ error: 'Please sign in to continue.' });
    return;
  }
  req.auth = payload;
  next();
}

function optionalCustomer(req: AuthenticatedRequest, _res: Response, next: NextFunction) {
  const token = extractBearerToken(req.headers.authorization);
  const payload = token ? verifyToken(token) : null;
  if (payload && payload.role === 'customer') {
    req.auth = payload;
  }
  next();
}

function requireAdmin(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  const token = extractBearerToken(req.headers.authorization);
  const payload = token ? verifyToken(token) : null;
  if (!payload || payload.role !== 'admin') {
    res.status(403).json({ error: 'Admin authorization required.' });
    return;
  }
  req.auth = payload;
  next();
}

function calculateCouponDiscount(coupon: Coupon | undefined, subtotal: number): number {
  if (!coupon || !coupon.active) return 0;
  if (subtotal < coupon.minOrderAmount) return 0;
  if (coupon.type === 'percent') {
    return Math.round((subtotal * coupon.value) / 100);
  }
  return Math.min(subtotal, Math.round(coupon.value));
}

function computeOrderTotals(
  items: { product: Product; quantity: number }[],
  deliveryMethod: 'standard' | 'express',
  paymentMethod: PaymentMethod,
  coupon: Coupon | undefined
) {
  const db = readDb();
  const settings = db.deliverySettings;

  let subtotal = 0;
  let originalTotal = 0;

  for (const entry of items) {
    subtotal += entry.product.price * entry.quantity;
    originalTotal += entry.product.originalPrice * entry.quantity;
  }

  const productDiscount = Math.max(0, originalTotal - subtotal);
  const couponDiscount = calculateCouponDiscount(coupon, subtotal);
  const afterCoupon = Math.max(0, subtotal - couponDiscount);

  let shippingFee = 0;
  if (deliveryMethod === 'express') {
    shippingFee = settings.expressFee;
  } else {
    shippingFee = afterCoupon >= settings.freeShippingThreshold ? 0 : settings.standardFee;
  }

  const codFee = paymentMethod === 'cod' ? settings.codFee : 0;
  const grandTotal = Math.max(0, afterCoupon + shippingFee + codFee);

  return {
    subtotal,
    productDiscount,
    couponDiscount,
    shippingFee,
    codFee,
    grandTotal,
    estimatedDelivery:
      deliveryMethod === 'express' ? settings.expressEstimateDays : settings.standardEstimateDays,
  };
}

// ==========================================
// PUBLIC CATALOG & STOREFRONT ROUTES
// ==========================================

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok' });
});

app.get('/api/products', (req, res) => {
  const db = readDb();
  let list = [...db.products];

  const category = cleanStr(req.query.category, 80);
  const size = cleanStr(req.query.size, 10);
  const color = cleanStr(req.query.color, 50);
  const fabric = cleanStr(req.query.fabric, 80);
  const search = cleanStr(req.query.search, 120).toLowerCase();
  const tag = cleanStr(req.query.tag, 60);
  const sort = cleanStr(req.query.sort, 30);
  const minPrice = Number(req.query.minPrice || 0);
  const maxPrice = Number(req.query.maxPrice || 0);

  if (category && category !== 'All') {
    list = list.filter(
      (p) => p.category === category || p.tags.includes(category)
    );
  }
  if (tag) {
    list = list.filter((p) => p.tags.includes(tag) || p.category === tag);
  }
  if (size) {
    list = list.filter((p) => p.sizes.includes(size as ClothingSize));
  }
  if (color) {
    list = list.filter((p) =>
      p.colors.some((c) => c.name.toLowerCase().includes(color.toLowerCase()))
    );
  }
  if (fabric) {
    list = list.filter((p) => (p.fabric || '').toLowerCase().includes(fabric.toLowerCase()));
  }
  if (search) {
    list = list.filter(
      (p) =>
        p.name.toLowerCase().includes(search) ||
        (p.subtitle || '').toLowerCase().includes(search) ||
        p.category.toLowerCase().includes(search) ||
        (p.fabric || '').toLowerCase().includes(search)
    );
  }
  if (minPrice > 0) {
    list = list.filter((p) => p.price >= minPrice);
  }
  if (maxPrice > 0) {
    list = list.filter((p) => p.price <= maxPrice);
  }

  if (sort === 'newest') {
    list.sort((a, b) => (b.isNewArrival ? 1 : 0) - (a.isNewArrival ? 1 : 0));
  } else if (sort === 'price_asc') {
    list.sort((a, b) => a.price - b.price);
  } else if (sort === 'price_desc') {
    list.sort((a, b) => b.price - a.price);
  } else {
    // popularity default
    list.sort((a, b) => b.reviewCount - a.reviewCount);
  }

  res.json({ products: list });
});

app.get('/api/products/:slugOrId', (req, res) => {
  const db = readDb();
  const key = cleanStr(req.params.slugOrId, 120);
  const product = db.products.find((p) => p.id === key || p.slug === key);
  if (!product) {
    res.status(404).json({ error: 'Product not found.' });
    return;
  }
  const related = db.products
    .filter((p) => p.id !== product.id && (p.category === product.category || p.isFeatured))
    .slice(0, 4);
  res.json({ product, related });
});

app.post('/api/products/:id/reviews', (req, res) => {
  const db = readDb();
  const id = cleanStr(req.params.id, 80);
  const idx = db.products.findIndex((p) => p.id === id);
  if (idx === -1) {
    res.status(404).json({ error: 'Product not found.' });
    return;
  }

  const authorName = cleanStr(req.body.authorName, 80);
  const city = cleanStr(req.body.city, 60) || 'India';
  const title = cleanStr(req.body.title, 120);
  const comment = cleanStr(req.body.comment, 600);
  const rating = Math.min(5, Math.max(1, Number(req.body.rating || 5)));

  if (!authorName || !title || !comment) {
    res.status(400).json({ error: 'Name, headline, and review comment are required.' });
    return;
  }

  const product = db.products[idx];
  const newReview = {
    id: `rev-${crypto.randomUUID().slice(0, 8)}`,
    authorName,
    city,
    rating,
    title,
    comment,
    verifiedPurchase: true,
    createdAt: new Date().toISOString(),
  };

  product.reviews.unshift(newReview);
  product.reviewCount = product.reviews.length + 10;
  const avg =
    product.reviews.reduce((acc, r) => acc + r.rating, 0) / Math.max(1, product.reviews.length);
  product.rating = Number(avg.toFixed(1));
  writeDb(db);

  res.status(201).json({ product });
});

app.get('/api/coupons/validate', (req, res) => {
  const db = readDb();
  const code = cleanStr(req.query.code, 30).toUpperCase();
  const subtotal = Number(req.query.subtotal || 0);

  if (!code) {
    res.status(400).json({ error: 'Enter a coupon code.' });
    return;
  }

  const coupon = db.coupons.find((c) => c.code.toUpperCase() === code && c.active);
  if (!coupon) {
    res.status(404).json({ error: 'Invalid or expired coupon code.' });
    return;
  }

  if (subtotal < coupon.minOrderAmount) {
    res.status(400).json({
      error: `Minimum order of ₹${coupon.minOrderAmount.toLocaleString('en-IN')} required for ${coupon.code}.`,
    });
    return;
  }

  const discount = calculateCouponDiscount(coupon, subtotal);
  res.json({ coupon, discount });
});

app.get('/api/settings/delivery', (_req, res) => {
  const db = readDb();
  res.json({ settings: db.deliverySettings });
});

app.post('/api/contact', (req, res) => {
  const name = cleanStr(req.body.name, 80);
  const email = cleanStr(req.body.email, 120);
  const phone = cleanStr(req.body.phone, 20);
  const subject = cleanStr(req.body.subject, 140);
  const message = cleanStr(req.body.message, 1200);

  if (!name || !isValidEmail(email) || !subject || !message) {
    res.status(400).json({ error: 'Please complete all required fields with a valid email.' });
    return;
  }

  const db = readDb();
  db.contactMessages.unshift({
    id: `msg-${crypto.randomUUID().slice(0, 8)}`,
    name,
    email,
    phone: phone || undefined,
    subject,
    message,
    createdAt: new Date().toISOString(),
  });
  writeDb(db);
  res.status(201).json({ ok: true });
});

app.post('/api/newsletter', (req, res) => {
  const email = cleanStr(req.body.email, 120).toLowerCase();
  if (!isValidEmail(email)) {
    res.status(400).json({ error: 'Please enter a valid email address.' });
    return;
  }
  const db = readDb();
  if (!db.newsletterEmails.includes(email)) {
    db.newsletterEmails.push(email);
    writeDb(db);
  }
  res.json({ ok: true });
});

// ==========================================
// CUSTOMER AUTH & ACCOUNT ROUTES
// ==========================================

app.post('/api/auth/register', (req, res) => {
  const name = cleanStr(req.body.name, 80);
  const email = cleanStr(req.body.email, 120).toLowerCase();
  const phone = cleanStr(req.body.phone, 20);
  const password = typeof req.body.password === 'string' ? req.body.password : '';

  if (!name || !isValidEmail(email) || !isValidPhone(phone) || password.length < 6) {
    res.status(400).json({
      error: 'Valid name, email, 10-digit phone number, and password (min 6 characters) are required.',
    });
    return;
  }

  const db = readDb();
  if (db.customers.some((c) => c.email === email)) {
    res.status(409).json({ error: 'An account with this email already exists.' });
    return;
  }

  const customer = {
    id: `cust-${crypto.randomUUID().slice(0, 10)}`,
    name,
    email,
    phone,
    passwordHash: hashPassword(password),
    addresses: [],
    wishlistIds: [],
    cart: [],
    createdAt: new Date().toISOString(),
  };

  db.customers.push(customer);
  writeDb(db);

  const token = signToken({ sub: customer.id, role: 'customer', email: customer.email });
  const { passwordHash: _ph, ...safeCustomer } = customer;
  res.status(201).json({ token, customer: safeCustomer });
});

app.post('/api/auth/login', (req, res) => {
  const email = cleanStr(req.body.email, 120).toLowerCase();
  const password = typeof req.body.password === 'string' ? req.body.password : '';

  if (!isValidEmail(email) || !password) {
    res.status(400).json({ error: 'Email and password are required.' });
    return;
  }

  const db = readDb();
  const customer = db.customers.find((c) => c.email === email);
  if (!customer || !verifyPassword(password, customer.passwordHash)) {
    res.status(401).json({ error: 'Invalid email or password.' });
    return;
  }

  const token = signToken({ sub: customer.id, role: 'customer', email: customer.email });
  const { passwordHash: _ph, ...safeCustomer } = customer;
  res.json({ token, customer: safeCustomer });
});

app.get('/api/auth/me', requireCustomer, (req: AuthenticatedRequest, res) => {
  const db = readDb();
  const customer = db.customers.find((c) => c.id === req.auth?.sub);
  if (!customer) {
    res.status(404).json({ error: 'Account not found.' });
    return;
  }
  const { passwordHash: _ph, ...safeCustomer } = customer;
  res.json({ customer: safeCustomer });
});

app.put('/api/account/profile', requireCustomer, (req: AuthenticatedRequest, res) => {
  const db = readDb();
  const customer = db.customers.find((c) => c.id === req.auth?.sub);
  if (!customer) {
    res.status(404).json({ error: 'Account not found.' });
    return;
  }

  const name = cleanStr(req.body.name, 80);
  const phone = cleanStr(req.body.phone, 20);
  if (name) customer.name = name;
  if (phone && isValidPhone(phone)) customer.phone = phone;
  writeDb(db);

  const { passwordHash: _ph, ...safeCustomer } = customer;
  res.json({ customer: safeCustomer });
});

app.post('/api/account/addresses', requireCustomer, (req: AuthenticatedRequest, res) => {
  const db = readDb();
  const customer = db.customers.find((c) => c.id === req.auth?.sub);
  if (!customer) {
    res.status(404).json({ error: 'Account not found.' });
    return;
  }

  const addr: SavedAddress = {
    id: `addr-${crypto.randomUUID().slice(0, 8)}`,
    label: cleanStr(req.body.label, 40) || 'Home',
    fullName: cleanStr(req.body.fullName, 80),
    phone: cleanStr(req.body.phone, 20),
    whatsapp: cleanStr(req.body.whatsapp, 20) || undefined,
    email: cleanStr(req.body.email, 120) || customer.email,
    country: cleanStr(req.body.country, 60) || 'India',
    state: cleanStr(req.body.state, 60),
    city: cleanStr(req.body.city, 60),
    pinCode: cleanStr(req.body.pinCode, 12),
    houseStreet: cleanStr(req.body.houseStreet, 160),
    fullAddress: cleanStr(req.body.fullAddress, 260),
    landmark: cleanStr(req.body.landmark, 120) || undefined,
    isDefault: Boolean(req.body.isDefault) || customer.addresses.length === 0,
  };

  if (!addr.fullName || !isValidPhone(addr.phone) || !addr.city || !isValidPin(addr.pinCode) || !addr.fullAddress) {
    res.status(400).json({ error: 'Please complete all required address fields.' });
    return;
  }

  if (addr.isDefault) {
    customer.addresses.forEach((a) => {
      a.isDefault = false;
    });
  }
  customer.addresses.push(addr);
  writeDb(db);

  res.status(201).json({ addresses: customer.addresses });
});

app.delete('/api/account/addresses/:id', requireCustomer, (req: AuthenticatedRequest, res) => {
  const db = readDb();
  const customer = db.customers.find((c) => c.id === req.auth?.sub);
  if (!customer) {
    res.status(404).json({ error: 'Account not found.' });
    return;
  }
  customer.addresses = customer.addresses.filter((a) => a.id !== req.params.id);
  writeDb(db);
  res.json({ addresses: customer.addresses });
});

app.get('/api/account/orders', requireCustomer, (req: AuthenticatedRequest, res) => {
  const db = readDb();
  const orders = db.orders
    .filter(
      (o) => o.customerId === req.auth?.sub || o.contact.email.toLowerCase() === req.auth?.email
    )
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  res.json({ orders });
});

app.get('/api/cart', requireCustomer, (req: AuthenticatedRequest, res) => {
  const db = readDb();
  const customer = db.customers.find((c) => c.id === req.auth?.sub);
  res.json({ cart: customer?.cart || [] });
});

app.put('/api/cart', requireCustomer, (req: AuthenticatedRequest, res) => {
  const db = readDb();
  const customer = db.customers.find((c) => c.id === req.auth?.sub);
  if (!customer) {
    res.status(404).json({ error: 'Account not found.' });
    return;
  }
  const incomingCart = Array.isArray(req.body.cart) ? (req.body.cart as CartItem[]) : [];
  customer.cart = incomingCart.slice(0, 30);
  writeDb(db);
  res.json({ cart: customer.cart });
});

app.post('/api/wishlist/toggle', requireCustomer, (req: AuthenticatedRequest, res) => {
  const db = readDb();
  const customer = db.customers.find((c) => c.id === req.auth?.sub);
  if (!customer) {
    res.status(404).json({ error: 'Account not found.' });
    return;
  }
  const productId = cleanStr(req.body.productId, 80);
  if (!productId) {
    res.status(400).json({ error: 'Product ID required.' });
    return;
  }
  if (customer.wishlistIds.includes(productId)) {
    customer.wishlistIds = customer.wishlistIds.filter((id) => id !== productId);
  } else {
    customer.wishlistIds.push(productId);
  }
  writeDb(db);
  res.json({ wishlistIds: customer.wishlistIds });
});

// ==========================================
// PAYMENT GATEWAY & CHECKOUT ROUTES
// ==========================================

app.post('/api/payments/create-intent', async (req, res) => {
  const db = readDb();
  const rawItems = Array.isArray(req.body.items) ? req.body.items : [];
  const deliveryMethod = req.body.deliveryMethod === 'express' ? 'express' : 'standard';
  const paymentMethod = cleanStr(req.body.paymentMethod, 30) as PaymentMethod;
  const couponCode = cleanStr(req.body.couponCode, 30).toUpperCase();

  if (rawItems.length === 0) {
    res.status(400).json({ error: 'Your shopping bag is empty.' });
    return;
  }

  const resolvedItems: { product: Product; quantity: number }[] = [];
  for (const item of rawItems) {
    const prod = db.products.find((p) => p.id === item.productId);
    const qty = Math.max(1, Math.min(10, Number(item.quantity || 1)));
    if (!prod) {
      res.status(400).json({ error: 'One or more items are no longer available.' });
      return;
    }
    if (prod.stock < qty) {
      res.status(400).json({ error: `Insufficient stock for ${prod.name}.` });
      return;
    }
    resolvedItems.push({ product: prod, quantity: qty });
  }

  const coupon = couponCode
    ? db.coupons.find((c) => c.code.toUpperCase() === couponCode && c.active)
    : undefined;
  const totals = computeOrderTotals(resolvedItems, deliveryMethod, paymentMethod, coupon);

  const razorpayKeyId = process.env.RAZORPAY_KEY_ID?.trim();
  const razorpayKeySecret = process.env.RAZORPAY_KEY_SECRET?.trim();

  if (razorpayKeyId && razorpayKeySecret && paymentMethod !== 'cod') {
    try {
      const auth = Buffer.from(`${razorpayKeyId}:${razorpayKeySecret}`).toString('base64');
      const rzpRes = await fetch('https://api.razorpay.com/v1/orders', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Basic ${auth}`,
        },
        body: JSON.stringify({
          amount: totals.grandTotal * 100,
          currency: 'INR',
          receipt: `mks_${Date.now()}`,
        }),
      });
      if (rzpRes.ok) {
        const rzpOrder = (await rzpRes.json()) as { id: string; amount: number; currency: string };
        res.json({
          mode: 'razorpay',
          keyId: razorpayKeyId,
          gatewayOrderId: rzpOrder.id,
          amount: totals.grandTotal,
          currency: 'INR',
        });
        return;
      }
    } catch {
      // Fall back cleanly to preview gateway if live Razorpay network call fails
    }
  }

  res.json({
    mode: 'sandbox',
    gatewayOrderId: `mks_pay_${crypto.randomUUID().slice(0, 12)}`,
    amount: totals.grandTotal,
    currency: 'INR',
  });
});

app.post('/api/orders', optionalCustomer, (req: AuthenticatedRequest, res) => {
  const db = readDb();
  const idempotencyKey = cleanStr(req.body.idempotencyKey, 120);

  if (idempotencyKey && db.usedIdempotencyKeys.includes(idempotencyKey)) {
    const existing = db.orders.find((o) => o.paymentReference === idempotencyKey);
    if (existing) {
      res.status(200).json({ order: existing });
      return;
    }
    res.status(409).json({ error: 'Order already submitted. Please check your order confirmation.' });
    return;
  }

  const contactEmail = cleanStr(req.body.contact?.email, 120).toLowerCase();
  const contactPhone = cleanStr(req.body.contact?.phone, 20);
  const whatsapp = cleanStr(req.body.contact?.whatsapp, 20);

  const addr = req.body.shippingAddress || {};
  const fullName = cleanStr(addr.fullName, 80);
  const shipPhone = cleanStr(addr.phone, 20) || contactPhone;
  const shipEmail = cleanStr(addr.email, 120).toLowerCase() || contactEmail;
  const country = cleanStr(addr.country, 60) || 'India';
  const state = cleanStr(addr.state, 60);
  const city = cleanStr(addr.city, 60);
  const pinCode = cleanStr(addr.pinCode, 12);
  const houseStreet = cleanStr(addr.houseStreet, 160);
  const fullAddress = cleanStr(addr.fullAddress, 260);
  const landmark = cleanStr(addr.landmark, 120);

  if (!isValidEmail(contactEmail)) {
    res.status(400).json({ error: 'Please provide a valid contact email address.' });
    return;
  }
  if (!isValidPhone(contactPhone)) {
    res.status(400).json({ error: 'Please provide a valid 10-digit mobile number.' });
    return;
  }
  if (!fullName || !state || !city || !isValidPin(pinCode) || !houseStreet || !fullAddress) {
    res.status(400).json({ error: 'Please complete all required shipping address fields.' });
    return;
  }

  const deliveryMethod = req.body.deliveryMethod === 'express' ? 'express' : 'standard';
  const allowedMethods: PaymentMethod[] = ['cod', 'upi', 'card', 'netbanking', 'wallet'];
  const paymentMethod = cleanStr(req.body.paymentMethod, 30) as PaymentMethod;
  if (!allowedMethods.includes(paymentMethod)) {
    res.status(400).json({ error: 'Please select a valid payment method.' });
    return;
  }
  if (paymentMethod === 'cod' && !db.deliverySettings.codEnabled) {
    res.status(400).json({ error: 'Cash on Delivery is currently disabled.' });
    return;
  }

  const rawItems = Array.isArray(req.body.items) ? req.body.items : [];
  if (rawItems.length === 0) {
    res.status(400).json({ error: 'Your shopping bag is empty.' });
    return;
  }

  const resolvedPairs: { product: Product; quantity: number; size: ClothingSize; color: string }[] = [];
  for (const raw of rawItems) {
    const product = db.products.find((p) => p.id === raw.productId);
    const qty = Math.max(1, Math.min(10, Number(raw.quantity || 1)));
    const size = cleanStr(raw.size, 6) as ClothingSize;
    const color = cleanStr(raw.color, 60);
    if (!product) {
      res.status(400).json({ error: 'One or more products are unavailable.' });
      return;
    }
    if (product.stock < qty) {
      res.status(400).json({
        error: `Only ${product.stock} left in stock for ${product.name}.`,
      });
      return;
    }
    resolvedPairs.push({
      product,
      quantity: qty,
      size: product.sizes.includes(size) ? size : product.sizes[0],
      color: color || product.colors[0]?.name || 'Signature',
    });
  }

  const couponCode = cleanStr(req.body.couponCode, 30).toUpperCase();
  const coupon = couponCode
    ? db.coupons.find((c) => c.code.toUpperCase() === couponCode && c.active)
    : undefined;

  const totals = computeOrderTotals(
    resolvedPairs.map((r) => ({ product: r.product, quantity: r.quantity })),
    deliveryMethod,
    paymentMethod,
    coupon
  );

  // Verify Razorpay HMAC signature if live Razorpay was used
  const rzpPaymentId = cleanStr(req.body.razorpayPaymentId, 100);
  const rzpOrderId = cleanStr(req.body.razorpayOrderId, 100);
  const rzpSignature = cleanStr(req.body.razorpaySignature, 200);
  const razorpayKeySecret = process.env.RAZORPAY_KEY_SECRET?.trim();

  if (rzpPaymentId && rzpOrderId && rzpSignature && razorpayKeySecret) {
    const expected = crypto
      .createHmac('sha256', razorpayKeySecret)
      .update(`${rzpOrderId}|${rzpPaymentId}`)
      .digest('hex');
    if (expected !== rzpSignature) {
      res.status(400).json({ error: 'Payment signature verification failed.' });
      return;
    }
  }

  // Decrement inventory atomically
  for (const pair of resolvedPairs) {
    pair.product.stock = Math.max(0, pair.product.stock - pair.quantity);
  }

  const orderItems: OrderItem[] = resolvedPairs.map((pair) => ({
    productId: pair.product.id,
    name: pair.product.name,
    image: pair.product.images[0],
    size: pair.size,
    color: pair.color,
    quantity: pair.quantity,
    unitPrice: pair.product.price,
    originalPrice: pair.product.originalPrice,
  }));

  const nextSeq = 1045 + db.orders.length;
  const nowIso = new Date().toISOString();
  const paymentRef =
    rzpPaymentId ||
    cleanStr(req.body.paymentReference, 100) ||
    idempotencyKey ||
    (paymentMethod === 'cod' ? undefined : `MKS-PAY-${crypto.randomUUID().slice(0, 8).toUpperCase()}`);

  const newOrder: Order = {
    id: `ord-${crypto.randomUUID().slice(0, 10)}`,
    orderNumber: `MKS-${nextSeq}`,
    customerId: req.auth?.sub || null,
    contact: {
      email: contactEmail,
      phone: contactPhone,
      whatsapp: whatsapp || undefined,
    },
    shippingAddress: {
      fullName,
      phone: shipPhone,
      email: shipEmail,
      country,
      state,
      city,
      pinCode,
      houseStreet,
      fullAddress,
      landmark: landmark || undefined,
    },
    deliveryMethod,
    estimatedDelivery: totals.estimatedDelivery,
    paymentMethod,
    paymentStatus: paymentMethod === 'cod' ? 'COD - Pay on Delivery' : 'Paid',
    paymentReference: paymentRef,
    orderStatus: 'Confirmed',
    items: orderItems,
    subtotal: totals.subtotal,
    productDiscount: totals.productDiscount,
    couponCode: coupon && totals.couponDiscount > 0 ? coupon.code : null,
    couponDiscount: totals.couponDiscount,
    shippingFee: totals.shippingFee,
    codFee: totals.codFee,
    grandTotal: totals.grandTotal,
    createdAt: nowIso,
    updatedAt: nowIso,
  };

  db.orders.unshift(newOrder);
  if (idempotencyKey) {
    db.usedIdempotencyKeys.push(idempotencyKey);
    if (db.usedIdempotencyKeys.length > 500) {
      db.usedIdempotencyKeys = db.usedIdempotencyKeys.slice(-500);
    }
  }

  // Clear customer's persisted cart if signed in
  if (req.auth?.sub) {
    const customer = db.customers.find((c) => c.id === req.auth?.sub);
    if (customer) {
      customer.cart = [];
    }
  }

  writeDb(db);
  res.status(201).json({ order: newOrder });
});

app.get('/api/orders/lookup', (req, res) => {
  const orderNumber = cleanStr(req.query.orderNumber, 40).toUpperCase();
  const email = cleanStr(req.query.email, 120).toLowerCase();
  if (!orderNumber || !email) {
    res.status(400).json({ error: 'Order number and email are required.' });
    return;
  }
  const db = readDb();
  const order = db.orders.find(
    (o) => o.orderNumber.toUpperCase() === orderNumber && o.contact.email.toLowerCase() === email
  );
  if (!order) {
    res.status(404).json({ error: 'No matching order found.' });
    return;
  }
  res.json({ order });
});

// ==========================================
// ADMIN AUTHENTICATION & MANAGEMENT ROUTES
// ==========================================

app.get('/api/admin/status', (_req, res) => {
  const db = readDb();
  const envPass = process.env.ADMIN_PASSCODE?.trim();
  res.json({
    configured: Boolean(envPass || db.adminCredentialHash),
    usesEnvOverride: Boolean(envPass),
  });
});

app.post('/api/admin/claim', (req, res) => {
  const db = readDb();
  const envPass = process.env.ADMIN_PASSCODE?.trim();
  if (envPass || db.adminCredentialHash) {
    res.status(403).json({ error: 'Admin passcode is already configured.' });
    return;
  }
  const passcode = typeof req.body.passcode === 'string' ? req.body.passcode.trim() : '';
  if (passcode.length < 6) {
    res.status(400).json({ error: 'Admin passcode must be at least 6 characters.' });
    return;
  }

  db.adminCredentialHash = hashPassword(passcode);
  writeDb(db);
  const token = signToken({ sub: 'admin-atelier', role: 'admin' }, 60 * 60 * 12);
  res.status(201).json({ token });
});

app.post('/api/admin/login', (req, res) => {
  const db = readDb();
  const envPass = process.env.ADMIN_PASSCODE?.trim();
  const passcode = typeof req.body.passcode === 'string' ? req.body.passcode.trim() : '';

  if (!passcode) {
    res.status(400).json({ error: 'Passcode is required.' });
    return;
  }

  if (envPass) {
    if (!safeComparePasscode(passcode, envPass)) {
      res.status(401).json({ error: 'Invalid admin passcode.' });
      return;
    }
    const token = signToken({ sub: 'admin-atelier', role: 'admin' }, 60 * 60 * 12);
    res.json({ token });
    return;
  }

  if (!db.adminCredentialHash || !verifyPassword(passcode, db.adminCredentialHash)) {
    res.status(401).json({ error: 'Invalid admin passcode.' });
    return;
  }

  const token = signToken({ sub: 'admin-atelier', role: 'admin' }, 60 * 60 * 12);
  res.json({ token });
});

app.get('/api/admin/overview', requireAdmin, (_req, res) => {
  const db = readDb();
  const validOrders = db.orders.filter((o) => o.orderStatus !== 'Cancelled');
  const netRevenue = validOrders.reduce((sum, o) => sum + o.grandTotal, 0);
  const totalOrders = db.orders.length;
  const averageOrder = validOrders.length ? Math.round(netRevenue / validOrders.length) : 0;
  const totalStockUnits = db.products.reduce((sum, p) => sum + p.stock, 0);

  const monthNames = ['Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  const monthlySeries = monthNames.map((label, idx) => {
    const targetMonth = idx + 6; // Jul=6 .. Dec=11
    const monthTotal = validOrders
      .filter((o) => new Date(o.createdAt).getUTCMonth() === targetMonth)
      .reduce((sum, o) => sum + o.grandTotal, 0);
    return { label, online: monthTotal, boutique: 0 };
  });

  res.json({
    metrics: {
      netRevenue,
      totalOrders,
      averageOrder,
      registeredCustomers: db.customers.length,
      totalProducts: db.products.length,
      totalStockUnits,
    },
    monthlySeries,
    recentOrders: db.orders.slice(0, 8),
  });
});

app.get('/api/admin/products', requireAdmin, (_req, res) => {
  const db = readDb();
  res.json({ products: db.products });
});

app.post('/api/admin/products', requireAdmin, (req, res) => {
  const db = readDb();
  const name = cleanStr(req.body.name, 120);
  const category = cleanStr(req.body.category, 60) as ProductCategory;
  const price = Number(req.body.price || 0);
  const originalPrice = Number(req.body.originalPrice || price);

  if (!name || !category || price <= 0) {
    res.status(400).json({ error: 'Product name, category, and positive price are required.' });
    return;
  }

  const discountPercent =
    originalPrice > price ? Math.round(((originalPrice - price) / originalPrice) * 100) : 0;

  const slugBase = name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

  const sku = cleanStr(req.body.sku, 30) || `MKS-${100 + db.products.length}`;
  const slug = `${slugBase}-${Date.now().toString().slice(-4)}`;
  const sizes: ClothingSize[] =
    Array.isArray(req.body.sizes) && req.body.sizes.length > 0
      ? req.body.sizes
      : ['XS', 'S', 'M', 'L', 'XL'];
  const stock = Math.max(0, Number(req.body.stock ?? 10));
  const qrEnabled = req.body.qrEnabled !== undefined ? Boolean(req.body.qrEnabled) : true;
  const qrMode: QrMode = req.body.qrMode === 'per_piece' ? 'per_piece' : 'per_size';

  const newProduct: Product = {
    id: `prod-${crypto.randomUUID().slice(0, 8)}`,
    sku,
    slug,
    name,
    subtitle: cleanStr(req.body.subtitle, 160),
    category,
    tags: Array.isArray(req.body.tags) ? req.body.tags.slice(0, 6) : [],
    fabric: cleanStr(req.body.fabric, 100),
    workmanship: cleanStr(req.body.workmanship, 160) || 'Artisanal hand embroidery',
    piecesIncluded: cleanStr(req.body.piecesIncluded, 200) || '3-Piece Suit (Shirt, Trouser, Dupatta)',
    description: cleanStr(req.body.description, 1000) || 'Crafted in our Lahore atelier.',
    price,
    originalPrice: Math.max(price, originalPrice),
    discountPercent,
    images:
      Array.isArray(req.body.images) && req.body.images.length > 0
        ? req.body.images.slice(0, 5)
        : ['/src/assets/images/suit_ivory_chikankari_1797037249382.jpg'],
    colors:
      Array.isArray(req.body.colors) && req.body.colors.length > 0
        ? req.body.colors.slice(0, 5)
        : [{ name: 'Deep Burgundy', hex: '#641C32' }],
    sizes,
    stock,
    isNewArrival: Boolean(req.body.isNewArrival ?? true),
    isBestSeller: Boolean(req.body.isBestSeller ?? false),
    isFeatured: Boolean(req.body.isFeatured ?? true),
    qrEnabled,
    qrMode,
    qrTags: buildProductQrTags({ sku, slug, sizes, stock, qrEnabled, qrMode }),
    rating: 5.0,
    reviewCount: 0,
    reviews: [],
    createdAt: new Date().toISOString(),
  };

  db.products.unshift(newProduct);
  writeDb(db);
  res.status(201).json({ product: newProduct });
});

app.put('/api/admin/products/:id', requireAdmin, (req, res) => {
  const db = readDb();
  const idx = db.products.findIndex((p) => p.id === req.params.id);
  if (idx === -1) {
    res.status(404).json({ error: 'Product not found.' });
    return;
  }

  const existing = db.products[idx];
  const price = req.body.price !== undefined ? Number(req.body.price) : existing.price;
  const originalPrice =
    req.body.originalPrice !== undefined ? Number(req.body.originalPrice) : existing.originalPrice;
  const discountPercent =
    originalPrice > price ? Math.round(((originalPrice - price) / originalPrice) * 100) : 0;

  const nextSku = req.body.sku ? cleanStr(req.body.sku, 30) : existing.sku;
  const nextSizes: ClothingSize[] =
    Array.isArray(req.body.sizes) && req.body.sizes.length > 0 ? req.body.sizes : existing.sizes;
  const nextStock = req.body.stock !== undefined ? Math.max(0, Number(req.body.stock)) : existing.stock;
  const nextQrEnabled =
    req.body.qrEnabled !== undefined ? Boolean(req.body.qrEnabled) : existing.qrEnabled ?? true;
  const nextQrMode: QrMode =
    req.body.qrMode === 'per_piece' || req.body.qrMode === 'per_size'
      ? req.body.qrMode
      : existing.qrMode || 'per_size';

  db.products[idx] = {
    ...existing,
    sku: nextSku,
    name: req.body.name ? cleanStr(req.body.name, 120) : existing.name,
    subtitle: req.body.subtitle !== undefined ? cleanStr(req.body.subtitle, 160) : existing.subtitle,
    category: req.body.category ? (cleanStr(req.body.category, 60) as ProductCategory) : existing.category,
    fabric: req.body.fabric !== undefined ? cleanStr(req.body.fabric, 100) : existing.fabric,
    description: req.body.description !== undefined ? cleanStr(req.body.description, 1000) : existing.description,
    price,
    originalPrice: Math.max(price, originalPrice),
    discountPercent,
    stock: nextStock,
    images:
      Array.isArray(req.body.images) && req.body.images.length > 0
        ? req.body.images.slice(0, 5)
        : existing.images,
    sizes: nextSizes,
    colors:
      Array.isArray(req.body.colors) && req.body.colors.length > 0 ? req.body.colors : existing.colors,
    isNewArrival: req.body.isNewArrival !== undefined ? Boolean(req.body.isNewArrival) : existing.isNewArrival,
    isBestSeller: req.body.isBestSeller !== undefined ? Boolean(req.body.isBestSeller) : existing.isBestSeller,
    isFeatured: req.body.isFeatured !== undefined ? Boolean(req.body.isFeatured) : existing.isFeatured,
    qrEnabled: nextQrEnabled,
    qrMode: nextQrMode,
    qrTags: buildProductQrTags({
      sku: nextSku,
      slug: existing.slug,
      sizes: nextSizes,
      stock: nextStock,
      qrEnabled: nextQrEnabled,
      qrMode: nextQrMode,
    }),
  };

  writeDb(db);
  res.json({ product: db.products[idx] });
});

app.delete('/api/admin/products/:id', requireAdmin, (req, res) => {
  const db = readDb();
  db.products = db.products.filter((p) => p.id !== req.params.id);
  writeDb(db);
  res.json({ ok: true });
});

app.delete('/api/admin/products', requireAdmin, (_req, res) => {
  const db = readDb();
  db.products = [];
  writeDb(db);
  res.json({ ok: true });
});

app.post('/api/admin/reset-database', requireAdmin, (_req, res) => {
  const db = readDb();
  db.products = [];
  db.orders = [];
  db.customers = [];
  db.coupons = [];
  db.contactMessages = [];
  db.newsletterEmails = [];
  db.usedIdempotencyKeys = [];
  writeDb(db);
  res.json({ ok: true });
});

app.get('/api/admin/orders', requireAdmin, (_req, res) => {
  const db = readDb();
  res.json({ orders: db.orders });
});

app.patch('/api/admin/orders/:id', requireAdmin, (req, res) => {
  const db = readDb();
  const order = db.orders.find((o) => o.id === req.params.id);
  if (!order) {
    res.status(404).json({ error: 'Order not found.' });
    return;
  }
  if (req.body.orderStatus) {
    order.orderStatus = cleanStr(req.body.orderStatus, 30) as Order['orderStatus'];
  }
  if (req.body.paymentStatus) {
    order.paymentStatus = cleanStr(req.body.paymentStatus, 30) as Order['paymentStatus'];
  }
  order.updatedAt = new Date().toISOString();
  writeDb(db);
  res.json({ order });
});

app.delete('/api/admin/orders/:id', requireAdmin, (req, res) => {
  const db = readDb();
  const before = db.orders.length;
  db.orders = db.orders.filter((o) => o.id !== req.params.id);
  if (db.orders.length === before) {
    res.status(404).json({ error: 'Order not found.' });
    return;
  }
  writeDb(db);
  res.json({ ok: true });
});

app.delete('/api/admin/orders', requireAdmin, (_req, res) => {
  const db = readDb();
  db.orders = [];
  db.usedIdempotencyKeys = [];
  writeDb(db);
  res.json({ ok: true });
});

app.get('/api/admin/customers', requireAdmin, (_req, res) => {
  const db = readDb();
  const customerList = db.customers.map((c) => {
    const custOrders = db.orders.filter(
      (o) => o.customerId === c.id || o.contact.email === c.email
    );
    return {
      id: c.id,
      name: c.name,
      email: c.email,
      phone: c.phone,
      orderCount: custOrders.length,
      totalSpent: custOrders.reduce((s, o) => s + o.grandTotal, 0),
      createdAt: c.createdAt,
    };
  });
  res.json({ customers: customerList });
});

app.get('/api/admin/coupons', requireAdmin, (_req, res) => {
  const db = readDb();
  res.json({ coupons: db.coupons });
});

app.post('/api/admin/coupons', requireAdmin, (req, res) => {
  const db = readDb();
  const code = cleanStr(req.body.code, 30).toUpperCase();
  const type = req.body.type === 'flat' ? 'flat' : 'percent';
  const value = Number(req.body.value || 0);
  const minOrderAmount = Number(req.body.minOrderAmount || 0);
  const description = cleanStr(req.body.description, 160);

  if (!code || value <= 0) {
    res.status(400).json({ error: 'Valid coupon code and discount value are required.' });
    return;
  }

  const coupon: Coupon = {
    id: `coup-${crypto.randomUUID().slice(0, 8)}`,
    code,
    type,
    value,
    minOrderAmount: Math.max(0, minOrderAmount),
    description: description || `${type === 'percent' ? `${value}%` : `₹${value}`} off`,
    active: true,
  };
  db.coupons.unshift(coupon);
  writeDb(db);
  res.status(201).json({ coupon });
});

app.patch('/api/admin/coupons/:id', requireAdmin, (req, res) => {
  const db = readDb();
  const coupon = db.coupons.find((c) => c.id === req.params.id);
  if (!coupon) {
    res.status(404).json({ error: 'Coupon not found.' });
    return;
  }
  if (req.body.active !== undefined) {
    coupon.active = Boolean(req.body.active);
  }
  writeDb(db);
  res.json({ coupon });
});

app.delete('/api/admin/coupons/:id', requireAdmin, (req, res) => {
  const db = readDb();
  db.coupons = db.coupons.filter((c) => c.id !== req.params.id);
  writeDb(db);
  res.json({ ok: true });
});

app.put('/api/admin/settings/delivery', requireAdmin, (req, res) => {
  const db = readDb();
  db.deliverySettings = {
    standardFee: Math.max(0, Number(req.body.standardFee ?? db.deliverySettings.standardFee)),
    freeShippingThreshold: Math.max(
      0,
      Number(req.body.freeShippingThreshold ?? db.deliverySettings.freeShippingThreshold)
    ),
    standardEstimateDays:
      cleanStr(req.body.standardEstimateDays, 60) || db.deliverySettings.standardEstimateDays,
    expressFee: Math.max(0, Number(req.body.expressFee ?? db.deliverySettings.expressFee)),
    expressEstimateDays:
      cleanStr(req.body.expressEstimateDays, 60) || db.deliverySettings.expressEstimateDays,
    codEnabled:
      req.body.codEnabled !== undefined ? Boolean(req.body.codEnabled) : db.deliverySettings.codEnabled,
    codFee: Math.max(0, Number(req.body.codFee ?? db.deliverySettings.codFee)),
  };
  writeDb(db);
  res.json({ settings: db.deliverySettings });
});

app.get('/api/admin/messages', requireAdmin, (_req, res) => {
  const db = readDb();
  res.json({ messages: db.contactMessages });
});

// ==========================================
// VITE / STATIC SERVING
// ==========================================

async function startServer() {
  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.resolve(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build not found');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Maksad Boutique server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
