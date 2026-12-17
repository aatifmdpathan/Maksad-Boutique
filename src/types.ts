export type ProductCategory =
  | 'Pakistani 3-Piece Suits'
  | 'Pakistani 2-Piece Suits'
  | 'Embroidered Suits'
  | 'Lawn Collection'
  | 'Chiffon Collection'
  | 'Festive Wear'
  | 'Casual Wear'
  | 'Party Wear'
  | 'Luxury Pret';

export type ClothingSize = 'XS' | 'S' | 'M' | 'L' | 'XL' | 'XXL';

export interface ProductColor {
  name: string;
  hex: string;
}

export interface ProductReview {
  id: string;
  authorName: string;
  city: string;
  rating: number;
  title: string;
  comment: string;
  verifiedPurchase: boolean;
  createdAt: string;
}

export type QrMode = 'per_size' | 'per_piece';

export interface QrTag {
  id: string;
  code: string;
  label: string;
  size?: ClothingSize;
  pieceNumber?: number;
  url: string;
}

export interface Product {
  id: string;
  sku: string;
  slug: string;
  name: string;
  subtitle?: string;
  category: ProductCategory;
  tags: string[];
  fabric?: string;
  workmanship: string;
  piecesIncluded: string;
  description: string;
  price: number;
  originalPrice: number;
  discountPercent: number;
  images: string[];
  colors: ProductColor[];
  sizes: ClothingSize[];
  stock: number;
  isNewArrival: boolean;
  isBestSeller: boolean;
  isFeatured: boolean;
  qrEnabled?: boolean;
  qrMode?: QrMode;
  qrTags?: QrTag[];
  rating: number;
  reviewCount: number;
  reviews: ProductReview[];
  createdAt: string;
}

export interface CartItem {
  productId: string;
  slug: string;
  name: string;
  image: string;
  price: number;
  originalPrice: number;
  size: ClothingSize;
  color: string;
  colorHex: string;
  quantity: number;
  fabric?: string;
}

export interface SavedAddress {
  id: string;
  label: string;
  fullName: string;
  phone: string;
  whatsapp?: string;
  email: string;
  country: string;
  state: string;
  city: string;
  pinCode: string;
  houseStreet: string;
  fullAddress: string;
  landmark?: string;
  isDefault?: boolean;
}

export interface CustomerAccount {
  id: string;
  name: string;
  email: string;
  phone: string;
  addresses: SavedAddress[];
  wishlistIds: string[];
  createdAt: string;
}

export interface Coupon {
  id: string;
  code: string;
  type: 'percent' | 'flat';
  value: number;
  minOrderAmount: number;
  description: string;
  active: boolean;
  expiresAt?: string;
}

export interface DeliverySettings {
  standardFee: number;
  freeShippingThreshold: number;
  standardEstimateDays: string;
  expressFee: number;
  expressEstimateDays: string;
  codEnabled: boolean;
  codFee: number;
}

export type PaymentMethod = 'cod' | 'upi' | 'card' | 'netbanking' | 'wallet';

export type OrderStatus =
  | 'Pending'
  | 'Confirmed'
  | 'Hand-Finished'
  | 'Shipped'
  | 'Delivered'
  | 'Cancelled';

export type PaymentStatus = 'Pending' | 'Paid' | 'COD - Pay on Delivery' | 'Refunded';

export interface OrderItem {
  productId: string;
  name: string;
  image: string;
  size: ClothingSize;
  color: string;
  quantity: number;
  unitPrice: number;
  originalPrice: number;
}

export interface Order {
  id: string;
  orderNumber: string;
  customerId?: string | null;
  contact: {
    email: string;
    phone: string;
    whatsapp?: string;
  };
  shippingAddress: {
    fullName: string;
    phone: string;
    email: string;
    country: string;
    state: string;
    city: string;
    pinCode: string;
    houseStreet: string;
    fullAddress: string;
    landmark?: string;
  };
  deliveryMethod: 'standard' | 'express';
  estimatedDelivery: string;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  paymentReference?: string;
  orderStatus: OrderStatus;
  items: OrderItem[];
  subtotal: number;
  productDiscount: number;
  couponCode?: string | null;
  couponDiscount: number;
  shippingFee: number;
  codFee: number;
  grandTotal: number;
  createdAt: string;
  updatedAt: string;
}

export interface ContactMessage {
  id: string;
  name: string;
  email: string;
  phone?: string;
  subject: string;
  message: string;
  createdAt: string;
}
