import type { Metadata } from "next"
import { Suspense } from "react"
import { Footer } from "@/components/loom/footer"
import { HomeViews } from "@/components/loom/home-views"
import { gridProducts } from "@/lib/catalogue"
import { getContent, getProductCards, getSiteNavigation, getStudioMap } from "@/lib/data"
import { currencyOf, getShipTo } from "@/lib/region"
import { seoMetadata } from "@/lib/seo"
import { BRAND } from "@/lib/site"

export async function generateMetadata(): Promise<Metadata> {
  return seoMetadata({ path: "/", title: `${BRAND} | Woven furniture, made by hand`, absoluteTitle: true })
}

async function Home() {
  const currency = currencyOf(await getShipTo())
  const [cards, studio, home, nav] = await Promise.all([getProductCards(currency), getStudioMap(), getContent("home"), getSiteNavigation()])
  const intro = home.find((b) => b.section === "intro")
  const grid = gridProducts(cards, studio)
  // The opening piece: the one chosen in the admin (Homepage → intro → link to a product), else
  // the first of the collection.
  const chosen = intro?.link_url?.match(/^\/products\/([^/?#]+)/)?.[1]
  const lead = grid.find((g) => g.handle === chosen) ?? grid[0]
  return (
    <HomeViews
      hero={lead ? { handle: lead.handle, title: lead.title, sub: lead.subtitle, price: lead.price, image: lead.images[0] } : null}
      grid={grid}
      intro={{ title: intro?.title ?? null, body: intro?.body ?? null }}
      footer={<Footer nav={nav} />}
    />
  )
}

export default function HomePage() {
  return (
    <Suspense fallback={<div className="h-svh" />}>
      <Home />
    </Suspense>
  )
}
