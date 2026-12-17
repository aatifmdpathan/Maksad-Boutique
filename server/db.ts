import fs from 'node:fs';
import path from 'node:path';
import type {
  CartItem,
  ContactMessage,
  Coupon,
  CustomerAccount,
  DeliverySettings,
  Order,
  Product,
} from '../src/types.ts';

export interface StoredCustomer extends CustomerAccount {
  passwordHash: string;
  cart: CartItem[];
}

export interface DatabaseSchema {
  adminCredentialHash: string | null;
  products: Product[];
  coupons: Coupon[];
  deliverySettings: DeliverySettings;
  customers: StoredCustomer[];
  orders: Order[];
  contactMessages: ContactMessage[];
  newsletterEmails: string[];
  usedIdempotencyKeys: string[];
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_PATH = path.resolve(DATA_DIR, 'maksad-db.json');

if (!DB_PATH.startsWith(DATA_DIR + path.sep)) {
  throw new Error('Invalid database path resolution');
}

function createInitialSeed(): DatabaseSchema {
  const deliverySettings: DeliverySettings = {
    standardFee: 199,
    freeShippingThreshold: 4999,
    standardEstimateDays: '5–7 business days',
    expressFee: 499,
    expressEstimateDays: '2–3 business days',
    codEnabled: true,
    codFee: 0,
  };

  return {
    adminCredentialHash: null,
    products: [],
    coupons: [],
    deliverySettings,
    customers: [],
    orders: [],
    contactMessages: [],
    newsletterEmails: [],
    usedIdempotencyKeys: [],
  };
}

let cachedDb: DatabaseSchema | null = null;

export function readDb(): DatabaseSchema {
  if (cachedDb) return cachedDb;
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DB_PATH)) {
    const seed = createInitialSeed();
    writeDb(seed);
    return seed;
  }
  try {
    const raw = fs.readFileSync(DB_PATH, 'utf8');
    cachedDb = JSON.parse(raw) as DatabaseSchema;
    return cachedDb;
  } catch {
    const seed = createInitialSeed();
    writeDb(seed);
    return seed;
  }
}

export function writeDb(data: DatabaseSchema): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tmpPath = path.resolve(DATA_DIR, `maksad-db.${process.pid}.tmp`);
  if (!tmpPath.startsWith(DATA_DIR + path.sep)) {
    throw new Error('Invalid temp db path');
  }
  fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2), 'utf8');
  fs.renameSync(tmpPath, DB_PATH);
  cachedDb = data;
}
