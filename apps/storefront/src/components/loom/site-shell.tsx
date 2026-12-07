import { Suspense } from "react"
import { getCustomer } from "@/lib/auth"
import { getContent, getSiteIcons, getSiteNavigation } from "@/lib/data"
import { getShipTo } from "@/lib/region"
import { Shell, type ShellProps } from "./shell"

async function shellBase(): Promise<Omit<ShellProps, "shipTo" | "signedIn">> {
  const [nav, icons, home] = await Promise.all([getSiteNavigation(), getSiteIcons(), getContent("home").catch(() => [])])
  const news = home.find((b) => b.section === "newsletter")
  return {
    logo: icons["brand.logo"] ?? null,
    menu: { shop_label: nav.menu.categories_label, links: [...nav.menu.about_links, ...nav.menu.extra_links] },
    footer: { tagline: nav.footer.tagline, links: nav.footer.col2_links },
    newsletter: {
      title: news?.title || "News from the workshop",
      body: news?.body || "",
      button: news?.link_label || "Subscribe",
    },
  }
}

// The header box with the visitor's region and sign-in (read per request).
async function LiveShell() {
  const [base, shipTo, customer] = await Promise.all([shellBase(), getShipTo(), getCustomer()])
  return <Shell {...base} shipTo={shipTo} signedIn={!!customer} />
}

// Until the per-visitor parts arrive, the same header with the defaults (no layout change).
// On pages whose address isn't known when the site is built (a product, an article), it waits
// for the address too, so it has its own boundary.
async function StaticShell() {
  return (
    <Suspense fallback={null}>
      <Shell {...(await shellBase())} shipTo="in" signedIn={false} />
    </Suspense>
  )
}

// The floating header box, the menu, search and the bag, on every page.
export function SiteShell() {
  return (
    <Suspense fallback={<StaticShell />}>
      <LiveShell />
    </Suspense>
  )
}
