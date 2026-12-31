import type { NextConfig } from "next";
import path from 'path';

const nextConfig: NextConfig = {
  agentRules: false,
  experimental: { agentUpgrade: false },
  distDir: process.env.MXLINKIN_QA_RUNTIME === '1'
    ? (process.env.NODE_ENV === 'production' ? '.next-qa-build' : '.next-qa')
    : '.next',
  serverExternalPackages: ['pdfkit', 'pdf-parse', 'tesseract.js', '@tesseract.js-data/eng'],
  outputFileTracingExcludes: {
    '/*': ['./.env*', './*.dump', './*.sql.gz', './QA_REPORTS/**', './.runtime/**'],
  },
  outputFileTracingIncludes: {
    '/api/resume/parse': [
      './node_modules/@tesseract.js-data/eng/4.0.0_best_int/eng.traineddata.gz',
      './node_modules/tesseract.js/src/**/*',
      './node_modules/tesseract.js-core/*.wasm.js',
      './node_modules/tesseract.js-core/*.wasm',
    ],
  },
  env: {
    DEMO_MODE: process.env.DEMO_MODE,
    NEXT_PUBLIC_DEMO_MODE: process.env.NEXT_PUBLIC_DEMO_MODE,
  },
  productionBrowserSourceMaps: true,
  // Image optimization security
  images: {
    unoptimized: true,
    // Allow local /uploads images with query strings (cache-busting ?v= after
    // profile photo/banner changes).
    localPatterns: [
      {
        pathname: '/uploads/**',
        // search omitted so any query string (?v=...) is allowed
      },
    ],
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'logo.clearbit.com',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'api.dicebear.com',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'i.pravatar.cc',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'images.unsplash.com',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'plus.unsplash.com',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'picsum.photos',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'fastly.picsum.photos',
        pathname: '/**',
      },
      {
        protocol: 'https',
        hostname: 'res.cloudinary.com',
        pathname: '/**',
      },
    ],
    dangerouslyAllowSVG: true,
    contentSecurityPolicy: "default-src 'self'; script-src 'none'; sandbox;",
  },
  
  // Production security headers
  async headers() {
    return [
      {
        source: '/:path*',
        headers: [
          {
            key: 'X-DNS-Prefetch-Control',
            value: 'on'
          },
          {
            key: 'Strict-Transport-Security',
            value: 'max-age=31536000; includeSubDomains; preload'
          },
          {
            key: 'X-Frame-Options',
            value: 'DENY'
          },
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff'
          },
          {
            key: 'X-XSS-Protection',
            value: '1; mode=block'
          },
          {
            key: 'Referrer-Policy',
            value: 'strict-origin-when-cross-origin'
          },
          {
            key: 'Permissions-Policy',
            value: 'geolocation=(), microphone=(), camera=(), payment=(), usb=()'
          }
        ]
      },
      {
        source: '/streams',
        headers: [
          {
            key: 'Permissions-Policy',
            value: 'geolocation=(), microphone=(self), camera=(self), payment=(), usb=()'
          }
        ]
      },
      {
        source: '/uploads/:path*',
        headers: [
          {
            // Uploaded profile/cover images must never be served stale;
            // clients cache-bust with ?v= after a new upload.
            key: 'Cache-Control',
            value: 'public, max-age=0, must-revalidate'
          }
        ]
      },
      {
        source: '/admin/:path*',
        headers: [
          {
            key: 'Cache-Control',
            value: 'no-store, must-revalidate'
          }
        ]
      },
      {
        source: '/api/:path*',
        headers: [
          {
            key: 'Cache-Control',
            value: 'no-store, must-revalidate'
          }
        ]
      }
    ]
  },
  
  // Redirect HTTP to HTTPS in production
  async redirects() {
    if (process.env.NODE_ENV === 'production') {
      return [
        {
          source: '/:path*',
          has: [
            {
              type: 'header',
              key: 'x-forwarded-proto',
              value: 'http',
            },
          ],
          destination: 'https://:host/:path*',
          permanent: true,
        },
      ]
    }
    return []
  },

  // Configure turbopack with explicit root
  turbopack: {
    root: path.resolve('./'),
  },
};

export default nextConfig;
