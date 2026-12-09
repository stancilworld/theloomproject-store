import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { Suspense } from "react"
import { BackButton } from "@/components/loom/back-button"
import { Gallery } from "@/components/loom/gallery"
import { ProductGrid } from "@/components/loom/product-grid"
import { RichText } from "@/components/rich-text"
import { gridProducts } from "@/lib/catalogue"
import { getExhibition, getProductCards, getStudioMap } from "@/lib/data"
import { excerpt } from "@/lib/page-body"
import { currencyOf, getShipTo } from "@/lib/region"
import { jsonLd, seoMetadata } from "@/lib/seo"
import { BRAND, SITE_URL } from "@/lib/site"

const day = (iso: string) => new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" })

export async function generateMetadata({ params }: PageProps<"/exhibitions/[handle]">): Promise<Metadata> {
  const { handle } = await params
  const e = await getExhibition(handle)
  if (!e) return { title: "Not found", robots: { index: false } }
  return seoMetadata({
    path: `/exhibitions/${e.handle}`,
    title: `${e.title}${e.year ? ` (${e.year})` : ""} · Exhibitions`,
    description: excerpt(e.body, 160) || [e.venue, e.city, e.year].filter(Boolean).join(", "),
    image: e.cover_url ?? e.images?.[0]?.url,
  })
}

async function Exhibition({ params }: { params: Promise<{ handle: string }> }) {
  const { handle } = await params
  const e = await getExhibition(handle)
  if (!e) notFound()
  const currency = currencyOf(await getShipTo())
  const [cards, studio] = await Promise.all([getProductCards(currency), getStudioMap()])
  const pieces = gridProducts(
    cards.filter((p) => e.product_ids.includes(p.id)),
    studio,
  )
  const images = e.images?.length ? e.images : e.cover_url ? [{ url: e.cover_url, caption: e.title }] : []
  const when = e.starts_on ? `${day(e.starts_on)}${e.ends_on ? ` – ${day(e.ends_on)}` : ""}` : e.year ? String(e.year) : null
  const facts = [
    ["Where", e.venue],
    ["City", [e.city, e.country].filter(Boolean).join(", ") || null],
    ["When", when],
  ].filter((r): r is [string, string] => !!r[1])

  return (
    <div className="lp-split">
      <section className="lp-split-media overflow-hidden bg-chalk" aria-label="Pictures">
        <BackButton fallback="/exhibitions" />
        {images.length > 0 && (
          <Gallery slides={images.map((i) => ({ url: i.url, caption: i.caption ?? null, alt: i.caption ?? e.title }))} fit="cover" label={`${e.title} pictures`} priority keyboard />
        )}
      </section>
      <aside className="lp-split-side">
        <p className="caps">Exhibition{e.year ? ` · ${e.year}` : ""}</p>
        <h1 className="mt-2 font-serif text-[46px] font-normal leading-[1] tracking-[-0.01em] lg:text-[57px]">{e.title}</h1>
        {facts.length > 0 && (
          <dl className="mt-6 border-t border-line">
            {facts.map(([k, v]) => (
              <div key={k} className="flex justify-between gap-6 border-b border-line py-2.5">
                <dt className="caps">{k}</dt>
                <dd className="text-right text-[13px]">{v}</dd>
              </div>
            ))}
          </dl>
        )}
        {e.body && <RichText text={e.body} className="lp-prose mt-6 text-[15px]" />}
        {pieces.length > 0 && (
          <>
            <h2 className="mt-12 border-b border-line pb-2 font-serif text-[25px] font-normal tracking-[-0.01em]">
              On show <sup className="text-[11px]">{pieces.length}</sup>
            </h2>
            <div className="mt-4">
              <ProductGrid products={pieces} compact />
            </div>
          </>
        )}
      </aside>
      {/* An event for Google, once it has dates (Google needs a start date). */}
      {e.starts_on && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={jsonLd({
            "@context": "https://schema.org",
            "@type": "ExhibitionEvent",
            name: e.title,
            url: `${SITE_URL}/exhibitions/${e.handle}`,
            ...(e.starts_on ? { startDate: e.starts_on.slice(0, 10) } : {}),
            ...(e.ends_on ? { endDate: e.ends_on.slice(0, 10) } : {}),
            ...(images.length ? { image: images.map((i) => i.url) } : {}),
            ...(e.body ? { description: excerpt(e.body, 300) } : {}),
            ...(e.venue || e.city ? { location: { "@type": "Place", name: e.venue ?? e.city, address: [e.city, e.country].filter(Boolean).join(", ") || undefined } } : {}),
            organizer: { "@type": "Organization", name: BRAND, url: SITE_URL },
          })}
        />
      )}
    </div>
  )
}

export default function ExhibitionPage(props: PageProps<"/exhibitions/[handle]">) {
  return (
    <Suspense fallback={<div className="h-svh" />}>
      <Exhibition params={props.params} />
    </Suspense>
  )
}
