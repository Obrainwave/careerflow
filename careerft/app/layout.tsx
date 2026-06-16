import { Suspense } from 'react';
import AnalyticsTracker from '@/app/components/AnalyticsTracker';
import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";

import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL("https://zuqolab.com"),
  title: "CareerFlow - Jobs & Remote Opportunities, Resumes, Travel & Career Insights",
  description: "Discover high-paying remote jobs, resume tools, travel work opportunities, and expert career insights to help you get hired faster and grow globally.",
  alternates: {
    canonical: "/",
  },
  openGraph: {
    title: "CareerFlow - Jobs & Remote Opportunities, Resumes, Travel & Career Insights",
    description: "Discover high-paying remote jobs, resume tools, travel work opportunities, and expert career insights to help you get hired faster and grow globally.",
    url: "https://zuqolab.com",
    siteName: "CareerFlow",
    images: ["/og-image.jpg"],
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "CareerFlow - Jobs & Remote Opportunities, Resumes, Travel & Career Insights",
    description: "Discover high-paying remote jobs, resume tools, travel work opportunities, and expert career insights.",
    images: ["/og-image.jpg"],
  },
};

import { WebVitalsReporter } from "./components/WebVitalsReporter";
// import { ExitIntentModal } from "./components/ExitIntentModal";
import { ToastProvider } from "./components/ToastProvider";
import CookieConsent from "./components/CookieConsent";

import Script from 'next/script';

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <head>
      </head>
      <body className="min-h-full flex flex-col">
        {/* Google AdSense Lazy Load */}
        {/* <Script
          id="adsense-script"
          strategy="lazyOnload"
          src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-XXXXXXXXXXXXXXXX"
          crossOrigin="anonymous"
        /> */}
        <Suspense fallback={null}>
          <AnalyticsTracker />
        </Suspense>
        <ToastProvider />
        <WebVitalsReporter />
        {/* <ExitIntentModal /> */}
        {children}
        <CookieConsent />
      </body>
    </html>
  );
}
