import React, { useEffect, useState } from 'react';
import {
  ArrowRight,
  Check,
  Minus,
  Plus,
  Ruler,
  Search,
  ShoppingBag,
  Trash2,
  X,
} from 'lucide-react';
import { useStore } from '../context/StoreContext.tsx';
import type { ClothingSize } from '../types.ts';
import { formatINR, safeImageSrc } from '../utils/format.ts';

export function StoreOverlays() {
  const {
    quickViewProduct,
    setQuickViewProduct,
    isCartDrawerOpen,
    setIsCartDrawerOpen,
    isSearchOpen,
    setIsSearchOpen,
    isSizeGuideOpen,
    setIsSizeGuideOpen,
    toast,
  } = useStore();

  return (
    <>
      {quickViewProduct && (
        <QuickViewModal onClose={() => setQuickViewProduct(null)} />
      )}
      {isCartDrawerOpen && (
        <CartDrawer onClose={() => setIsCartDrawerOpen(false)} />
      )}
      {isSearchOpen && <SearchModal onClose={() => setIsSearchOpen(false)} />}
      {isSizeGuideOpen && (
        <SizeGuideModal onClose={() => setIsSizeGuideOpen(false)} />
      )}
      {toast && (
        <div className="fixed bottom-5 right-5 z-50 max-w-sm bg-[#292525] text-[#FAF7F2] px-4 py-3 rounded-xl shadow-xl border border-[#D4AF75]/30 flex items-center gap-2.5 text-sm">
          <span
            className={`w-5 h-5 rounded-full flex items-center justify-center shrink-0 ${
              toast.type === 'error' ? 'bg-red-500 text-white' : 'bg-[#D4AF75] text-[#292525]'
            }`}
          >
            <Check className="w-3.5 h-3.5" />
          </span>
          <span>{toast.text}</span>
        </div>
      )}
    </>
  );
}

