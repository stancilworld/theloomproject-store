import type { NextConfig } from "next"

const backend = new URL(process.env.MEDUSA_BACKEND_URL || "http://localhost:9000")
// The public API address (pictures uploaded in the admin are served from it).
const publicApi = process.env.NEXT_PUBLIC_MEDUSA_PUBLIC_URL ? new URL(process.env.NEXT_PUBLIC_MEDUSA_PUBLIC_URL) : null
const siteHost = new URL(process.env.NEXT_PUBLIC_SITE_URL || "https://theloomproject.in").hostname.replace(/^www\./, "")

// Who may show this site inside a frame: itself and the admin (the website preview). Nobody
// else can, so the shop can't be dressed up inside another site.
const framers = ["'self'", `https://*.${siteHost}`, backend.origin, ...(publicApi ? [publicApi.origin] : [])]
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
      { protocol: "https", hostname: siteHost },
      { protocol: "https", hostname: `*.${siteHost}` },
    ],
  },
  async headers() {
    return [{ source: "/:path*", headers: SECURITY_HEADERS }]
  },
  // Pages of the earlier site design, now part of others.
  async redirects() {
    return [
      { source: "/about", destination: "/history", permanent: true },
      { source: "/blog", destination: "/news", permanent: true },
      { source: "/blog/:handle", destination: "/news", permanent: false },
      { source: "/authors", destination: "/designers", permanent: true },
      { source: "/authors/:handle", destination: "/designers/:handle", permanent: true },
      { source: "/products", destination: "/shop", permanent: true },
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
