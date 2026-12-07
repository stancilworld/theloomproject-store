import type { Metadata } from "next"
import Link from "next/link"
import { Footer } from "@/components/loom/footer"
import { getDesigners, getSiteNavigation } from "@/lib/data"
import { seoMetadata } from "@/lib/seo"

export const generateMetadata = (): Promise<Metadata> =>
  seoMetadata({ path: "/designers", title: "Designers", description: "The studios, weavers and workshops who design and make The Loom Project's furniture." })

// Designers: a wall of portraits, edge to edge. In black and white until pointed at.
export default async function DesignersPage() {
  const [designers, nav] = await Promise.all([getDesigners(), getSiteNavigation()])
  return (
    <>
      <div className="px-[var(--edge)] pb-5 pt-[calc(var(--header-h)+var(--edge)*2+20px)] lg:pt-[calc(var(--header-h)+var(--edge)*2+36px)]">
        <h1 className="text-[44px] font-bold uppercase leading-[0.9] tracking-[-0.035em] lg:text-[72px]">Designers</h1>
        <p className="caps mt-3">
          {designers.length} {designers.length === 1 ? "studio" : "studios"} and makers
        </p>
      </div>
      {designers.length ? (
        <div className="lp-tiles border-t border-black">
          {designers.map((d, i) => (
            <Link
              key={d.handle}
              href={`/designers/${d.handle}`}
              className="lp-tile"
              data-mono=""
              data-cursor-title={d.name}
              data-cursor-sub={[d.role, d.location].filter(Boolean).join(" · ") || undefined}
              data-cursor-big=""
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {d.portrait_url && <img src={d.portrait_url} alt={d.name} loading={i < 4 ? "eager" : "lazy"} />}
              <span className="lp-tile-label">{d.name}</span>
            </Link>
          ))}
        </div>
      ) : (
        <p className="border-t border-black px-[var(--edge)] py-12 text-[15px]">Designers appear here once they are added in the admin, under Studio.</p>
      )}
      <Footer nav={nav} />
    </>
  )
}