function QuickViewModal({ onClose }: { onClose: () => void }) {
  const { quickViewProduct, addToCart, navigate, setIsSizeGuideOpen } = useStore();
  const [selectedSize, setSelectedSize] = useState<ClothingSize>('M');
  const [selectedColor, setSelectedColor] = useState<string>('');
  const [activeImage, setActiveImage] = useState(0);

  useEffect(() => {
    if (quickViewProduct) {
      setSelectedSize(
        quickViewProduct.sizes.includes('M') ? 'M' : quickViewProduct.sizes[0] || 'M'
      );
      setSelectedColor(quickViewProduct.colors[0]?.name || 'Signature');
      setActiveImage(0);
    }
  }, [quickViewProduct]);

  if (!quickViewProduct) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-[#FAF7F2] rounded-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto grid grid-cols-1 md:grid-cols-2 shadow-2xl border border-[#292525]/10"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="bg-[#F2ECE3] p-4 sm:p-6 flex flex-col gap-3">
          <div className="aspect-[3/4] rounded-xl overflow-hidden bg-white">
            <img
              src={safeImageSrc(quickViewProduct.images[activeImage])}
              alt={quickViewProduct.name}
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
          {quickViewProduct.images.length > 1 && (
            <div className="flex gap-2">
              {quickViewProduct.images.map((img, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => setActiveImage(i)}
                  className={`w-16 h-20 rounded-lg overflow-hidden border-2 transition-all ${
                    activeImage === i ? 'border-[#641C32]' : 'border-transparent opacity-70'
                  }`}
                >
                  <img
                    src={safeImageSrc(img)}
                    alt=""
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="p-6 sm:p-8 flex flex-col justify-between gap-6 relative">
          <button
            type="button"
            onClick={onClose}
            aria-label="Close quick view"
            className="absolute top-4 right-4 p-2 rounded-full hover:bg-[#EAD6D5]/60 text-[#292525]"
          >
            <X className="w-5 h-5" />
          </button>

          <div className="space-y-4">
            <div className="text-xs uppercase tracking-wider text-[#641C32] font-medium">
              {quickViewProduct.category} · {quickViewProduct.sku}
            </div>
            <h3 className="font-display text-2xl sm:text-3xl font-semibold text-[#292525]">
              {quickViewProduct.name}
            </h3>
            <div className="flex items-baseline gap-3 tabular-nums">
              <span className="text-2xl font-semibold text-[#641C32]">
                {formatINR(quickViewProduct.price)}
              </span>
              {quickViewProduct.originalPrice > quickViewProduct.price && (
                <>
                  <span className="text-sm text-[#292525]/45 line-through">
                    {formatINR(quickViewProduct.originalPrice)}
                  </span>
                  <span className="text-xs font-semibold text-[#641C32]">
                    Save {quickViewProduct.discountPercent}%
                  </span>
                </>
              )}
            </div>

            <p className="text-sm text-[#292525]/75 leading-relaxed">
              {quickViewProduct.description}
            </p>

            <div className="text-xs text-[#292525]/70 space-y-1 pt-1 border-t border-[#292525]/10">
              {quickViewProduct.fabric && (
                <p>
                  <span className="font-semibold text-[#292525]">Fabric:</span> {quickViewProduct.fabric}
                </p>
              )}
              <p>
                <span className="font-semibold text-[#292525]">Includes:</span>{' '}
                {quickViewProduct.piecesIncluded}
              </p>
            </div>

            {/* Color Selection */}
            <div className="space-y-2 pt-1">
              <div className="text-xs font-medium text-[#292525]">
                Shade: <span className="text-[#641C32]">{selectedColor}</span>
              </div>
              <div className="flex items-center gap-2">
                {quickViewProduct.colors.map((c) => (
                  <button
                    key={c.name}
                    type="button"
                    onClick={() => setSelectedColor(c.name)}
                    title={c.name}
                    className={`w-7 h-7 rounded-full border-2 transition-transform ${
                      selectedColor === c.name
                        ? 'border-[#641C32] scale-110'
                        : 'border-[#292525]/20'
                    }`}
                    style={{ backgroundColor: c.hex }}
                  />
                ))}
              </div>
            </div>

            {/* Size Selection */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-[#292525]">
                  Size: <span className="text-[#641C32]">{selectedSize}</span>
                </span>
                <button
                  type="button"
                  onClick={() => setIsSizeGuideOpen(true)}
                  className="inline-flex items-center gap-1 text-xs text-[#641C32] underline"
                >
                  <Ruler className="w-3.5 h-3.5" />
                  Size Guide
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                {quickViewProduct.sizes.map((sz) => (
                  <button
                    key={sz}
                    type="button"
                    onClick={() => setSelectedSize(sz)}
                    className={`min-w-[42px] h-9 px-3 rounded-lg text-xs font-semibold border transition-colors ${
                      selectedSize === sz
                        ? 'bg-[#641C32] text-white border-[#641C32]'
                        : 'bg-white text-[#292525] border-[#292525]/20 hover:border-[#641C32]'
                    }`}
                  >
                    {sz}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="space-y-2.5 pt-2">
            <button
              type="button"
              disabled={quickViewProduct.stock <= 0}
              onClick={() => {
                addToCart(quickViewProduct, selectedSize, selectedColor, 1, true);
                onClose();
              }}
              className="w-full py-3.5 px-5 rounded-xl bg-[#641C32] text-white font-medium text-sm hover:bg-[#4A1324] transition-colors inline-flex items-center justify-center gap-2 disabled:opacity-50"
            >
              <ShoppingBag className="w-4 h-4" />
              {quickViewProduct.stock > 0 ? 'Add to Shopping Bag' : 'Out of Stock'}
            </button>
            <button
              type="button"
              onClick={() => {
                const slug = quickViewProduct.slug;
                onClose();
                navigate(`/product/${slug}`);
              }}
              className="w-full py-3 px-5 rounded-xl border border-[#292525]/20 text-[#292525] font-medium text-sm hover:bg-white transition-colors"
            >
              View Full Craftsmanship Details
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function CartDrawer({ onClose }: { onClose: () => void }) {
  const {
    cart,
    cartSubtotal,
    deliverySettings,
    updateCartQuantity,
    removeFromCart,
    navigate,
  } = useStore();

  const remainingForFree = Math.max(0, deliverySettings.freeShippingThreshold - cartSubtotal);

  return (
    <div className="fixed inset-0 z-50 bg-black/45 backdrop-blur-xs flex justify-end" onClick={onClose}>
      <aside
        className="w-full max-w-md bg-[#FAF7F2] h-full flex flex-col shadow-2xl border-l border-[#292525]/10"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 border-b border-[#292525]/10 flex items-center justify-between bg-white">
          <div className="flex items-center gap-2">
            <ShoppingBag className="w-5 h-5 text-[#641C32]" />
            <h2 className="font-display text-xl font-semibold text-[#292525]">
              Your Shopping Bag
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close bag"
            className="p-2 rounded-full hover:bg-[#EAD6D5]/40 text-[#292525]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {cart.length > 0 && (
          <div className="px-6 py-2.5 bg-[#EAD6D5]/40 text-xs text-[#641C32] font-medium">
            {remainingForFree === 0
              ? 'You unlocked complimentary Standard Shipping across India.'
              : `Add ${formatINR(remainingForFree)} more for complimentary Standard Shipping.`}
          </div>
        )}

        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {cart.length === 0 ? (
            <div className="py-16 text-center space-y-4">
              <div className="w-14 h-14 mx-auto rounded-full bg-[#EAD6D5]/60 flex items-center justify-center text-[#641C32]">
                <ShoppingBag className="w-6 h-6" />
              </div>
              <p className="font-display text-2xl text-[#292525]">Your bag is empty</p>
              <p className="text-sm text-[#292525]/65">
                Explore our new Pakistani 3-piece suits, heritage lawn, and hand-embroidered chiffon.
              </p>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  navigate('/shop');
                }}
                className="px-6 py-3 rounded-xl bg-[#641C32] text-white text-sm font-medium hover:bg-[#4A1324]"
              >
                Explore Collections
              </button>
            </div>
          ) : (
            cart.map((item) => (
              <div
                key={`${item.productId}-${item.size}-${item.color}`}
                className="flex gap-4 bg-white p-3.5 rounded-xl border border-[#292525]/8"
              >
                <img
                  src={safeImageSrc(item.image)}
                  alt={item.name}
                  referrerPolicy="no-referrer"
                  className="w-20 h-24 object-cover rounded-lg bg-[#F2ECE3] shrink-0"
                />
                <div className="flex-1 min-w-0 flex flex-col justify-between">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-sm font-semibold text-[#292525] line-clamp-1">
                        {item.name}
                      </h3>
                      <button
                        type="button"
                        onClick={() => removeFromCart(item.productId, item.size, item.color)}
                        aria-label="Remove item"
                        className="text-[#292525]/45 hover:text-[#641C32]"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                    <p className="text-xs text-[#292525]/60 mt-0.5">
                      Size {item.size} · {item.color}
                    </p>
                  </div>

                  <div className="flex items-center justify-between pt-2">
                    <div className="inline-flex items-center border border-[#292525]/15 rounded-lg bg-[#FAF7F2]">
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
                        className="p-1.5 text-[#292525] hover:text-[#641C32]"
                      >
                        <Minus className="w-3.5 h-3.5" />
                      </button>
                      <span className="px-2.5 text-xs font-semibold tabular-nums">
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
                        className="p-1.5 text-[#292525] hover:text-[#641C32]"
                      >
                        <Plus className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <span className="text-sm font-semibold text-[#641C32] tabular-nums">
                      {formatINR(item.price * item.quantity)}
                    </span>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {cart.length > 0 && (
          <div className="p-6 bg-white border-t border-[#292525]/10 space-y-3">
            <div className="flex items-center justify-between text-sm">
              <span className="text-[#292525]/70">Subtotal</span>
              <span className="text-lg font-semibold text-[#292525] tabular-nums">
                {formatINR(cartSubtotal)}
              </span>
            </div>
            <p className="text-xs text-[#292525]/55">
              Shipping and promo codes calculated at checkout.
            </p>
            <div className="grid grid-cols-2 gap-3 pt-1">
              <button
                type="button"
                onClick={() => {
                  onClose();
                  navigate('/cart');
                }}
                className="py-3 px-4 rounded-xl border border-[#292525]/20 text-sm font-medium text-[#292525] hover:bg-[#FAF7F2]"
              >
                View Cart
              </button>
              <button
                type="button"
                onClick={() => {
                  onClose();
                  navigate('/checkout');
                }}
                className="py-3 px-4 rounded-xl bg-[#641C32] text-white text-sm font-medium hover:bg-[#4A1324] inline-flex items-center justify-center gap-1.5"
              >
                Checkout
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </aside>
    </div>
  );
}

function SearchModal({ onClose }: { onClose: () => void }) {
  const { products, navigate } = useStore();
  const [queryText, setQueryText] = useState('');

  const trimmed = queryText.trim().toLowerCase();
  const results = trimmed
    ? products
        .filter(
          (p) =>
            p.name.toLowerCase().includes(trimmed) ||
            p.category.toLowerCase().includes(trimmed) ||
            (p.fabric || '').toLowerCase().includes(trimmed) ||
            (p.subtitle || '').toLowerCase().includes(trimmed)
        )
        .slice(0, 6)
    : products.slice(0, 4);

  return (
    <div
      className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-start justify-center pt-16 px-4"
      onClick={onClose}
    >
      <div
        className="bg-[#FAF7F2] w-full max-w-2xl rounded-2xl shadow-2xl border border-[#292525]/10 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-4 bg-white border-b border-[#292525]/10 flex items-center gap-3">
          <Search className="w-5 h-5 text-[#641C32]" />
          <input
            type="text"
            autoFocus
            value={queryText}
            onChange={(e) => setQueryText(e.target.value)}
            placeholder="Search Pakistani 3-piece suits, chiffon, lawn, velvet..."
            className="flex-1 bg-transparent text-sm text-[#292525] placeholder:text-[#292525]/45 focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close search"
            className="p-1.5 rounded-full hover:bg-[#FAF7F2]"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 max-h-[65vh] overflow-y-auto space-y-2">
          <p className="text-xs font-medium text-[#292525]/55 px-2 pb-1">
            {trimmed ? `Matching Suits (${results.length})` : 'Popular Searches'}
          </p>
          {results.length === 0 ? (
            <p className="text-sm text-[#292525]/65 px-2 py-6 text-center">
              No pieces matched "{queryText}". Try searching for "Lawn", "Chiffon", or "Zardozi".
            </p>
          ) : (
            results.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  onClose();
                  navigate(`/product/${p.slug}`);
                }}
                className="w-full flex items-center gap-3.5 p-2.5 rounded-xl hover:bg-white transition-colors text-left"
              >
                <img
                  src={safeImageSrc(p.images[0])}
                  alt={p.name}
                  referrerPolicy="no-referrer"
                  className="w-12 h-16 object-cover rounded-lg bg-[#F2ECE3]"
                />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-[#292525] truncate">{p.name}</p>
                  <p className="text-xs text-[#292525]/60 truncate">
                    {p.category}{p.fabric ? ` · ${p.fabric}` : ''}
                  </p>
                </div>
                <span className="text-sm font-semibold text-[#641C32] tabular-nums">
                  {formatINR(p.price)}
                </span>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

function SizeGuideModal({ onClose }: { onClose: () => void }) {
  const rows = [
    { size: 'XS', chest: '34"', waist: '28"', hip: '37"', length: '44"' },
    { size: 'S', chest: '36"', waist: '30"', hip: '39"', length: '45"' },
    { size: 'M', chest: '38"', waist: '32"', hip: '41"', length: '46"' },
    { size: 'L', chest: '41"', waist: '35"', hip: '44"', length: '47"' },
    { size: 'XL', chest: '44"', waist: '38"', hip: '47"', length: '47.5"' },
    { size: 'XXL', chest: '47"', waist: '41"', hip: '50"', length: '48"' },
  ];

  return (
    <div
      className="fixed inset-0 z-50 bg-black/55 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-[#FAF7F2] max-w-xl w-full rounded-2xl p-6 sm:p-8 shadow-2xl border border-[#292525]/10"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between pb-4 border-b border-[#292525]/10">
          <div>
            <h3 className="font-display text-2xl font-semibold text-[#292525]">
              Maksad Boutique Size Guide
            </h3>
            <p className="text-xs text-[#292525]/65 mt-0.5">
              Garment measurements in inches · Standard Pakistani tailored silhouette
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close size guide"
            className="p-2 rounded-full hover:bg-[#EAD6D5]/50"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="overflow-x-auto mt-4">
          <table className="w-full text-sm text-left border-collapse tabular-nums">
            <thead>
              <tr className="border-b border-[#292525]/15 text-xs uppercase tracking-wider text-[#641C32]">
                <th className="py-2.5 pr-4">Size</th>
                <th className="py-2.5 px-4">Chest</th>
                <th className="py-2.5 px-4">Waist</th>
                <th className="py-2.5 px-4">Hip</th>
                <th className="py-2.5 pl-4">Kameez Length</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#292525]/10">
              {rows.map((r) => (
                <tr key={r.size} className="hover:bg-white/60">
                  <td className="py-2.5 pr-4 font-semibold text-[#641C32]">{r.size}</td>
                  <td className="py-2.5 px-4">{r.chest}</td>
                  <td className="py-2.5 px-4">{r.waist}</td>
                  <td className="py-2.5 px-4">{r.hip}</td>
                  <td className="py-2.5 pl-4">{r.length}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <p className="mt-4 text-xs text-[#292525]/70 leading-relaxed">
          All Maksad stitched suits include a 1.5-inch internal seam allowance for custom tailoring.
          For between-size fits in fitted raw silk, we recommend sizing up.
        </p>
      </div>
    </div>
  );
}
