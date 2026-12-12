import type { Metadata } from "next"
import { Suspense } from "react"
import { Footer } from "@/components/loom/footer"
import { HomeViews } from "@/components/loom/home-views"
import { gridProducts, spaceItems } from "@/lib/catalogue"
import { getContent, getProductCards, getSiteIcons, getSiteNavigation, getStudioMap } from "@/lib/data"
import { currencyOf, getShipTo } from "@/lib/region"
import { seoMetadata } from "@/lib/seo"
import { BRAND } from "@/lib/site"

export async function generateMetadata(): Promise<Metadata> {
  return seoMetadata({ path: "/", title: `${BRAND} | Woven furniture, made by hand`, absoluteTitle: true })
}

async function Home() {
  const currency = currencyOf(await getShipTo())
  const [cards, studio, home, icons, nav] = await Promise.all([getProductCards(currency), getStudioMap(), getContent("home"), getSiteIcons(), getSiteNavigation()])
  const intro = home.find((b) => b.section === "intro")
  return (
    <HomeViews
      space={spaceItems(cards, studio)}
      grid={gridProducts(cards, studio)}
      logo={icons["brand.intro"] ?? icons["brand.logo"] ?? null}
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
