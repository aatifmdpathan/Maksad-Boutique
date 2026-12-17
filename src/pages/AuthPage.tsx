import React, { useState } from 'react';
import { ArrowRight, Lock } from 'lucide-react';
import { useStore } from '../context/StoreContext.tsx';
import type { CustomerAccount } from '../types.ts';
import { safeImageSrc, safeJson, withBase } from '../utils/format.ts';

export function AuthPage() {
  const { loginCustomer, navigate, showToast } = useStore();
  const [mode, setMode] = useState<'login' | 'register'>('login');

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      const endpoint = mode === 'login' ? '/api/auth/login' : '/api/auth/register';
      const payload =
        mode === 'login' ? { email, password } : { name, email, phone, password };

      const res = await fetch(withBase(endpoint), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await safeJson<{
        token?: string;
        customer?: CustomerAccount;
        error?: string;
      }>(res);
      if (!res.ok || !data?.token || !data?.customer) {
        setError(data?.error || 'Authentication service is unavailable on static hosting.');
        setSubmitting(false);
        return;
      }

      loginCustomer(data.token, data.customer);
      showToast(
        mode === 'login'
          ? `Welcome back, ${data.customer.name}`
          : `Welcome to Maksad Boutique, ${data.customer.name}`
      );
      navigate('/account');
    } catch {
      setError('Unable to reach server.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <main className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
      <div className="bg-white rounded-3xl overflow-hidden border border-[#292525]/10 grid grid-cols-1 md:grid-cols-2 shadow-sm">
        <div className="relative min-h-[260px] bg-[#641C32]">
          <img
            src={safeImageSrc('/src/assets/images/suit_blush_festive_1797037248625.jpg')}
            alt="Maksad Boutique Luxury Pret"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-transparent flex items-end p-8">
            <div className="text-white space-y-1">
              <p className="text-xs uppercase tracking-widest text-[#D4AF75]">Client Atelier</p>
              <h2 className="font-display text-3xl font-semibold">
                Your Personal Wardrobe & Order Archive
              </h2>
            </div>
          </div>
        </div>

        <div className="p-8 sm:p-10 space-y-6">
          <div className="flex gap-2 p-1 bg-[#FAF7F2] rounded-xl border border-[#292525]/10">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setError('');
              }}
              className={`flex-1 py-2 rounded-lg text-xs font-semibold transition-colors ${
                mode === 'login' ? 'bg-[#641C32] text-white' : 'text-[#292525]/70'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('register');
                setError('');
              }}
              className={`flex-1 py-2 rounded-lg text-xs font-semibold transition-colors ${
                mode === 'register' ? 'bg-[#641C32] text-white' : 'text-[#292525]/70'
              }`}
            >
              Create Account
            </button>
          </div>

          <div>
            <h1 className="font-display text-3xl font-semibold text-[#292525]">
              {mode === 'login' ? 'Welcome Back' : 'Join Maksad Boutique'}
            </h1>
            <p className="text-xs text-[#292525]/65 mt-1">
              {mode === 'login'
                ? 'Access your saved addresses, wishlist, and order tracking.'
                : 'Create your account for faster checkout and private collection access.'}
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'register' && (
              <>
                <div>
                  <label className="block text-xs font-semibold text-[#292525] mb-1">
                    Full Name
                  </label>
                  <input
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Ayesha Siddiqui"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#292525]/20 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-[#292525] mb-1">
                    Mobile Number
                  </label>
                  <input
                    type="tel"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="9820144500"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#292525]/20 text-sm"
                  />
                </div>
              </>
            )}

            <div>
              <label className="block text-xs font-semibold text-[#292525] mb-1">
                Email Address
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#292525]/20 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#292525] mb-1">
                Password
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Minimum 6 characters"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#292525]/20 text-sm"
              />
            </div>

            {error && (
              <p className="text-xs text-red-600 bg-red-50 border border-red-200 px-3 py-2 rounded-lg">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full py-3.5 rounded-xl bg-[#641C32] text-white text-sm font-semibold hover:bg-[#4A1324] inline-flex items-center justify-center gap-2"
            >
              <Lock className="w-4 h-4" />
              {submitting
                ? 'Please wait...'
                : mode === 'login'
                  ? 'Sign In'
                  : 'Create Account'}
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>
        </div>
      </div>
    </main>
  );
}
