import type { Metadata } from "next"
import { ExhibitionIndex } from "@/components/loom/exhibition-index"
import { Footer } from "@/components/loom/footer"
import { getExhibitions, getSiteNavigation } from "@/lib/data"
import { seoMetadata } from "@/lib/seo"

export const generateMetadata = (): Promise<Metadata> =>
  seoMetadata({ path: "/exhibitions", title: "Exhibitions", description: "Shows, open studios and pop-ups where The Loom Project's woven furniture has been on view." })

export default async function ExhibitionsPage() {
  const [exhibitions, nav] = await Promise.all([getExhibitions(), getSiteNavigation()])
  const rows = [...exhibitions]
    .sort((a, b) => (b.year ?? 0) - (a.year ?? 0))
    .map((e) => ({ handle: e.handle, title: e.title, place: [e.venue, e.city, e.country].filter(Boolean).join(", "), year: e.year, cover: e.cover_url ?? e.images?.[0]?.url ?? null }))
  return (
    <>
      <div className="px-[var(--edge)] pb-5 pt-[calc(var(--header-h)+var(--edge)*2+20px)] lg:pt-[calc(var(--header-h)+var(--edge)*2+36px)]">
        <h1 className="text-[44px] font-bold uppercase leading-[0.9] tracking-[-0.035em] lg:text-[72px]">Exhibitions</h1>
      </div>
      {rows.length ? (
        <ExhibitionIndex rows={rows} />
      ) : (
        <p className="border-t border-black px-[var(--edge)] py-12 text-[15px]">Exhibitions appear here once they are added in the admin, under Studio.</p>
      )}
      <Footer nav={nav} />
    </>
  )
}
