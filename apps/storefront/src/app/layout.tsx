import { Suspense } from "react"
import { NativeBridge } from "@/components/native-bridge"
import type { Metadata } from "next"
import localFont from "next/font/local"
import "./globals.css"
import { ColoursProvider } from "@/components/colours-provider"
import { SiteArtProvider } from "@/components/site-art"
import { SamePageTop } from "@/components/same-page-top"
import { SITE_DESCRIPTION } from "@/lib/seo"
import { SignInDialog } from "@/components/account/sign-in-dialog"
import { getCustomer } from "@/lib/auth"
import { getCheckoutConfig } from "@/lib/checkout"
import { Tracking } from "@/components/tracking/tracking"
import { getColourPalette, getMarketingConfig, getSiteConfig, getSiteIcons } from "@/lib/data"
import { ListProvider } from "@/lib/list"
import { SITE_URL } from "@/lib/site"

// Sora (SIL Open Font License, src/fonts/Sora-OFL.txt): one variable file, weights 100–800,
// served from this site with the page so text never flashes in another font.
const sora = localFont({
  src: "../fonts/sora-variable.woff2",
  weight: "100 800",
  display: "swap",
  variable: "--font-sora",
  fallback: ["ui-sans-serif", "system-ui", "sans-serif"],
})

const DESCRIPTION = SITE_DESCRIPTION

export async function generateMetadata(): Promise<Metadata> {
  const config = await getSiteConfig()
  const description = config.default_description.trim() || DESCRIPTION
  return {
    ...BASE_METADATA,
    description,
    openGraph: { ...BASE_METADATA.openGraph, description },
    ...(config.google_verification ? { verification: { google: config.google_verification } } : {}),
  }
}

const BASE_METADATA: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "The Loom Project | Premium chess sets, boards & tournaments", template: "%s | The Loom Project" },
  description: DESCRIPTION,
  openGraph: {
    type: "website",
    siteName: "The Loom Project",
    title: "The Loom Project | Premium chess sets, boards & tournaments",
    description: DESCRIPTION,
    locale: "en_IN",
  },
}

// The sign-in pop-up, only for visitors who aren't signed in.
async function SignInSlot() {
  const customer = await getCustomer()
  if (customer) return null
  const config = await getCheckoutConfig()
  return <SignInDialog google={config.google} />
}

const APP_MODE_SCRIPT = `try{var s=sessionStorage,n=navigator.userAgent.indexOf('LoomApp')>-1,c=document.cookie.indexOf('loom_app=1')>-1,app=n||location.search.indexOf('source=app')>-1||document.referrer.indexOf('android-app://')===0||matchMedia('(display-mode: standalone),(display-mode: fullscreen)').matches||s.getItem('loom_app')==='1';if(app){s.setItem('loom_app','1');if(!c)document.cookie='loom_app=1; path=/; max-age=31536000; samesite=lax'+(location.protocol==='https:'?'; secure':'');var h=document.documentElement;h.setAttribute('data-app','');if(!n&&!s.getItem('loom_started')){s.setItem('loom_started','1');h.setAttribute('data-start','');var done=function(){var e=document.getElementById('loom-start');if(e)e.className='out';setTimeout(function(){h.removeAttribute('data-start')},400)};addEventListener('load',function(){setTimeout(done,Math.max(0,900-performance.now()))});setTimeout(done,6000)}if(!n&&'serviceWorker' in navigator)addEventListener('load',function(){navigator.serviceWorker.register('/sw.js').catch(function(){})})}else if(c){document.cookie='loom_app=; path=/; max-age=0'}}catch(e){}`

export default async function RootLayout({ children }: LayoutProps<"/">) {
  const [palette, marketing, icons] = await Promise.all([getColourPalette(), getMarketingConfig(), getSiteIcons()])
  return (
    <html lang="en-IN" className={`antialiased ${sora.variable}`} suppressHydrationWarning>
      <head>
        {/* In the Android app (its user agent says LoomApp; or the site installed as an app): mark the page so it looks and
            behaves like an app (globals.css: no shop chrome, no pull-to-refresh or tap flashes,
            dark sign-in and checkout) and add the service worker for the offline page. Chrome
            shares cookies with the app, so in an ordinary Chrome tab the app cookie is dropped. */}
        <script dangerouslySetInnerHTML={{ __html: APP_MODE_SCRIPT }} />
      </head>
      <body className="flex min-h-screen flex-col">
        {/* The app's start screen: the same logo as Android's splash, held until the first page
            has loaded, then faded (once per launch; app only). Hides the browser's first load. */}
        <div id="loom-start" aria-hidden="true">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/app/start-logo.webp" width={96} height={110} alt="" fetchPriority="high" />
          <p>The Loom Project</p>
          <span />
        </div>
        <ColoursProvider palette={palette}>
        <SiteArtProvider icons={icons}>
        <ListProvider>
          {children}
        </ListProvider>
        </SiteArtProvider>
        </ColoursProvider>
        <SamePageTop />
        <Suspense fallback={null}>
          <NativeBridge />
        </Suspense>
        <Suspense fallback={null}>
          <SignInSlot />
        </Suspense>
        <Suspense fallback={null}>
          <Tracking config={marketing} />
        </Suspense>
      </body>
    </html>
  )
}
