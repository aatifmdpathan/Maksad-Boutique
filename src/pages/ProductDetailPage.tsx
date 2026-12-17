import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Heart,
  Minus,
  Plus,
  QrCode,
  RefreshCw,
  Ruler,
  ShoppingBag,
  Star,
  Truck,
  ZoomIn,
} from 'lucide-react';
import { ProductCard } from '../components/ProductCard.tsx';
import { QrCodeGraphic } from '../components/QrCodeGraphic.tsx';
import { useStore } from '../context/StoreContext.tsx';
import type { ClothingSize, Product } from '../types.ts';
import { formatINR, formatShortDate, safeImageSrc, safeJson, withBase } from '../utils/format.ts';
import { buildProductQrTags } from '../utils/qr.ts';

export function ProductDetailPage({ slug }: { slug: string }) {
  const {
    products,
    navigate,
    addToCart,
    wishlistIds,
    toggleWishlist,
    setIsSizeGuideOpen,
    refreshProducts,
    showToast,
  } = useStore();

  const [product, setProduct] = useState<Product | null>(null);
  const [related, setRelated] = useState<Product[]>([]);
  const [activeImage, setActiveImage] = useState(0);
  const [zoomActive, setZoomActive] = useState(false);
  const [zoomOrigin, setZoomOrigin] = useState({ x: 50, y: 50 });

  const [selectedSize, setSelectedSize] = useState<ClothingSize>('M');
  const [selectedColor, setSelectedColor] = useState<string>('');
  const [scannedTag, setScannedTag] = useState<string>('');
  const [quantity, setQuantity] = useState(1);
  const [infoTab, setInfoTab] = useState<'details' | 'delivery' | 'returns'>('details');

  // Review form state
  const [reviewFormOpen, setReviewFormOpen] = useState(false);
  const [revName, setRevName] = useState('');
  const [revCity, setRevCity] = useState('');
  const [revRating, setRevRating] = useState(5);
  const [revTitle, setRevTitle] = useState('');
  const [revComment, setRevComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  useEffect(() => {
    const params =
      typeof window !== 'undefined' ? new URLSearchParams(window.location.search) : null;
    const urlSize = params?.get('size') as ClothingSize | null;
    const urlTag = params?.get('tag') || '';
    setScannedTag(urlTag);

    const pickSize = (sizes: ClothingSize[]) => {
      if (urlSize && sizes.includes(urlSize)) return urlSize;
      return sizes.includes('M') ? 'M' : sizes[0] || 'M';
    };

    const found = products.find((p) => p.slug === slug || p.id === slug);
    if (found) {
      setProduct(found);
      setSelectedSize(pickSize(found.sizes));
      setSelectedColor(found.colors[0]?.name || 'Signature');
      setActiveImage(0);
      setQuantity(1);
      setRelated(
        products
          .filter((p) => p.id !== found.id && (p.category === found.category || p.isFeatured))
          .slice(0, 4)
      );
    } else {
      fetch(withBase(`/api/products/${encodeURIComponent(slug)}`))
        .then((r) => (r.ok ? safeJson<{ product: Product; related: Product[] }>(r) : null))
        .then((data) => {
          if (data?.product) {
            setProduct(data.product);
            setRelated(data.related || []);
            setSelectedSize(pickSize(data.product.sizes));
            setSelectedColor(data.product.colors[0]?.name || 'Signature');
          }
        })
        .catch(() => {});
    }
  }, [slug, products]);

  if (!product) {
    return (
      <main className="max-w-7xl mx-auto px-4 py-20 text-center space-y-4">
        <p className="font-display text-3xl">Loading ensemble...</p>
        <button
          type="button"
          onClick={() => navigate('/shop')}
          className="text-sm text-[#641C32] underline"
        >
          Return to Collections
        </button>
      </main>
    );
  }

  const isWishlisted = wishlistIds.includes(product.id);

  async function handleReviewSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!product) return;
    setSubmittingReview(true);
    try {
      const res = await fetch(withBase(`/api/products/${product.id}/reviews`), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          authorName: revName,
          city: revCity,
          rating: revRating,
          title: revTitle,
          comment: revComment,
        }),
      });
      if (res.ok) {
        const data = await safeJson<{ product: Product }>(res);
        if (data?.product) {
          setProduct(data.product);
        }
        setReviewFormOpen(false);
        setRevName('');
        setRevCity('');
        setRevTitle('');
        setRevComment('');
        refreshProducts();
        showToast('Thank you for sharing your review.');
      } else {
        const err = await safeJson<{ error?: string }>(res);
        showToast(err?.error || 'Could not submit review.', 'error');
      }
    } catch {
      showToast('Could not submit review.', 'error');
    } finally {
      setSubmittingReview(false);
    }
  }

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 lg:py-12">
      <button
        type="button"
        onClick={() => navigate('/shop')}
        className="inline-flex items-center gap-1.5 text-xs font-medium text-[#292525]/70 hover:text-[#641C32] mb-6"
      >
        <ArrowLeft className="w-3.5 h-3.5" />
        Back to Collections
      </button>

      {/* Main Contiguous PDP Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
        {/* Left: Sticky Image Gallery with Interactive Zoom */}
        <div className="lg:col-span-7 space-y-4 lg:sticky lg:top-24">
          <div
            className="relative aspect-[3/4] rounded-2xl overflow-hidden bg-[#F2ECE3] border border-[#292525]/8 cursor-zoom-in"
            onClick={() => setZoomActive((z) => !z)}
            onMouseMove={(e) => {
              if (!zoomActive) return;
              const rect = e.currentTarget.getBoundingClientRect();
              const x = ((e.clientX - rect.left) / rect.width) * 100;
              const y = ((e.clientY - rect.top) / rect.height) * 100;
              setZoomOrigin({ x, y });
            }}
            onMouseLeave={() => setZoomActive(false)}
          >
            <img
              src={safeImageSrc(product.images[activeImage])}
              alt={product.name}
              referrerPolicy="no-referrer"
              style={
                zoomActive
                  ? {
                      transform: 'scale(1.85)',
                      transformOrigin: `${zoomOrigin.x}% ${zoomOrigin.y}%`,
                    }
                  : undefined
              }
              className="w-full h-full object-cover transition-transform duration-200"
            />
            <span className="absolute bottom-3 right-3 bg-white/90 backdrop-blur-xs text-[#292525] text-xs font-medium px-3 py-1.5 rounded-lg inline-flex items-center gap-1.5 shadow-xs">
              <ZoomIn className="w-3.5 h-3.5" />
              {zoomActive ? 'Click to reset zoom' : 'Click to inspect embroidery'}
            </span>
          </div>

          <div className="grid grid-cols-4 gap-3">
            {product.images.map((img, i) => (
              <button
                key={i}
                type="button"
                onClick={() => setActiveImage(i)}
                className={`aspect-[3/4] rounded-xl overflow-hidden border-2 transition-all ${
                  activeImage === i
                    ? 'border-[#641C32]'
                    : 'border-transparent opacity-70 hover:opacity-100'
                }`}
              >
                <img
                  src={safeImageSrc(img)}
                  alt={`${product.name} angle ${i + 1}`}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover"
                />
              </button>
            ))}
          </div>
        </div>

        {/* Right: Contiguous Purchase Module */}
        <div className="lg:col-span-5 space-y-6 bg-white p-6 sm:p-8 rounded-2xl border border-[#292525]/10">
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs text-[#292525]/60">
              <span className="uppercase tracking-wider text-[#641C32] font-semibold">
                {product.category}
              </span>
              <span>SKU: {product.sku}</span>
            </div>
            <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#292525]">
              {product.name}
            </h1>
            {product.subtitle && product.subtitle.trim() && (
              <p className="text-sm text-[#292525]/70">{product.subtitle}</p>
            )}
            {scannedTag && (
              <p className="text-xs font-medium text-[#641C32] bg-[#EAD6D5]/45 px-3 py-1.5 rounded-lg inline-flex items-center gap-1.5">
                <QrCode className="w-3.5 h-3.5" />
                Verified Piece Tag: {scannedTag}
              </p>
            )}

            <div className="flex items-center gap-2 pt-1">
              <div className="flex items-center gap-0.5 text-[#D4AF75]">
                {[0, 1, 2, 3, 4].map((s) => (
                  <Star
                    key={s}
                    className={`w-3.5 h-3.5 ${
                      s < Math.round(product.rating) ? 'fill-[#D4AF75]' : 'text-[#292525]/20'
                    }`}
                  />
                ))}
              </div>
              <span className="text-xs font-medium text-[#292525]/70 tabular-nums">
                {product.rating} ({product.reviewCount} reviews)
              </span>
            </div>
          </div>

          <div className="flex items-baseline gap-3 pb-4 border-b border-[#292525]/10 tabular-nums">
            <span className="text-3xl font-semibold text-[#641C32]">
              {formatINR(product.price)}
            </span>
            {product.originalPrice > product.price && (
              <>
                <span className="text-base text-[#292525]/45 line-through">
                  {formatINR(product.originalPrice)}
                </span>
                <span className="text-xs font-semibold text-[#641C32] bg-[#EAD6D5]/60 px-2 py-0.5 rounded">
                  Save {product.discountPercent}%
                </span>
              </>
            )}
          </div>

          <p className="text-sm text-[#292525]/80 leading-relaxed">{product.description}</p>

          {/* Color Selector */}
          <div className="space-y-2">
            <p className="text-xs font-semibold text-[#292525]">
              Color: <span className="font-normal text-[#641C32]">{selectedColor}</span>
            </p>
            <div className="flex items-center gap-2.5">
              {product.colors.map((c) => (
                <button
                  key={c.name}
                  type="button"
                  onClick={() => setSelectedColor(c.name)}
                  title={c.name}
                  className={`w-8 h-8 rounded-full border-2 transition-transform ${
                    selectedColor === c.name
                      ? 'border-[#641C32] scale-110'
                      : 'border-[#292525]/20'
                  }`}
                  style={{ backgroundColor: c.hex }}
                />
              ))}
            </div>
          </div>

          {/* Size Selector */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-[#292525]">
                Select Size: <span className="font-normal text-[#641C32]">{selectedSize}</span>
              </span>
              <button
                type="button"
                onClick={() => setIsSizeGuideOpen(true)}
                className="inline-flex items-center gap-1 text-xs font-medium text-[#641C32] underline"
              >
                <Ruler className="w-3.5 h-3.5" />
                Size Guide
              </button>
            </div>
            <div className="grid grid-cols-6 gap-2">
              {(['XS', 'S', 'M', 'L', 'XL', 'XXL'] as ClothingSize[]).map((sz) => {
                const available = product.sizes.includes(sz);
                return (
                  <button
                    key={sz}
                    type="button"
                    disabled={!available}
                    onClick={() => setSelectedSize(sz)}
                    className={`h-10 rounded-lg text-xs font-semibold border transition-colors ${
                      !available
                        ? 'opacity-35 cursor-not-allowed bg-[#FAF7F2] border-[#292525]/10 line-through'
                        : selectedSize === sz
                          ? 'bg-[#641C32] text-white border-[#641C32]'
                          : 'bg-[#FAF7F2] text-[#292525] border-[#292525]/15 hover:border-[#641C32]'
                    }`}
                  >
                    {sz}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Quantity & Actions */}
          <div className="space-y-3 pt-2">
            <div className="flex items-center gap-3">
              <div className="inline-flex items-center border border-[#292525]/15 rounded-xl bg-[#FAF7F2] h-12">
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  aria-label="Decrease quantity"
                  className="px-3.5 h-full text-[#292525] hover:text-[#641C32]"
                >
                  <Minus className="w-4 h-4" />
                </button>
                <span className="w-8 text-center text-sm font-semibold tabular-nums">
                  {quantity}
                </span>
                <button
                  type="button"
                  onClick={() => setQuantity((q) => Math.min(product.stock || 1, q + 1))}
                  aria-label="Increase quantity"
                  className="px-3.5 h-full text-[#292525] hover:text-[#641C32]"
                >
                  <Plus className="w-4 h-4" />
                </button>
              </div>

              <button
                type="button"
                disabled={product.stock <= 0}
                onClick={() => addToCart(product, selectedSize, selectedColor, quantity, true)}
                className="flex-1 h-12 rounded-xl bg-[#641C32] text-white text-sm font-semibold hover:bg-[#4A1324] transition-colors inline-flex items-center justify-center gap-2 disabled:opacity-50"
              >
                <ShoppingBag className="w-4 h-4" />
                {product.stock > 0 ? 'Add to Cart' : 'Sold Out'}
              </button>

              <button
                type="button"
                onClick={() => toggleWishlist(product.id)}
                aria-label="Toggle wishlist"
                className="w-12 h-12 rounded-xl border border-[#292525]/15 flex items-center justify-center hover:border-[#641C32]"
              >
                <Heart
                  className={`w-5 h-5 ${
                    isWishlisted ? 'fill-[#641C32] text-[#641C32]' : 'text-[#292525]'
                  }`}
                />
              </button>
            </div>

            <button
              type="button"
              disabled={product.stock <= 0}
              onClick={() => {
                addToCart(product, selectedSize, selectedColor, quantity, false);
                navigate('/checkout');
              }}
              className="w-full h-12 rounded-xl bg-[#292525] text-[#FAF7F2] text-sm font-semibold hover:bg-black transition-colors disabled:opacity-50"
            >
              Buy Now — Express Checkout
            </button>

            <p className="text-xs text-[#292525]/65 flex items-center gap-1.5">
              <Check className="w-3.5 h-3.5 text-emerald-700" />
              {product.stock > 5
                ? 'In Stock · Ready to dispatch from our atelier within 24 hours'
                : product.stock > 0
                  ? `Only ${product.stock} pieces remaining in this batch`
                  : 'Currently out of stock'}
            </p>
          </div>

          {/* Info Tabs */}
          <div className="pt-4 border-t border-[#292525]/10">
            <div className="flex gap-4 border-b border-[#292525]/10 text-xs font-semibold">
              <button
                type="button"
                onClick={() => setInfoTab('details')}
                className={`pb-2.5 border-b-2 transition-colors ${
                  infoTab === 'details'
                    ? 'border-[#641C32] text-[#641C32]'
                    : 'border-transparent text-[#292525]/60'
                }`}
              >
                Fabric & Craft
              </button>
              <button
                type="button"
                onClick={() => setInfoTab('delivery')}
                className={`pb-2.5 border-b-2 transition-colors ${
                  infoTab === 'delivery'
                    ? 'border-[#641C32] text-[#641C32]'
                    : 'border-transparent text-[#292525]/60'
                }`}
              >
                Delivery
              </button>
              <button
                type="button"
                onClick={() => setInfoTab('returns')}
                className={`pb-2.5 border-b-2 transition-colors ${
                  infoTab === 'returns'
                    ? 'border-[#641C32] text-[#641C32]'
                    : 'border-transparent text-[#292525]/60'
                }`}
              >
                Returns & Care
              </button>
            </div>

            <div className="pt-3 text-xs text-[#292525]/75 space-y-2 leading-relaxed">
              {infoTab === 'details' && (
                <>
                  {product.fabric && product.fabric.trim() && (
                    <p>
                      <strong className="text-[#292525]">Fabric:</strong> {product.fabric}
                    </p>
                  )}
                  <p>
                    <strong className="text-[#292525]">Workmanship:</strong> {product.workmanship}
                  </p>
                  <p>
                    <strong className="text-[#292525]">Set Includes:</strong> {product.piecesIncluded}
                  </p>
                </>
              )}
              {infoTab === 'delivery' && (
                <div className="space-y-1.5">
                  <p className="flex items-center gap-2">
                    <Truck className="w-4 h-4 text-[#641C32]" />
                    <span>Standard Delivery: 5–7 business days (Free above ₹4,999)</span>
                  </p>
                  <p>Express Air Courier: 2–3 business days across major Indian metros.</p>
                  <p>Cash on Delivery, UPI, Cards & Net Banking accepted.</p>
                </div>
              )}
              {infoTab === 'returns' && (
                <div className="space-y-1.5">
                  <p className="flex items-center gap-2">
                    <RefreshCw className="w-4 h-4 text-[#641C32]" />
                    <span>7-Day Hassle-Free Exchange or Store Credit for unworn pieces.</span>
                  </p>
                  <p>Care: Dry clean only for embroidered raw silk, velvet, and chiffon ensembles.</p>
                </div>
              )}
            </div>
          </div>

          {/* Piece QR Code Verification Card */}
          {product.qrEnabled !== false && (() => {
            const tags =
              product.qrTags && product.qrTags.length > 0
                ? product.qrTags
                : buildProductQrTags(product);
            const activeTag =
              tags.find((t) => t.code === scannedTag) ||
              tags.find((t) => t.size === selectedSize) ||
              tags[0];
            if (!activeTag) return null;
            return (
              <div className="pt-4 border-t border-[#292525]/10 flex items-center gap-4">
                <QrCodeGraphic
                  value={activeTag.url}
                  size={84}
                  alt={`QR tag for ${product.name} ${activeTag.label}`}
                  downloadName={activeTag.code}
                />
                <div className="space-y-1 text-xs">
                  <p className="font-semibold text-[#292525] flex items-center gap-1.5">
                    <QrCode className="w-3.5 h-3.5 text-[#641C32]" />
                    Piece Option QR Tag
                  </p>
                  <p className="text-[#641C32] font-medium">
                    {activeTag.label} · {activeTag.code}
                  </p>
                  <p className="text-[#292525]/60 leading-relaxed">
                    Scan to open this exact {selectedSize} piece directly or download its atelier label.
                  </p>
                </div>
              </div>
            );
          })()}
        </div>
      </div>

      {/* Customer Reviews Section */}
      <section className="mt-16 pt-12 border-t border-[#292525]/10">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
          <div>
            <h2 className="font-display text-3xl font-semibold text-[#292525]">
              Customer Reviews & Ratings
            </h2>
            <p className="text-sm text-[#292525]/65 mt-1">
              Rated {product.rating} out of 5 based on {product.reviewCount} verified client experiences
            </p>
          </div>
          <button
            type="button"
            onClick={() => setReviewFormOpen((v) => !v)}
            className="px-5 py-2.5 rounded-xl border border-[#641C32] text-[#641C32] text-sm font-medium hover:bg-[#641C32] hover:text-white transition-colors self-start"
          >
            {reviewFormOpen ? 'Cancel Review' : 'Write a Review'}
          </button>
        </div>

        {reviewFormOpen && (
          <form
            onSubmit={handleReviewSubmit}
            className="mb-8 bg-white p-6 rounded-2xl border border-[#292525]/10 grid grid-cols-1 sm:grid-cols-2 gap-4"
          >
            <input
              type="text"
              required
              value={revName}
              onChange={(e) => setRevName(e.target.value)}
              placeholder="Your Full Name"
              className="px-3.5 py-2.5 rounded-xl border border-[#292525]/15 text-sm"
            />
            <input
              type="text"
              value={revCity}
              onChange={(e) => setRevCity(e.target.value)}
              placeholder="City (e.g., Mumbai)"
              className="px-3.5 py-2.5 rounded-xl border border-[#292525]/15 text-sm"
            />
            <select
              value={revRating}
              onChange={(e) => setRevRating(Number(e.target.value))}
              className="px-3.5 py-2.5 rounded-xl border border-[#292525]/15 text-sm bg-white"
            >
              <option value={5}>5 Stars — Extraordinary</option>
              <option value={4}>4 Stars — Very Satisfied</option>
              <option value={3}>3 Stars — Good</option>
              <option value={2}>2 Stars — Fair</option>
              <option value={1}>1 Star — Needs Improvement</option>
            </select>
            <input
              type="text"
              required
              value={revTitle}
              onChange={(e) => setRevTitle(e.target.value)}
              placeholder="Review Headline"
              className="px-3.5 py-2.5 rounded-xl border border-[#292525]/15 text-sm"
            />
            <textarea
              required
              rows={3}
              value={revComment}
              onChange={(e) => setRevComment(e.target.value)}
              placeholder="Share details about the embroidery, fabric drape, and fit..."
              className="sm:col-span-2 px-3.5 py-2.5 rounded-xl border border-[#292525]/15 text-sm"
            />
            <div className="sm:col-span-2">
              <button
                type="submit"
                disabled={submittingReview}
                className="px-6 py-2.5 rounded-xl bg-[#641C32] text-white text-sm font-medium hover:bg-[#4A1324]"
              >
                {submittingReview ? 'Submitting...' : 'Submit Review'}
              </button>
            </div>
          </form>
        )}

        {product.reviews.length === 0 ? (
          <p className="text-sm text-[#292525]/65 bg-white p-6 rounded-2xl border border-[#292525]/8">
            Be the first to share your detailed review of {product.name}.
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {product.reviews.map((rev) => (
              <div
                key={rev.id}
                className="bg-white p-6 rounded-2xl border border-[#292525]/8 space-y-2.5"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-1 text-[#D4AF75]">
                    {[0, 1, 2, 3, 4].map((s) => (
                      <Star
                        key={s}
                        className={`w-3.5 h-3.5 ${
                          s < rev.rating ? 'fill-[#D4AF75]' : 'text-[#292525]/15'
                        }`}
                      />
                    ))}
                  </div>
                  <span className="text-xs text-[#292525]/50">
                    {formatShortDate(rev.createdAt)}
                  </span>
                </div>
                <h3 className="text-sm font-semibold text-[#292525]">{rev.title}</h3>
                <p className="text-sm text-[#292525]/75 leading-relaxed">{rev.comment}</p>
                <p className="text-xs text-[#292525]/55 pt-1">
                  {rev.authorName} · {rev.city} · Verified Client
                </p>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Related Products */}
      {related.length > 0 && (
        <section className="mt-16 pt-12 border-t border-[#292525]/10">
          <h2 className="font-display text-3xl font-semibold text-[#292525] mb-8">
            You May Also Adore
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {related.map((p) => (
              <ProductCard key={p.id} product={p} />
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
