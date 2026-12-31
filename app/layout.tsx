import type { Metadata } from "next";
import { GeistSans as geistSans } from "geist/font/sans";
import { GeistMono as geistMono } from "geist/font/mono";
import Script from "next/script";
import "./globals.css";
import { SessionProvider } from "./providers";
import MessagingDock from "@/components/MessagingDock";

export const metadata: Metadata = {
  title: "MXLinkin",
  description: "MXLinkin professional networking platform",
  icons: {
    icon: [
      { url: "/favicon.ico?v=2" },
      { url: "/icon.png?v=2", type: "image/png", sizes: "512x512" },
      { url: "/icons/icon-192.png?v=2", type: "image/png", sizes: "192x192" },
      { url: "/icons/icon-512.png?v=2", type: "image/png", sizes: "512x512" },
    ],
    apple: [{ url: "/apple-icon.png?v=2", sizes: "180x180", type: "image/png" }],
    shortcut: [{ url: "/favicon.ico?v=2" }],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <Script id="localhost-sw-reset" strategy="afterInteractive">
        {`
          (function () {
            if (typeof window === 'undefined') return;

            var isLocalhost =
              window.location.hostname === 'localhost' ||
              window.location.hostname === '127.0.0.1';

            if (!isLocalhost) return;

            var reloadFlag = '__mxlocalhost_sw_reset__';

            var clearLocalCaches = async function () {
              var hadRegistrations = false;
              var hadCaches = false;

              if ('serviceWorker' in navigator) {
                var registrations = await navigator.serviceWorker.getRegistrations();
                hadRegistrations = registrations.length > 0;
                await Promise.all(registrations.map(function (registration) {
                  return registration.unregister();
                }));
              }

              if ('caches' in window) {
                var cacheKeys = await caches.keys();
                hadCaches = cacheKeys.length > 0;
                await Promise.all(cacheKeys.map(function (cacheKey) {
                  return caches.delete(cacheKey);
                }));
              }

              if ((hadRegistrations || hadCaches) && !sessionStorage.getItem(reloadFlag)) {
                sessionStorage.setItem(reloadFlag, '1');
                window.location.reload();
                return;
              }

              sessionStorage.removeItem(reloadFlag);
            };

            clearLocalCaches().catch(function (error) {
              console.warn('Localhost service worker reset failed:', error);
            });
          })();
        `}
        </Script>
      </head>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased`}
      >
        <SessionProvider>
          {children}
          <MessagingDock />
        </SessionProvider>
      </body>
    </html>
  );
}
