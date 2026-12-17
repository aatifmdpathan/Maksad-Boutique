import type { ClothingSize, QrMode, QrTag } from '../types.ts';

export function buildProductQrTags(params: {
  sku?: string;
  slug?: string;
  sizes?: ClothingSize[];
  stock?: number;
  qrEnabled?: boolean;
  qrMode?: QrMode;
}): QrTag[] {
  const qrEnabled = params.qrEnabled ?? true;
  if (!qrEnabled) return [];

  const mode: QrMode = params.qrMode === 'per_piece' ? 'per_piece' : 'per_size';
  const sku = (params.sku || 'MKS').trim().toUpperCase();
  const slug = (params.slug || 'ensemble').trim();
  const sizes: ClothingSize[] =
    params.sizes && params.sizes.length > 0 ? params.sizes : ['M'];

  if (mode === 'per_piece') {
    const count = Math.min(100, Math.max(1, Number(params.stock) || 1));
    const tags: QrTag[] = [];
    for (let i = 0; i < count; i++) {
      const size = sizes[i % sizes.length];
      const pieceNumber = i + 1;
      const padded = String(pieceNumber).padStart(2, '0');
      const code = `${sku}-${size}-P${padded}`;
      tags.push({
        id: `qr-${code}`,
        code,
        label: `Piece #${pieceNumber} · Size ${size}`,
        size,
        pieceNumber,
        url: `/product/${slug}?size=${encodeURIComponent(size)}&piece=${pieceNumber}&tag=${encodeURIComponent(code)}`,
      });
    }
    return tags;
  }

  return sizes.map((size) => {
    const code = `${sku}-${size}`;
    return {
      id: `qr-${code}`,
      code,
      label: `Size ${size}`,
      size,
      url: `/product/${slug}?size=${encodeURIComponent(size)}&tag=${encodeURIComponent(code)}`,
    };
  });
}
