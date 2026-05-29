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
  title: "CareerFlow — Trending Jobs & Remote Opportunities",
  description: "Discover top-paying remote jobs, niche career opportunities, and expert insights on CareerFlow.",
};

import { WebVitalsReporter } from "./components/WebVitalsReporter";
import { ExitIntentModal } from "./components/ExitIntentModal";
import { ToastProvider } from "./components/ToastProvider";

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
        {/* Google AdSense Lazy Load */}
        <script
          async
          src="https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=ca-pub-XXXXXXXXXXXXXXXX"
          crossOrigin="anonymous"
        />
      </head>
      <body className="min-h-full flex flex-col">
        <Suspense fallback={null}>
          <AnalyticsTracker />
        </Suspense>
        <ToastProvider />
        <WebVitalsReporter />
        <ExitIntentModal />
        {children}
      </body>
    </html>
  );
}
