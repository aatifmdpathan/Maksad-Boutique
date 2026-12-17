import React, { useEffect, useMemo, useState } from 'react';
import { SlidersHorizontal, X } from 'lucide-react';
import { ProductCard } from '../components/ProductCard.tsx';
import { useStore } from '../context/StoreContext.tsx';
import type { ClothingSize, ProductCategory } from '../types.ts';

const CATEGORIES: ('All' | ProductCategory)[] = [
  'All',
  'Pakistani 3-Piece Suits',
  'Pakistani 2-Piece Suits',
  'Embroidered Suits',
  'Lawn Collection',
  'Chiffon Collection',
  'Festive Wear',
  'Casual Wear',
  'Party Wear',
  'Luxury Pret',
];

const SIZES: ClothingSize[] = ['XS', 'S', 'M', 'L', 'XL', 'XXL'];
const FABRICS = ['All', 'Raw Silk', 'Lawn', 'Chiffon', 'Velvet', 'Cotton'];
const COLORS = ['All', 'Deep Burgundy', 'Warm Ivory', 'Royal Emerald', 'Soft Blush', 'Plum Burgundy'];

export function ShopPage() {
  const { products, loadingProducts, shopPreset, setShopPreset } = useStore();

  const [selectedCategory, setSelectedCategory] = useState<string>(shopPreset.category || 'All');
  const [selectedSize, setSelectedSize] = useState<string>('');
  const [selectedColor, setSelectedColor] = useState<string>('All');
  const [selectedFabric, setSelectedFabric] = useState<string>('All');
  const [maxPrice, setMaxPrice] = useState<number>(25000);
  const [sortBy, setSortBy] = useState<'popular' | 'newest' | 'price_asc' | 'price_desc'>('popular');
  const [saleOnly, setSaleOnly] = useState<boolean>(Boolean(shopPreset.saleOnly));
  const [newOnly, setNewOnly] = useState<boolean>(Boolean(shopPreset.newOnly));
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);

  useEffect(() => {
    setSelectedCategory(shopPreset.category || 'All');
    setSaleOnly(Boolean(shopPreset.saleOnly));
    setNewOnly(Boolean(shopPreset.newOnly));
  }, [shopPreset]);

  const filteredProducts = useMemo(() => {
    let list = [...products];

    if (selectedCategory !== 'All') {
      list = list.filter(
        (p) => p.category === selectedCategory || p.tags.includes(selectedCategory)
      );
    }
    if (saleOnly) {
      list = list.filter((p) => p.discountPercent > 0);
    }
    if (newOnly) {
      list = list.filter((p) => p.isNewArrival);
    }
    if (selectedSize) {
      list = list.filter((p) => p.sizes.includes(selectedSize as ClothingSize));
    }
    if (selectedColor !== 'All') {
      list = list.filter((p) =>
        p.colors.some((c) => c.name.toLowerCase().includes(selectedColor.toLowerCase()))
      );
    }
    if (selectedFabric !== 'All') {
      list = list.filter((p) =>
        (p.fabric || '').toLowerCase().includes(selectedFabric.toLowerCase())
      );
    }
    list = list.filter((p) => p.price <= maxPrice);

    if (sortBy === 'newest') {
      list.sort((a, b) => (b.isNewArrival ? 1 : 0) - (a.isNewArrival ? 1 : 0));
    } else if (sortBy === 'price_asc') {
      list.sort((a, b) => a.price - b.price);
    } else if (sortBy === 'price_desc') {
      list.sort((a, b) => b.price - a.price);
    } else {
      list.sort((a, b) => b.reviewCount - a.reviewCount);
    }

    return list;
  }, [
    products,
    selectedCategory,
    saleOnly,
    newOnly,
    selectedSize,
    selectedColor,
    selectedFabric,
    maxPrice,
    sortBy,
  ]);

  function resetAllFilters() {
    setSelectedCategory('All');
    setSelectedSize('');
    setSelectedColor('All');
    setSelectedFabric('All');
    setMaxPrice(25000);
    setSaleOnly(false);
    setNewOnly(false);
    setShopPreset({});
  }

  const filterPanel = (
    <div className="space-y-6">
      {/* Category */}
      <div className="space-y-2.5">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-[#641C32]">
          Categories
        </h3>
        <div className="space-y-1">
          {CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`block w-full text-left px-3 py-1.5 rounded-lg text-sm transition-colors ${
                selectedCategory === cat
                  ? 'bg-[#641C32] text-white font-medium'
                  : 'text-[#292525]/80 hover:bg-[#EAD6D5]/40'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {/* Size */}
      <div className="space-y-2.5 pt-4 border-t border-[#292525]/10">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-[#641C32]">Size</h3>
        <div className="flex flex-wrap gap-2">
          {SIZES.map((sz) => (
            <button
              key={sz}
              type="button"
              onClick={() => setSelectedSize(selectedSize === sz ? '' : sz)}
              className={`min-w-[40px] h-9 px-2.5 rounded-lg text-xs font-semibold border transition-colors ${
                selectedSize === sz
                  ? 'bg-[#641C32] text-white border-[#641C32]'
                  : 'bg-white text-[#292525] border-[#292525]/15 hover:border-[#641C32]'
              }`}
            >
              {sz}
            </button>
          ))}
        </div>
      </div>

      {/* Fabric */}
      <div className="space-y-2.5 pt-4 border-t border-[#292525]/10">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-[#641C32]">Fabric</h3>
        <div className="flex flex-wrap gap-1.5">
          {FABRICS.map((fab) => (
            <button
              key={fab}
              type="button"
              onClick={() => setSelectedFabric(fab)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                selectedFabric === fab
                  ? 'bg-[#641C32] text-white border-[#641C32]'
                  : 'bg-white text-[#292525]/80 border-[#292525]/15'
              }`}
            >
              {fab}
            </button>
          ))}
        </div>
      </div>

      {/* Color */}
      <div className="space-y-2.5 pt-4 border-t border-[#292525]/10">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-[#641C32]">Color</h3>
        <select
          value={selectedColor}
          onChange={(e) => setSelectedColor(e.target.value)}
          className="w-full bg-white border border-[#292525]/15 rounded-lg px-3 py-2 text-sm text-[#292525]"
        >
          {COLORS.map((col) => (
            <option key={col} value={col}>
              {col}
            </option>
          ))}
        </select>
      </div>

      {/* Price Range */}
      <div className="space-y-2.5 pt-4 border-t border-[#292525]/10">
        <div className="flex items-center justify-between text-xs">
          <span className="font-semibold uppercase tracking-wider text-[#641C32]">Max Price</span>
          <span className="font-semibold tabular-nums">₹{maxPrice.toLocaleString('en-IN')}</span>
        </div>
        <input
          type="range"
          min={3000}
          max={25000}
          step={500}
          value={maxPrice}
          onChange={(e) => setMaxPrice(Number(e.target.value))}
          className="w-full accent-[#641C32]"
        />
      </div>

      <button
        type="button"
        onClick={resetAllFilters}
        className="w-full py-2.5 rounded-xl border border-[#292525]/20 text-xs font-semibold text-[#292525] hover:bg-white transition-colors"
      >
        Reset All Filters
      </button>
    </div>
  );

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-14">
      <div className="pb-8 border-b border-[#292525]/10 flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#641C32]">
            Maksad Boutique Collection
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#292525] mt-1">
            {saleOnly
              ? 'Seasonal Privilege Sale'
              : newOnly
                ? 'New Arrivals'
                : selectedCategory === 'All'
                  ? 'All Pakistani Collections'
                  : selectedCategory}
          </h1>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setMobileFiltersOpen(true)}
            className="lg:hidden inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#292525]/20 bg-white text-sm font-medium"
          >
            <SlidersHorizontal className="w-4 h-4" />
            Filters
          </button>

          <div className="flex items-center gap-2">
            <label htmlFor="sort-select" className="text-xs text-[#292525]/65 hidden sm:inline">
              Sort by
            </label>
            <select
              id="sort-select"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
              className="bg-white border border-[#292525]/15 rounded-xl px-3.5 py-2.5 text-sm text-[#292525] focus:outline-none focus:border-[#641C32]"
            >
              <option value="popular">Popularity</option>
              <option value="newest">Newest</option>
              <option value="price_asc">Price: Low to High</option>
              <option value="price_desc">Price: High to Low</option>
            </select>
          </div>
        </div>
      </div>

      {/* Quick Category Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto py-4 border-b border-[#292525]/8">
        {CATEGORIES.map((cat) => (
          <button
            key={cat}
            type="button"
            onClick={() => {
              setSelectedCategory(cat);
              setSaleOnly(false);
              setNewOnly(false);
            }}
            className={`px-4 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
              selectedCategory === cat && !saleOnly && !newOnly
                ? 'bg-[#641C32] text-white'
                : 'bg-white border border-[#292525]/12 text-[#292525]/80 hover:border-[#641C32]'
            }`}
          >
            {cat}
          </button>
        ))}
      </div>

      <div className="pt-8 grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Desktop Filter Sidebar */}
        <aside className="hidden lg:block lg:col-span-3">{filterPanel}</aside>

        {/* Product Grid */}
        <div className="lg:col-span-9">
          <div className="flex items-center justify-between mb-5 text-xs text-[#292525]/65">
            <span>Showing {filteredProducts.length} ensembles</span>
            {(selectedCategory !== 'All' ||
              selectedSize ||
              selectedColor !== 'All' ||
              selectedFabric !== 'All' ||
              saleOnly ||
              newOnly) && (
              <button
                type="button"
                onClick={resetAllFilters}
                className="text-[#641C32] font-medium underline"
              >
                Clear Active Filters
              </button>
            )}
          </div>

          {loadingProducts ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
              {[0, 1, 2, 3, 4, 5].map((i) => (
                <div key={i} className="aspect-[3/4] rounded-xl bg-white animate-pulse" />
              ))}
            </div>
          ) : filteredProducts.length === 0 ? (
            <div className="bg-white rounded-2xl p-12 text-center border border-[#292525]/10 space-y-3">
              <p className="font-display text-2xl text-[#292525]">
                No ensembles match your selected filters
              </p>
              <p className="text-sm text-[#292525]/65">
                Adjust your size, fabric, or price range to explore more Pakistani suits.
              </p>
              <button
                type="button"
                onClick={resetAllFilters}
                className="px-6 py-2.5 rounded-xl bg-[#641C32] text-white text-sm font-medium"
              >
                Show All Suits
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-6">
              {filteredProducts.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Mobile Filter Drawer */}
      {mobileFiltersOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/50 lg:hidden flex justify-start"
          onClick={() => setMobileFiltersOpen(false)}
        >
          <div
            className="w-80 max-w-full bg-[#FAF7F2] h-full p-6 overflow-y-auto"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-4 mb-4 border-b border-[#292525]/10">
              <h2 className="font-display text-2xl font-semibold">Refine Collection</h2>
              <button
                type="button"
                onClick={() => setMobileFiltersOpen(false)}
                aria-label="Close filters"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            {filterPanel}
          </div>
        </div>
      )}
    </main>
  );
}
