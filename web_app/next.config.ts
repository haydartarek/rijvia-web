import type { NextConfig } from "next";
import path from "path";

const appOrigin = process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000";
const isHttpsDeployment = appOrigin.startsWith("https://");

const scriptSource =
  process.env.NODE_ENV === "production"
    ? "script-src 'self' 'unsafe-inline' https://www.googletagmanager.com"
    : "script-src 'self' 'unsafe-inline' 'unsafe-eval' https://www.googletagmanager.com";

const contentSecurityPolicy = [
  "default-src 'self'",
  "base-uri 'self'",
  "object-src 'none'",
  "frame-ancestors 'self'",
  "form-action 'self'",
  scriptSource,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https:",
  "font-src 'self' data:",
  "connect-src 'self' https://api.rijvia.be https://www.google-analytics.com https://region1.google-analytics.com https://analytics.google.com",
  "worker-src 'self' blob:",
  "frame-src 'self' https://www.youtube-nocookie.com",
  "manifest-src 'self'",
  "media-src 'self'",
  ...(isHttpsDeployment ? ["upgrade-insecure-requests"] : []),
].join("; ");

const nextConfig: NextConfig = {
  turbopack: {
    root: path.resolve(__dirname),
  },

  images: {
    formats: ["image/webp"],
    // The image optimizer fetches any host listed here, so keep the list to the
    // hosts the site really shows: YouTube thumbnails and our own domains.
    remotePatterns: [
      { protocol: "https", hostname: "i.ytimg.com" },
      { protocol: "https", hostname: "img.youtube.com" },
      { protocol: "https", hostname: "rijvia.be" },
      { protocol: "https", hostname: "www.rijvia.be" },
      { protocol: "https", hostname: "api.rijvia.be" },
    ],
  },

  compress: true,
  poweredByHeader: false,
  reactStrictMode: true,
  output: "standalone",

  async rewrites() {
    const backendBase =
      process.env.BACKEND_URL?.replace("/api", "") ?? "http://localhost:8890";
    const quizImageBase =
      process.env.QUIZ_IMAGE_ORIGIN?.replace(/\/+$/, "") || backendBase;
    return [
      {
        source: "/images/quiz/:path*",
        destination: `${quizImageBase}/images/quiz/:path*`,
      },
      {
        source: "/images/signs/:path*",
        destination: `${backendBase}/images/signs/:path*`,
      },
      {
        source: "/images/articles/:path*",
        destination: `${backendBase}/images/articles/:path*`,
      },
      {
        source: "/images/lessons/:path*",
        destination: `${backendBase}/images/lessons/:path*`,
      },
    ];
  },

  async headers() {
    return [
      {
        source: "/manifest.json",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=0, must-revalidate",
          },
        ],
      },
      {
        source: "/icons/:path*",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=604800, stale-while-revalidate=86400",
          },
        ],
      },
      {
        source: "/images/logo.png",
        headers: [
          {
            key: "Cache-Control",
            value: "public, max-age=604800, stale-while-revalidate=86400",
          },
        ],
      },
      {
        source: "/(.*)",
        headers: [
          { key: "X-DNS-Prefetch-Control", value: "on" },
          ...(isHttpsDeployment
            ? [
                {
                  key: "Strict-Transport-Security",
                  value: "max-age=63072000; includeSubDomains; preload",
                },
              ]
            : []),
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-XSS-Protection", value: "1; mode=block" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Content-Security-Policy", value: contentSecurityPolicy },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
