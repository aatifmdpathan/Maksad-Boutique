import React from 'react';
import { Footer } from './components/Footer.tsx';
import { StoreOverlays } from './components/Modals.tsx';
import { Navbar } from './components/Navbar.tsx';
import { StoreProvider, useStore } from './context/StoreContext.tsx';
import { AccountPage } from './pages/AccountPage.tsx';
import { AdminPage } from './pages/AdminPage.tsx';
import { AuthPage } from './pages/AuthPage.tsx';
import { CartPage } from './pages/CartPage.tsx';
import { CheckoutPage } from './pages/CheckoutPage.tsx';
import { HomePage } from './pages/HomePage.tsx';
import {
  AboutPage,
  ContactPage,
  PrivacyPolicyPage,
  ReturnPolicyPage,
} from './pages/InfoPages.tsx';
import { OrderConfirmationPage } from './pages/OrderConfirmationPage.tsx';
import { ProductDetailPage } from './pages/ProductDetailPage.tsx';
import { ShopPage } from './pages/ShopPage.tsx';

function AppRouter() {
  const { route } = useStore();

  if (route === '/admin') {
    return (
      <>
        <AdminPage />
        <StoreOverlays />
      </>
    );
  }

  let pageContent: React.ReactNode;
  if (route === '/' || route === '') {
    pageContent = <HomePage />;
  } else if (route === '/shop' || route === '/collections') {
    pageContent = <ShopPage />;
  } else if (route.startsWith('/product/')) {
    const slug = decodeURIComponent(route.replace('/product/', ''));
    pageContent = <ProductDetailPage slug={slug} />;
  } else if (route === '/cart') {
    pageContent = <CartPage />;
  } else if (route === '/checkout') {
    pageContent = <CheckoutPage />;
  } else if (route === '/order-confirmation') {
    pageContent = <OrderConfirmationPage />;
  } else if (route === '/login' || route === '/register') {
    pageContent = <AuthPage />;
  } else if (route === '/account') {
    pageContent = <AccountPage />;
  } else if (route === '/about') {
    pageContent = <AboutPage />;
  } else if (route === '/contact') {
    pageContent = <ContactPage />;
  } else if (route === '/privacy') {
    pageContent = <PrivacyPolicyPage />;
  } else if (route === '/returns') {
    pageContent = <ReturnPolicyPage />;
  } else {
    pageContent = <HomePage />;
  }

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF7F2] text-[#292525]">
      <Navbar />
      <div className="flex-1">{pageContent}</div>
      <Footer />
      <StoreOverlays />
    </div>
  );
}

export default function App() {
  return (
    <StoreProvider>
      <AppRouter />
    </StoreProvider>
  );
}
