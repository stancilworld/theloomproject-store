import { Suspense } from "react"
import type { Metadata, Viewport } from "next"
import localFont from "next/font/local"
import "./globals.css"
import { SiteArtProvider } from "@/components/site-art"
import { SamePageTop } from "@/components/same-page-top"
import { SITE_DESCRIPTION, jsonLd } from "@/lib/seo"
import { SignInDialog } from "@/components/account/sign-in-dialog"
import { getCustomer } from "@/lib/auth"
import { getCheckoutConfig } from "@/lib/checkout"
import { Tracking } from "@/components/tracking/tracking"
import { getMarketingConfig, getSiteConfig, getSiteIcons, getSiteNavigation } from "@/lib/data"
import { ListProvider } from "@/lib/list"
import { BRAND, SITE_URL } from "@/lib/site"

// Jost (SIL Open Font License, src/fonts/Jost-OFL.txt): a geometric sans in one variable file,
// served from this site with the page so text never flashes in another font.
const jost = localFont({
  src: [
    { path: "../fonts/jost-variable.woff2", weight: "100 900", style: "normal" },
    { path: "../fonts/jost-variable-ext.woff2", weight: "100 900", style: "normal" },
  ],
  display: "swap",
  variable: "--font-jost",
  fallback: ["ui-sans-serif", "system-ui", "sans-serif"],
})
// Poppins for all text (SIL Open Font License, src/fonts/Poppins-OFL.txt). Jost above only
// sets the theloomproject wordmark, drawn like the logo.
const poppins = localFont({
  src: [
    { path: "../fonts/poppins-400.woff2", weight: "400", style: "normal" },
    { path: "../fonts/poppins-500.woff2", weight: "500", style: "normal" },
    { path: "../fonts/poppins-600.woff2", weight: "600", style: "normal" },
    { path: "../fonts/poppins-700.woff2", weight: "700", style: "normal" },
    { path: "../fonts/poppins-800.woff2", weight: "800", style: "normal" },
  ],
  display: "swap",
  variable: "--font-poppins",
  fallback: ["ui-sans-serif", "system-ui", "sans-serif"],
})

const TITLE = `${BRAND} | Woven furniture, made by hand`

const BASE_METADATA: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: TITLE, template: `%s | ${BRAND}` },
  description: SITE_DESCRIPTION,
  applicationName: BRAND,
  openGraph: {
    type: "website",
    siteName: BRAND,
    title: TITLE,
    description: SITE_DESCRIPTION,
    locale: "en_IN",
    images: [{ url: "/samples/og-default.webp", width: 1200, height: 630 }],
  },
  twitter: { card: "summary_large_image" },
  formatDetection: { telephone: false },
}

export const viewport: Viewport = {
  themeColor: "#ffffff",
  width: "device-width",
  initialScale: 1,
}

export async function generateMetadata(): Promise<Metadata> {
  const [config, icons] = await Promise.all([getSiteConfig(), getSiteIcons()])
  const description = config.default_description.trim() || SITE_DESCRIPTION
  const share = icons["share.default"]
  return {
    ...BASE_METADATA,
    description,
    openGraph: { ...BASE_METADATA.openGraph, description, ...(share ? { images: [{ url: share }] } : {}) },
    ...(config.google_verification ? { verification: { google: config.google_verification } } : {}),
  }
}

// The sign-in pop-up, only for visitors who aren't signed in.
async function SignInSlot() {
  const customer = await getCustomer()
  if (customer) return null
  const config = await getCheckoutConfig()
  return <SignInDialog google={config.google} />
}

// Who the store is, for Google (the knowledge panel and the search box).
async function OrganizationData() {
  const nav = await getSiteNavigation()
  const socials = Object.values(nav.footer.socials).filter((u) => /^https:\/\//.test(u))
  const data = [
    {
      "@context": "https://schema.org",
      "@type": "Organization",
      name: BRAND,
      url: SITE_URL,
      logo: `${SITE_URL}/icon.png`,
      ...(socials.length ? { sameAs: socials } : {}),
    },
    {
      "@context": "https://schema.org",
      "@type": "WebSite",
      name: BRAND,
      url: SITE_URL,
      potentialAction: { "@type": "SearchAction", target: `${SITE_URL}/shop?q={search_term_string}`, "query-input": "required name=search_term_string" },
    },
  ]
  return <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(data)} />
}

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const [marketing, icons] = await Promise.all([getMarketingConfig(), getSiteIcons()])
  return (
    <html lang="en-IN" className={`antialiased ${jost.variable} ${poppins.variable}`} suppressHydrationWarning>
      <body className="min-h-screen">
        <SiteArtProvider icons={icons}>
          <ListProvider>{children}</ListProvider>
        </SiteArtProvider>
        <SamePageTop />
        <Suspense fallback={null}>
          <SignInSlot />
        </Suspense>
        <Suspense fallback={null}>
          <Tracking config={marketing} />
        </Suspense>
        <Suspense fallback={null}>
          <OrganizationData />
        </Suspense>
      </body>
    </html>
  )
}
