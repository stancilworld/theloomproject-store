import type { NextConfig } from "next"

const backend = new URL(process.env.MEDUSA_BACKEND_URL || "http://localhost:9000")

// Who may show this site inside a frame: itself and the admin (the website preview). Nobody
// else can, so the shop can't be dressed up inside another site.
const framers = [
  "'self'",
  "https://*.theloomproject.in",
  backend.origin,
  ...(process.env.NEXT_PUBLIC_GAME_URL ? [new URL(process.env.NEXT_PUBLIC_GAME_URL).origin] : []),
]
const SECURITY_HEADERS = [
  // Browsers use HTTPS for this site for a year after a visit.
  { key: "Strict-Transport-Security", value: "max-age=31536000" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Content-Security-Policy", value: `frame-ancestors ${[...new Set(framers)].join(" ")}` },
]

const nextConfig: NextConfig = {
  // deploy/build.sh builds into a separate folder and swaps it in only when the build
  // succeeds, so a failed build never touches the running store.
  distDir: process.env.NEXT_DIST_DIR || ".next",
  cacheComponents: true,
  // Next.js upgrade reminders: only for security fixes (the default, set explicitly).
  experimental: { agentUpgrade: "security" },
  partialPrefetching: true,
  images: {
    // Local development serves uploads from localhost; production uses a public host.
    dangerouslyAllowLocalIP: backend.hostname === "localhost",
    remotePatterns: [
      {
        protocol: backend.protocol.replace(":", "") as "http" | "https",
        hostname: backend.hostname,
        port: backend.port,
        pathname: "/static/**",
      },
      { protocol: "https", hostname: "*.theloomproject.in" },
    ],
  },
  async headers() {
    return [{ source: "/:path*", headers: SECURITY_HEADERS }]
  },
  // News lives in the Play area.
  async redirects() {
    return [
      { source: "/news", destination: "/play/news", permanent: true },
      { source: "/news/:handle", destination: "/play/news/:handle", permanent: true },
    ]
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
}

export default nextConfig
