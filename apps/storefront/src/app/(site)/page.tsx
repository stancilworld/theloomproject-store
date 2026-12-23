import type { Metadata } from "next"
import { Suspense } from "react"
import { Footer } from "@/components/loom/footer"
import { HomeViews } from "@/components/loom/home-views"
import { gridProducts } from "@/lib/catalogue"
import { getProductCards, getSiteNavigation, getStudioMap } from "@/lib/data"
import { currencyOf, getShipTo } from "@/lib/region"
import { seoMetadata } from "@/lib/seo"
import { BRAND } from "@/lib/site"

export async function generateMetadata(): Promise<Metadata> {
  return seoMetadata({ path: "/", title: `${BRAND} | Woven furniture, made by hand`, absoluteTitle: true })
}

async function Home() {
  const currency = currencyOf(await getShipTo())
  const [cards, studio, nav] = await Promise.all([getProductCards(currency), getStudioMap(), getSiteNavigation()])
  return <HomeViews grid={gridProducts(cards, studio)} footer={<Footer nav={nav} />} />
}

export default function HomePage() {
  return (
    <Suspense fallback={<div className="h-svh" />}>
      <Home />
    </Suspense>
  )
}
