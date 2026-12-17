import React, { useState } from 'react';
import { CheckCircle2, Mail, MapPin, Phone } from 'lucide-react';
import { useStore } from '../context/StoreContext.tsx';
import { safeImageSrc, safeJson, withBase } from '../utils/format.ts';

export function AboutPage() {
  const { navigate } = useStore();
  return (
    <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16 space-y-12">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
        <div className="lg:col-span-6 space-y-5">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#641C32]">
            Our Heritage
          </p>
          <h1 className="font-display text-4xl sm:text-5xl font-semibold text-[#292525]">
            A Celebration of Pakistani Textile Artistry
          </h1>
          <p className="text-sm sm:text-base text-[#292525]/80 leading-relaxed">
            Founded with a devotion to South Asian craftsmanship, Maksad Boutique bridges
            generations of Lahore’s hand-embroidery ateliers with the wardrobe of the modern woman.
            From airy Swiss-voile lawn suits tailored for sunlit afternoons to deep burgundy raw
            silk adorned with zardozi and tilla, every garment honors slow, intentional artistry.
          </p>
          <p className="text-sm sm:text-base text-[#292525]/80 leading-relaxed">
            We collaborate directly with master karigars, ensuring ethical wages, pure natural
            fibers, and bespoke tailoring standards across every 2-piece and 3-piece ensemble.
          </p>
          <button
            type="button"
            onClick={() => navigate('/shop')}
            className="px-6 py-3 rounded-xl bg-[#641C32] text-white text-sm font-semibold hover:bg-[#4A1324]"
          >
            Explore Our Collections
          </button>
        </div>

        <div className="lg:col-span-6 rounded-2xl overflow-hidden aspect-[4/3] bg-[#F2ECE3]">
          <img
            src={safeImageSrc('/src/assets/images/atelier_craft_zardozi_1797037252141.jpg')}
            alt="Hand embroidery frame inside Maksad Boutique atelier"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
        </div>
      </div>
    </main>
  );
}

export function ContactPage() {
  const { showToast } = useStore();
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [sent, setSent] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    try {
      const res = await fetch(withBase('/api/contact'), {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, phone, subject, message }),
      });
      if (res.ok) {
        setSent(true);
        setName('');
        setEmail('');
        setPhone('');
        setSubject('');
        setMessage('');
        showToast('Your message has been received by our concierge.');
      } else {
        const err = await safeJson<{ error?: string }>(res);
        showToast(err?.error || 'Unable to send message right now.', 'error');
      }
    } catch {
      showToast('Unable to send message right now.', 'error');
    }
  }

  return (
    <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10">
        <div className="lg:col-span-5 space-y-6">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#641C32]">
            Client Concierge
          </p>
          <h1 className="font-display text-4xl font-semibold text-[#292525]">
            Get in Touch With Maksad Boutique
          </h1>
          <p className="text-sm text-[#292525]/75 leading-relaxed">
            Whether you need custom tailoring advice, bridal trousseau consultations, or order
            assistance, our stylists respond within 4 business hours.
          </p>
          <div className="space-y-4 pt-2 text-sm">
            <div className="flex items-start gap-3">
              <MapPin className="w-5 h-5 text-[#641C32] shrink-0 mt-0.5" />
              <span>42 Linking Road, Bandra West, Mumbai 400050</span>
            </div>
            <div className="flex items-start gap-3">
              <Phone className="w-5 h-5 text-[#641C32] shrink-0 mt-0.5" />
              <span>+91 98201 44500 (WhatsApp & Phone Support)</span>
            </div>
            <div className="flex items-start gap-3">
              <Mail className="w-5 h-5 text-[#641C32] shrink-0 mt-0.5" />
              <span>concierge@maksadboutique.com</span>
            </div>
          </div>
        </div>

        <div className="lg:col-span-7 bg-white rounded-2xl p-6 sm:p-8 border border-[#292525]/10">
          {sent ? (
            <div className="py-12 text-center space-y-3">
              <CheckCircle2 className="w-10 h-10 text-[#641C32] mx-auto" />
              <h2 className="font-display text-3xl font-semibold">Message Received</h2>
              <p className="text-sm text-[#292525]/70">
                Thank you for writing to Maksad Boutique. A dedicated stylist will reply shortly.
              </p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Full Name *"
                  className="px-3.5 py-2.5 rounded-xl border border-[#292525]/20 text-sm"
                />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="Email Address *"
                  className="px-3.5 py-2.5 rounded-xl border border-[#292525]/20 text-sm"
                />
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="Phone / WhatsApp (Optional)"
                  className="px-3.5 py-2.5 rounded-xl border border-[#292525]/20 text-sm"
                />
                <input
                  type="text"
                  required
                  value={subject}
                  onChange={(e) => setSubject(e.target.value)}
                  placeholder="Subject *"
                  className="px-3.5 py-2.5 rounded-xl border border-[#292525]/20 text-sm"
                />
              </div>
              <textarea
                required
                rows={4}
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="How may our atelier assist you?"
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#292525]/20 text-sm"
              />
              <button
                type="submit"
                className="px-7 py-3.5 rounded-xl bg-[#641C32] text-white text-sm font-semibold hover:bg-[#4A1324]"
              >
                Send Message
              </button>
            </form>
          )}
        </div>
      </div>
    </main>
  );
}

