import React, { useState } from 'react';
import { Eye, Heart, ShoppingBag } from 'lucide-react';
import type { Product } from '../types.ts';
import { useStore } from '../context/StoreContext.tsx';
import { formatINR, safeImageSrc } from '../utils/format.ts';

export function ProductCard({ product }: { product: Product }) {
  const { navigate, wishlistIds, toggleWishlist, setQuickViewProduct, addToCart } = useStore();
  const [hovered, setHovered] = useState(false);

  const isWishlisted = wishlistIds.includes(product.id);
  const primaryImg = safeImageSrc(product.images[0]);
  const secondaryImg = safeImageSrc(product.images[1] || product.images[0]);
  const displayImg = hovered ? secondaryImg : primaryImg;

  return (
    <article
      className="group flex flex-col bg-white rounded-xl overflow-hidden border border-[#292525]/8 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
    >
      {/* Portrait Imagery Container */}
      <div className="relative aspect-[3/4] bg-[#F2ECE3] overflow-hidden">
        <button
          type="button"
          onClick={() => navigate(`/product/${product.slug}`)}
          className="block w-full h-full text-left cursor-pointer"
        >
          <img
            src={displayImg}
            alt={product.name}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
          />
        </button>

        {/* Single clean subtle status tag if applicable */}
        {(product.discountPercent > 0 || product.isNewArrival) && (
          <div className="absolute top-3 left-3 pointer-events-none">
            <span className="bg-[#FAF7F2]/95 text-[#641C32] text-[11px] font-semibold px-2.5 py-1 rounded tracking-wide">
              {product.discountPercent > 0
                ? `${product.discountPercent}% Off`
                : 'New Arrival'}
            </span>
          </div>
        )}

        {/* Wishlist button */}
        <button
          type="button"
          onClick={() => toggleWishlist(product.id)}
          aria-label={isWishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
          className="absolute top-3 right-3 w-9 h-9 rounded-full bg-white/90 backdrop-blur-sm flex items-center justify-center text-[#292525] hover:text-[#641C32] transition-colors shadow-sm"
        >
          <Heart
            className={`w-4 h-4 ${isWishlisted ? 'fill-[#641C32] text-[#641C32]' : ''}`}
          />
        </button>

        {/* Hover Quick Actions */}
        <div className="absolute inset-x-3 bottom-3 flex items-center gap-2 opacity-0 translate-y-2 group-hover:opacity-100 group-hover:translate-y-0 transition-all duration-200">
          <button
            type="button"
            onClick={() => setQuickViewProduct(product)}
            className="flex-1 bg-white/95 backdrop-blur-sm text-[#292525] hover:bg-[#FAF7F2] text-xs font-medium py-2.5 px-3 rounded-lg inline-flex items-center justify-center gap-1.5 shadow-sm whitespace-nowrap"
          >
            <Eye className="w-3.5 h-3.5" />
            Quick View
          </button>
          <button
            type="button"
            disabled={product.stock <= 0}
            onClick={() =>
              addToCart(
                product,
                product.sizes.includes('M') ? 'M' : product.sizes[0],
                product.colors[0]?.name || 'Signature',
                1,
                true
              )
            }
            className="flex-1 bg-[#641C32] text-white hover:bg-[#4A1324] text-xs font-medium py-2.5 px-3 rounded-lg inline-flex items-center justify-center gap-1.5 shadow-sm whitespace-nowrap disabled:opacity-50"
          >
            <ShoppingBag className="w-3.5 h-3.5" />
            {product.stock > 0 ? 'Add to Bag' : 'Sold Out'}
          </button>
        </div>
      </div>

      {/* Metadata Body */}
      <div className="p-4 flex-1 flex flex-col justify-between gap-2">
        <div>
          <div className="flex items-center gap-2 text-[11px] uppercase tracking-wider text-[#292525]/60">
            <span>{product.category}</span>
            {product.fabric && product.fabric.trim() && (
              <>
                <span aria-hidden="true">·</span>
                <span>{product.fabric.split('&')[0].trim()}</span>
              </>
            )}
          </div>
          <button
            type="button"
            onClick={() => navigate(`/product/${product.slug}`)}
            className="mt-1 text-left font-serif text-[16px] font-semibold text-[#292525] hover:text-[#641C32] transition-colors line-clamp-1 cursor-pointer"
          >
            {product.name}
          </button>
        </div>

        <div className="flex items-center justify-between pt-1">
          <div className="flex items-baseline gap-2 tabular-nums">
            <span className="text-[15px] font-semibold text-[#641C32]">
              {formatINR(product.price)}
            </span>
            {product.originalPrice > product.price && (
              <span className="text-xs text-[#292525]/45 line-through">
                {formatINR(product.originalPrice)}
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5" aria-label="Available colors">
            {product.colors.slice(0, 3).map((c) => (
              <span
                key={c.name}
                title={c.name}
                className="w-3.5 h-3.5 rounded-full border border-[#292525]/20"
                style={{ backgroundColor: c.hex }}
              />
            ))}
          </div>
        </div>
      </div>
    </article>
  );
}
