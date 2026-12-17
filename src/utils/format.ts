export function formatINR(amount: number): string {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(Math.round(amount));
}

export function formatShortDate(iso: string): string {
  try {
    return new Intl.DateTimeFormat('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export function getEstimatedDeliveryWindow(method: 'standard' | 'express'): string {
  const now = new Date();
  const addDays = (days: number) => {
    const d = new Date(now);
    d.setDate(d.getDate() + days);
    return new Intl.DateTimeFormat('en-IN', {
      day: 'numeric',
      month: 'short',
    }).format(d);
  };
  if (method === 'express') {
    return `${addDays(2)} – ${addDays(3)}`;
  }
  return `${addDays(5)} – ${addDays(7)}`;
}

const BASE_URL = (import.meta.env?.BASE_URL || '/').replace(/\/+$/, '');

export function withBase(path: string): string {
  if (!path) return BASE_URL || '/';
  if (path.startsWith('https://') || path.startsWith('http://') || path.startsWith('data:')) {
    return path;
  }
  const clean = path.startsWith('/') ? path : `/${path}`;
  return `${BASE_URL}${clean}`;
}

export function safeImageSrc(src?: string): string {
  const fallback = withBase('/src/assets/images/suit_ivory_chikankari_1797037249382.jpg');
  if (!src) return fallback;
  if (src.startsWith('https://') || src.startsWith('http://')) {
    return src;
  }
  if (src.startsWith('/')) {
    return withBase(src);
  }
  return fallback;
}

export async function safeJson<T>(res: Response): Promise<T | null> {
  try {
    const ct = res.headers.get('content-type') || '';
    if (!ct.toLowerCase().includes('application/json')) return null;
    return (await res.json()) as T;
  } catch {
    return null;
  }
}

export function isStaticHost(): boolean {
  if (typeof window === 'undefined') return false;
  return window.location.hostname.endsWith('.github.io');
}
