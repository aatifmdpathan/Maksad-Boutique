import React, { useState } from 'react';
import { ArrowRight, Check, Instagram, Mail, MapPin, Phone } from 'lucide-react';
import { useStore } from '../context/StoreContext.tsx';
import { safeJson, withBase } from '../utils/format.ts';

export function Footer() {
  const { navigate, showToast } = useStore();
  const [email, setEmail] = useState('');
  const [subscribed, setSubscribed] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubscribe(e: React.FormEvent) {
    e.preventDefault();
    if (!email.trim()) return;
    setSubmitting(true);
    try {
      const res = await fetch(withBase('/api/newsletter'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email }),
      });
      if (res.ok) {
        setSubscribed(true);
        setEmail('');
        showToast('Welcome to the Maksad Private Preview list.');
      } else {
        const data = await safeJson<{ error?: string }>(res);
        showToast(data?.error || 'Unable to subscribe right now.', 'error');
      }
    } catch {
      showToast('Unable to subscribe right now.', 'error');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <footer className="bg-[#292525] text-[#FAF7F2] pt-16 pb-10 border-t border-[#D4AF75]/20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10 pb-12 border-b border-white/10">
          {/* Brand Column */}
          <div className="lg:col-span-4 space-y-4">
            <h2 className="font-display text-3xl font-semibold text-white tracking-tight">
              Maksad Boutique
            </h2>
            <p className="text-sm text-[#FAF7F2]/75 leading-relaxed max-w-sm">
              Timeless Pakistani women’s couture crafted from pure raw silk, Swiss voile lawn,
              crinkle chiffon, and hand-guided zardozi embroidery.
            </p>
            <div className="space-y-2 pt-2 text-xs text-[#FAF7F2]/70">
              <div className="flex items-center gap-2">
                <MapPin className="w-3.5 h-3.5 text-[#D4AF75] shrink-0" />
                <span>Flagship Atelier: 42 Linking Road, Bandra West, Mumbai · Lahore Heritage Studio</span>
              </div>
              <div className="flex items-center gap-2">
                <Phone className="w-3.5 h-3.5 text-[#D4AF75] shrink-0" />
                <span>Concierge: +91 98201 44500 (Mon–Sat, 10 AM – 7 PM IST)</span>
              </div>
              <div className="flex items-center gap-2">
                <Mail className="w-3.5 h-3.5 text-[#D4AF75] shrink-0" />
                <span>concierge@maksadboutique.com</span>
              </div>
            </div>
          </div>

          {/* Collections */}
          <div className="lg:col-span-2 space-y-3">
            <h3 className="text-xs font-semibold tracking-wider uppercase text-[#D4AF75]">
              Collections
            </h3>
            <ul className="space-y-2 text-sm text-[#FAF7F2]/75">
              <li>
                <button
                  type="button"
                  onClick={() => navigate('/shop', { category: 'Pakistani 3-Piece Suits' })}
                  className="hover:text-white transition-colors"
                >
                  Pakistani 3-Piece Suits
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('/shop', { category: 'Lawn Collection' })}
                  className="hover:text-white transition-colors"
                >
                  Lawn Collection
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('/shop', { category: 'Chiffon Collection' })}
                  className="hover:text-white transition-colors"
                >
                  Chiffon Collection
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('/shop', { category: 'Festive Wear' })}
                  className="hover:text-white transition-colors"
                >
                  Festive & Bridal Pret
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('/shop', { category: 'Luxury Pret' })}
                  className="hover:text-white transition-colors"
                >
                  Luxury Pret
                </button>
              </li>
            </ul>
          </div>

          {/* House & Policies */}
          <div className="lg:col-span-2 space-y-3">
            <h3 className="text-xs font-semibold tracking-wider uppercase text-[#D4AF75]">
              Client Care
            </h3>
            <ul className="space-y-2 text-sm text-[#FAF7F2]/75">
              <li>
                <button
                  type="button"
                  onClick={() => navigate('/about')}
                  className="hover:text-white transition-colors"
                >
                  About Maksad
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('/contact')}
                  className="hover:text-white transition-colors"
                >
                  Contact Concierge
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('/returns')}
                  className="hover:text-white transition-colors"
                >
                  Return & Exchange Policy
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('/privacy')}
                  className="hover:text-white transition-colors"
                >
                  Privacy Policy
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => navigate('/admin')}
                  className="hover:text-[#D4AF75] transition-colors"
                >
                  Atelier Admin Portal
                </button>
              </li>
            </ul>
          </div>

          {/* Newsletter */}
          <div className="lg:col-span-4 space-y-3">
            <h3 className="text-xs font-semibold tracking-wider uppercase text-[#D4AF75]">
              Private Collection Previews
            </h3>
            <p className="text-sm text-[#FAF7F2]/75">
              Receive early access to seasonal lawn drops, Eid festive edits, and private trunk shows.
            </p>
            <form onSubmit={handleSubscribe} className="flex gap-2 pt-1">
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Your email address"
                required
                className="flex-1 min-w-0 bg-white/10 border border-white/15 rounded-lg px-3.5 py-2.5 text-sm text-white placeholder:text-white/45 focus:outline-none focus:border-[#D4AF75]"
              />
              <button
                type="submit"
                disabled={submitting || subscribed}
                className="px-4 py-2.5 rounded-lg bg-[#D4AF75] text-[#292525] font-medium text-sm hover:bg-[#e3c28d] transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 disabled:opacity-60"
              >
                {subscribed ? (
                  <>
                    <Check className="w-4 h-4" />
                    Joined
                  </>
                ) : (
                  <>
                    Join
                    <ArrowRight className="w-4 h-4" />
                  </>
                )}
              </button>
            </form>
            <div className="flex items-center gap-4 pt-3 text-xs text-[#FAF7F2]/60">
              <a
                href="#lookbook"
                onClick={(e) => {
                  e.preventDefault();
                  navigate('/shop');
                }}
                className="inline-flex items-center gap-1.5 hover:text-[#D4AF75] transition-colors"
              >
                <Instagram className="w-3.5 h-3.5" />
                @maksadboutique
              </a>
              <span>·</span>
              <span>100% Authentic Craftsmanship</span>
            </div>
          </div>
        </div>

        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#FAF7F2]/55">
          <p>© {new Date().getFullYear()} Maksad Boutique. All rights reserved.</p>
          <div className="flex items-center gap-4">
            <span>Cash on Delivery</span>
            <span>·</span>
            <span>UPI & Razorpay Secured</span>
            <span>·</span>
            <span>Insured Pan-India & Global Shipping</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