export function PrivacyPolicyPage() {
  return (
    <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16 space-y-6">
      <h1 className="font-display text-4xl font-semibold text-[#292525]">Privacy Policy</h1>
      <div className="bg-white rounded-2xl p-8 border border-[#292525]/10 space-y-4 text-sm text-[#292525]/80 leading-relaxed">
        <p>
          Maksad Boutique respects your privacy and handles personal information strictly to fulfill
          your couture orders, coordinate courier delivery, and deliver requested stylist support.
        </p>
        <h2 className="font-display text-2xl font-semibold text-[#292525] pt-2">
          Information We Collect
        </h2>
        <p>
          When placing an order or registering an account, we collect your name, email address,
          delivery phone number, and shipping address. Payment card credentials are never stored on
          our servers and are tokenized directly through encrypted payment gateway sessions.
        </p>
        <h2 className="font-display text-2xl font-semibold text-[#292525] pt-2">
          Data Security & Retention
        </h2>
        <p>
          Account passwords are encrypted with salted cryptographic hashing, and order details are
          accessible exclusively to you and authorized Maksad fulfillment personnel.
        </p>
      </div>
    </main>
  );
}

export function ReturnPolicyPage() {
  return (
    <main className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 lg:py-16 space-y-6">
      <h1 className="font-display text-4xl font-semibold text-[#292525]">
        Return & Exchange Policy
      </h1>
      <div className="bg-white rounded-2xl p-8 border border-[#292525]/10 space-y-4 text-sm text-[#292525]/80 leading-relaxed">
        <p>
          We want every Maksad Boutique ensemble to fit and delight you effortlessly. Eligible
          ready-to-wear suits may be exchanged for another size or store credit within{' '}
          <strong>7 days of delivery</strong>.
        </p>
        <h2 className="font-display text-2xl font-semibold text-[#292525] pt-2">
          Eligibility Conditions
        </h2>
        <ul className="list-disc pl-5 space-y-1.5">
          <li>Garments must be unworn, unwashed, and unaltered with original hangtags attached.</li>
          <li>Dupattas, trousers, and inner slips included in 3-piece sets must be returned intact.</li>
          <li>Custom-stitched bridal orders and final-sale items are eligible for alteration support only.</li>
        </ul>
        <h2 className="font-display text-2xl font-semibold text-[#292525] pt-2">
          Initiating an Exchange
        </h2>
        <p>
          Reach our client concierge at concierge@maksadboutique.com or WhatsApp +91 98201 44500 with
          your order number (e.g., MKS-1042) to schedule complimentary reverse pickup.
        </p>
      </div>
    </main>
  );
}
