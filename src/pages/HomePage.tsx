import React, { useState } from 'react';
import { ArrowRight, ShieldCheck, Sparkles, Star, Truck } from 'lucide-react';
import { ProductCard } from '../components/ProductCard.tsx';
import { useStore } from '../context/StoreContext.tsx';
import { safeImageSrc } from '../utils/format.ts';

export function HomePage() {
  const { products, loadingProducts, navigate } = useStore();
  const [showcaseTab, setShowcaseTab] = useState<'new' | 'best' | 'featured'>('new');

  const showcasedProducts = products
    .filter((p) => {
      if (showcaseTab === 'new') return p.isNewArrival;
      if (showcaseTab === 'best') return p.isBestSeller;
      return p.isFeatured;
    })
    .slice(0, 4);

  const categoryCards = [
    {
      title: 'Pakistani 3-Piece Suits',
      subtitle: 'Heirloom Zardozi & Silk',
      image: '/src/assets/images/hero_pakistani_couture_1797037249404.jpg',
      category: 'Pakistani 3-Piece Suits',
    },
    {
      title: 'Lawn Collection',
      subtitle: 'Swiss Voile Chikankari',
      image: '/src/assets/images/suit_ivory_chikankari_1797037249382.jpg',
      category: 'Lawn Collection',
    },
    {
      title: 'Chiffon Collection',
      subtitle: 'Tilla & Crinkle Formals',
      image: '/src/assets/images/suit_emerald_chiffon_1797037248933.jpg',
      category: 'Chiffon Collection',
    },
    {
      title: 'Luxury Pret',
      subtitle: 'Contemporary Resham Silk',
      image: '/src/assets/images/suit_blush_festive_1797037248625.jpg',
      category: 'Luxury Pret',
    },
  ];

  const testimonials = [
    {
      name: 'Zainab Farooq',
      location: 'New Delhi · Mehr 3-Piece Raw Silk',
      quote:
        'The zardozi finishing and organza drape surpassed boutique pieces twice the price. Packaging arrived scented with subtle rose and ready to wear.',
    },
    {
      name: 'Mahira Qureshi',
      location: 'Hyderabad · Zoya Emerald Chiffon',
      quote:
        'Finally a Pakistani couture house with effortless Indian shipping and true-to-measure tailoring. Every stitch along the daman is impeccable.',
    },
    {
      name: 'Sana Merchant',
      location: 'Bengaluru · Noor Chikankari Lawn',
      quote:
        'So breathable yet refined for daytime dawats. Customer concierge helped me confirm sizing over WhatsApp in minutes.',
    },
  ];

  const galleryItems = [
    {
      image: '/src/assets/images/suit_ivory_chikankari_1797037249382.jpg',
      label: 'Noor Ivory Chikankari',
      slug: 'noor-ivory-chikankari-schiffli-lawn-suit',
    },
    {
      image: '/src/assets/images/suit_emerald_chiffon_1797037248933.jpg',
      label: 'Zoya Emerald Tilla',
      slug: 'zoya-emerald-tilla-chiffon-formal-suit',
    },
    {
      image: '/src/assets/images/suit_blush_festive_1797037248625.jpg',
      label: 'Gul Blush Resham',
      slug: 'gul-blush-resham-silk-luxury-pret',
    },
    {
      image: '/src/assets/images/suit_midnight_velvet_1797037248878.jpg',
      label: 'Shabnam Plum Velvet',
      slug: 'shabnam-plum-velvet-shawl-3-piece',
    },
  ];

  return (
    <main>
      {/* 1. LUXURY HERO BANNER */}
      <section className="relative min-h-[78vh] lg:min-h-[84vh] flex items-end lg:items-center overflow-hidden bg-[#292525]">
        <img
          src={safeImageSrc('/src/assets/images/festive_hero_banner_1797438285026.jpg')}
          alt="Luxury festive Pakistani 3-piece deep burgundy zardozi ensemble by Maksad Boutique in a candlelit heritage courtyard"
          referrerPolicy="no-referrer"
          className="absolute inset-0 w-full h-full object-cover object-[72%_20%] lg:object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/45 to-black/20 lg:bg-gradient-to-r lg:from-black/80 lg:via-black/45 lg:to-transparent" />

        <div className="relative z-10 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 py-16 lg:py-24">
          <div className="max-w-xl space-y-6">
            <p className="text-xs font-medium tracking-[0.22em] uppercase text-[#D4AF75]">
              Maksad Couture · Luxury Festive Collection
            </p>
            <h1 className="font-display text-4xl sm:text-5xl lg:text-[62px] font-semibold text-white leading-[1.08] tracking-tight">
              Elegance Woven Into Every Thread.
            </h1>
            <p className="text-base sm:text-lg text-[#FAF7F2]/85 leading-relaxed max-w-lg">
              Discover timeless Pakistani fashion, crafted for the modern woman.
            </p>
            <div className="flex flex-wrap items-center gap-4 pt-2">
              <button
                type="button"
                onClick={() => navigate('/shop')}
                className="px-7 py-3.5 rounded-xl bg-[#641C32] text-white text-sm font-medium hover:bg-[#4A1324] transition-colors inline-flex items-center gap-2 shadow-lg whitespace-nowrap"
              >
                Shop Now
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => navigate('/shop', { category: 'Pakistani 3-Piece Suits' })}
                className="px-7 py-3.5 rounded-xl bg-white/15 backdrop-blur-sm border border-white/35 text-white text-sm font-medium hover:bg-white/25 transition-colors whitespace-nowrap"
              >
                Explore Collection
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* TRUST STRIP */}
      <section className="bg-white border-b border-[#292525]/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 grid grid-cols-1 sm:grid-cols-3 gap-6 text-center sm:text-left">
          <div className="flex items-center justify-center sm:justify-start gap-3">
            <Sparkles className="w-5 h-5 text-[#641C32] shrink-0" />
            <div>
              <p className="text-sm font-semibold text-[#292525]">Artisanal Handwork</p>
              <p className="text-xs text-[#292525]/65">Authentic zardozi, chikankari & tilla</p>
            </div>
          </div>
          <div className="flex items-center justify-center sm:justify-start gap-3">
            <Truck className="w-5 h-5 text-[#641C32] shrink-0" />
            <div>
              <p className="text-sm font-semibold text-[#292525]">Express & COD Available</p>
              <p className="text-xs text-[#292525]/65">Complimentary standard shipping over ₹4,999</p>
            </div>
          </div>
          <div className="flex items-center justify-center sm:justify-start gap-3">
            <ShieldCheck className="w-5 h-5 text-[#641C32] shrink-0" />
            <div>
              <p className="text-sm font-semibold text-[#292525]">7-Day Easy Exchanges</p>
              <p className="text-xs text-[#292525]/65">Tailored support & verified secure checkout</p>
            </div>
          </div>
        </div>
      </section>

      {/* 2. SHOP BY CATEGORY */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-20">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#641C32]">
              Curated Edits
            </p>
            <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#292525] mt-1">
              Shop by Category
            </h2>
          </div>
          <button
            type="button"
            onClick={() => navigate('/shop')}
            className="text-sm font-medium text-[#641C32] hover:underline inline-flex items-center gap-1.5 self-start sm:self-auto"
          >
            View All 9 Collections
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {categoryCards.map((cat) => (
            <button
              key={cat.title}
              type="button"
              onClick={() => navigate('/shop', { category: cat.category })}
              className="group relative aspect-[3/4] rounded-2xl overflow-hidden text-left bg-[#292525] cursor-pointer"
            >
              <img
                src={safeImageSrc(cat.image)}
                alt={cat.title}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent" />
              <div className="absolute inset-x-5 bottom-5">
                <p className="text-[11px] uppercase tracking-wider text-[#D4AF75] font-medium">
                  {cat.subtitle}
                </p>
                <h3 className="font-display text-2xl font-semibold text-white mt-0.5">
                  {cat.title}
                </h3>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* 3. NEW ARRIVALS / BEST SELLERS / FEATURED SUITS */}
      <section className="bg-white py-16 lg:py-20 border-y border-[#292525]/8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-10">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#641C32]">
                Atelier Showcase
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#292525] mt-1">
                Signature Pakistani Suits
              </h2>
            </div>

            <div className="inline-flex items-center gap-1 p-1 bg-[#FAF7F2] rounded-xl border border-[#292525]/10 self-start">
              {(
                [
                  { id: 'new', label: 'New Arrivals' },
                  { id: 'best', label: 'Best Sellers' },
                  { id: 'featured', label: 'Featured Suits' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setShowcaseTab(tab.id)}
                  className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                    showcaseTab === tab.id
                      ? 'bg-[#641C32] text-white'
                      : 'text-[#292525]/70 hover:text-[#292525]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {loadingProducts ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {[0, 1, 2, 3].map((idx) => (
                <div
                  key={idx}
                  className="aspect-[3/4] rounded-xl bg-[#FAF7F2] animate-pulse"
                />
              ))}
            </div>
          ) : showcasedProducts.length === 0 ? (
            <div className="bg-[#FAF7F2] rounded-2xl p-10 text-center border border-[#292525]/10 space-y-3">
              <p className="font-display text-2xl text-[#292525]">
                No ensembles published yet
              </p>
              <p className="text-sm text-[#292525]/65">
                Add new Pakistani suits and collections from the Atelier Admin Portal.
              </p>
              <button
                type="button"
                onClick={() => navigate('/admin')}
                className="px-6 py-2.5 rounded-xl bg-[#641C32] text-white text-sm font-medium hover:bg-[#4A1324]"
              >
                Open Admin Portal
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {showcasedProducts.map((product) => (
                <ProductCard key={product.id} product={product} />
              ))}
            </div>
          )}

          <div className="mt-10 text-center">
            <button
              type="button"
              onClick={() => navigate('/shop')}
              className="px-7 py-3 rounded-xl border border-[#641C32] text-[#641C32] text-sm font-semibold hover:bg-[#641C32] hover:text-white transition-colors"
            >
              Browse Full Catalog ({products.length} Ensembles)
            </button>
          </div>
        </div>
      </section>

      {/* 4. CRAFTSMANSHIP & FESTIVE PROMOTIONAL SPLIT */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16 lg:py-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 rounded-2xl overflow-hidden bg-[#641C32] text-[#FAF7F2] items-stretch">
          <div className="lg:col-span-6 p-8 sm:p-12 lg:p-14 flex flex-col justify-center space-y-5">
            <p className="text-xs uppercase tracking-[0.22em] text-[#D4AF75] font-semibold">
              Festive Privilege · Limited Edition
            </p>
            <h2 className="font-display text-3xl sm:text-4xl lg:text-5xl font-semibold text-white leading-tight">
              Forty-Five Hours of Hand-Guided Zardozi
            </h2>
            <p className="text-sm sm:text-base text-[#FAF7F2]/85 leading-relaxed">
              Every heirloom piece is stitched in small batches using pure mulberry silk,
              crinkle chiffon, and combed Swiss lawn. Enjoy 20% off festive orders above
              ₹9,000 with code <span className="font-semibold text-[#D4AF75]">EID20</span>.
            </p>
            <div className="flex flex-wrap gap-3 pt-2">
              <button
                type="button"
                onClick={() => navigate('/shop', { category: 'Festive Wear' })}
                className="px-6 py-3 rounded-xl bg-[#D4AF75] text-[#292525] text-sm font-semibold hover:bg-[#e3c28d] transition-colors"
              >
                Shop Festive Wear
              </button>
              <button
                type="button"
                onClick={() => navigate('/about')}
                className="px-6 py-3 rounded-xl border border-white/30 text-white text-sm font-medium hover:bg-white/10 transition-colors"
              >
                Our Craft Story
              </button>
            </div>
          </div>
          <div className="lg:col-span-6 min-h-[320px]">
            <img
              src={safeImageSrc('/src/assets/images/atelier_craft_zardozi_1797037252141.jpg')}
              alt="Artisanal Pakistani zardozi hand embroidery on deep burgundy silk at Maksad Boutique"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
        </div>
      </section>

      {/* 5. TESTIMONIALS & EDITORIAL LOOKBOOK GALLERY */}
      <section className="bg-[#EAD6D5]/30 py-16 lg:py-20 border-t border-[#292525]/8">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-16">
          <div>
            <div className="text-center max-w-xl mx-auto mb-10">
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#641C32]">
                Client Voices
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-semibold text-[#292525] mt-1">
                Worn & Cherished Across Borders
              </h2>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {testimonials.map((t) => (
                <div
                  key={t.name}
                  className="bg-white p-6 rounded-2xl border border-[#292525]/8 flex flex-col justify-between gap-4"
                >
                  <div className="space-y-3">
                    <div className="flex items-center gap-1 text-[#D4AF75]">
                      {[0, 1, 2, 3, 4].map((star) => (
                        <Star key={star} className="w-4 h-4 fill-[#D4AF75]" />
                      ))}
                    </div>
                    <p className="text-sm text-[#292525]/80 leading-relaxed">“{t.quote}”</p>
                  </div>
                  <div className="pt-3 border-t border-[#292525]/8">
                    <p className="text-sm font-semibold text-[#292525]">{t.name}</p>
                    <p className="text-xs text-[#292525]/60">{t.location}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Instagram-Style Fashion Gallery */}
          <div id="lookbook">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-8">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#641C32]">
                  @maksadboutique
                </p>
                <h2 className="font-display text-3xl font-semibold text-[#292525] mt-1">
                  The Season Lookbook
                </h2>
              </div>
              <button
                type="button"
                onClick={() => navigate('/shop')}
                className="text-sm font-medium text-[#641C32] hover:underline self-start sm:self-auto"
              >
                Shop Featured Looks
              </button>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {galleryItems.map((item) => (
                <button
                  key={item.slug}
                  type="button"
                  onClick={() => navigate(`/product/${item.slug}`)}
                  className="group relative aspect-square rounded-xl overflow-hidden bg-[#F2ECE3] text-left cursor-pointer"
                >
                  <img
                    src={safeImageSrc(item.image)}
                    alt={item.label}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />
                  <div className="absolute inset-0 bg-black/0 group-hover:bg-black/40 transition-colors flex items-end p-4">
                    <span className="text-white text-xs font-medium opacity-0 group-hover:opacity-100 transition-opacity">
                      Shop {item.label} →
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
