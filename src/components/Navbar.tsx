import React, { useState } from 'react';
import { Heart, Menu, Search, ShoppingBag, User, X } from 'lucide-react';
import { useStore } from '../context/StoreContext.tsx';

export function Navbar() {
  const {
    route,
    navigate,
    cartCount,
    wishlistIds,
    customer,
    setIsCartDrawerOpen,
    setIsSearchOpen,
  } = useStore();
  const [showAnnouncement, setShowAnnouncement] = useState(true);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navLinks = [
    { label: 'Home', path: '/', preset: undefined },
    { label: 'New Arrivals', path: '/shop', preset: { newOnly: true } },
    { label: 'Collections', path: '/shop', preset: {} },
    { label: 'Pakistani Suits', path: '/shop', preset: { category: 'Pakistani 3-Piece Suits' } },
    { label: 'Sale', path: '/shop', preset: { saleOnly: true } },
  ];

  return (
    <div className="sticky top-0 z-40">
      {showAnnouncement && (
        <div className="bg-[#641C32] text-[#FAF7F2] text-xs py-2 px-4 flex items-center justify-center relative">
          <p className="text-center tracking-wide pr-6 truncate">
            Complimentary Express Delivery Above ₹4,999 <span className="mx-2 text-[#D4AF75]">·</span> Use Code{' '}
            <span className="font-semibold text-[#D4AF75]">MAKSAD10</span> for 10% Off
          </p>
          <button
            type="button"
            onClick={() => setShowAnnouncement(false)}
            aria-label="Dismiss announcement"
            className="absolute right-3 p-1 text-[#FAF7F2]/80 hover:text-white transition-colors"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      <header className="bg-[#FAF7F2]/95 backdrop-blur-md border-b border-[#292525]/10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4 sm:gap-8">
          {/* Mobile menu toggle + Zone 1: Brand Wordmark */}
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen((v) => !v)}
              aria-label="Toggle navigation menu"
              className="lg:hidden p-2 -ml-2 text-[#292525] hover:text-[#641C32] transition-colors"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
            <button
              type="button"
              onClick={() => navigate('/')}
              className="font-display text-2xl sm:text-[26px] font-semibold tracking-tight text-[#641C32] whitespace-nowrap shrink-0 cursor-pointer"
            >
              Maksad Boutique
            </button>
          </div>

          {/* Zone 2: Clean single-line navigation links */}
          <nav className="hidden lg:flex items-center gap-7 text-sm font-medium text-[#292525]/85">
            {navLinks.map((link) => {
              const active =
                link.path === '/' ? route === '/' : route === link.path && link.label === 'Collections';
              return (
                <button
                  key={link.label}
                  type="button"
                  onClick={() => navigate(link.path, link.preset)}
                  className={`relative py-1 whitespace-nowrap shrink-0 cursor-pointer transition-colors hover:text-[#641C32] ${
                    active ? 'text-[#641C32] font-semibold' : ''
                  }`}
                >
                  {link.label}
                  <span
                    className={`absolute left-0 bottom-0 h-[1.5px] bg-[#641C32] transition-all duration-200 ${
                      active ? 'w-full' : 'w-0 group-hover:w-full'
                    }`}
                  />
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Functional action controls */}
          <div className="flex items-center gap-1 sm:gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setIsSearchOpen(true)}
              aria-label="Search boutique"
              className="p-2.5 text-[#292525] hover:text-[#641C32] transition-colors rounded-full hover:bg-[#EAD6D5]/40"
            >
              <Search className="w-[18px] h-[18px]" />
            </button>

            <button
              type="button"
              onClick={() => navigate(customer ? '/account' : '/login')}
              aria-label={customer ? 'My Account' : 'Sign In'}
              className="p-2.5 text-[#292525] hover:text-[#641C32] transition-colors rounded-full hover:bg-[#EAD6D5]/40 relative"
            >
              <User className="w-[18px] h-[18px]" />
              {customer && (
                <span className="sr-only">Signed in as {customer.name}</span>
              )}
            </button>

            <button
              type="button"
              onClick={() => navigate(customer ? '/account' : '/login')}
              aria-label="Wishlist"
              className="hidden sm:inline-flex p-2.5 text-[#292525] hover:text-[#641C32] transition-colors rounded-full hover:bg-[#EAD6D5]/40 relative"
            >
              <Heart className="w-[18px] h-[18px]" />
              {wishlistIds.length > 0 && (
                <span className="absolute top-1.5 right-1.5 min-w-[16px] h-4 px-1 rounded-full bg-[#D4AF75] text-[#292525] text-[10px] font-semibold flex items-center justify-center tabular-nums">
                  {wishlistIds.length}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setIsCartDrawerOpen(true)}
              aria-label="Open shopping bag"
              className="inline-flex items-center gap-2 pl-2.5 pr-3 py-2 text-sm font-medium text-[#292525] hover:text-[#641C32] transition-colors rounded-full hover:bg-[#EAD6D5]/40 relative whitespace-nowrap shrink-0"
            >
              <ShoppingBag className="w-[18px] h-[18px]" />
              <span className="tabular-nums text-xs font-semibold bg-[#641C32] text-white px-2 py-0.5 rounded-full">
                {cartCount}
              </span>
            </button>
          </div>
        </div>

        {/* Mobile navigation drawer */}
        {mobileMenuOpen && (
          <div className="lg:hidden bg-[#FAF7F2] border-t border-[#292525]/10 px-4 py-4 space-y-1">
            {navLinks.map((link) => (
              <button
                key={link.label}
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  navigate(link.path, link.preset);
                }}
                className="block w-full text-left py-2.5 px-3 rounded-lg text-sm font-medium text-[#292525] hover:bg-[#EAD6D5]/40 hover:text-[#641C32]"
              >
                {link.label}
              </button>
            ))}
            <div className="pt-2 mt-2 border-t border-[#292525]/10 flex items-center gap-3 px-3">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  navigate('/cart');
                }}
                className="text-xs font-medium text-[#641C32] underline"
              >
                View Cart ({cartCount})
              </button>
              <span className="text-[#292525]/30">·</span>
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  navigate(customer ? '/account' : '/login');
                }}
                className="text-xs font-medium text-[#292525]/80"
              >
                {customer ? 'My Account' : 'Sign In / Register'}
              </button>
            </div>
          </div>
        )}
      </header>
    </div>
  );
}
