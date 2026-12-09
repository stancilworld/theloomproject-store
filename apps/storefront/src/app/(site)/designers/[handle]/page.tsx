import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { Suspense } from "react"
import { BackButton } from "@/components/loom/back-button"
import { ProductGrid } from "@/components/loom/product-grid"
import { RichText } from "@/components/rich-text"
import { gridProducts } from "@/lib/catalogue"
import { getDesigner, getProductCards, getStudioMap } from "@/lib/data"
import { excerpt } from "@/lib/page-body"
import { currencyOf, getShipTo } from "@/lib/region"
import { jsonLd, seoMetadata } from "@/lib/seo"
import { SITE_URL } from "@/lib/site"
import { ArrowUpRight } from "@/components/loom/icons"

export async function generateMetadata({ params }: PageProps<"/designers/[handle]">): Promise<Metadata> {
  const { handle } = await params
  const d = await getDesigner(handle)
  if (!d) return { title: "Not found", robots: { index: false } }
  return seoMetadata({
    path: `/designers/${d.handle}`,
    title: `${d.name} · Designers`,
    description: excerpt(d.bio, 160) || [d.role, d.location].filter(Boolean).join(", "),
    image: d.portrait_url,
  })
}

async function Designer({ params }: { params: Promise<{ handle: string }> }) {
  const { handle } = await params
  const d = await getDesigner(handle)
  if (!d) notFound()
  const currency = currencyOf(await getShipTo())
  const [cards, studio] = await Promise.all([getProductCards(currency), getStudioMap()])
  const pieces = gridProducts(cards.filter((p) => d.product_ids.includes(p.id)), studio)
  const facts = [
    ["Studio", d.role],
    ["Based in", d.location],
    ["With us since", d.since],
  ].filter((r): r is [string, string] => !!r[1])
  const links = [
    d.website_url ? { label: "Website", href: d.website_url } : null,
    d.instagram_url ? { label: "Instagram", href: d.instagram_url } : null,
  ].filter((l): l is { label: string; href: string } => !!l && /^https?:\/\//.test(l.href))

  return (
    <div className="lp-split">
      <section className="lp-split-media overflow-hidden bg-chalk" aria-label="Portrait">
        <BackButton fallback="/designers" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {d.portrait_url && <img src={d.portrait_url} alt={d.name} fetchPriority="high" className="absolute inset-0 h-full w-full object-cover" />}
      </section>
      <aside className="lp-split-side">
        <p className="caps">Designer</p>
        <h1 className="mt-2 font-serif text-[46px] font-normal leading-[1] tracking-[-0.01em] lg:text-[57px]">{d.name}</h1>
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
        {d.bio && <RichText text={d.bio} className="lp-prose mt-6 text-[15px]" />}
        {links.length > 0 && (
          <div className="mt-6">
            {links.map((l) => (
              <a key={l.href} href={l.href} target="_blank" rel="noopener noreferrer" className="lp-row">
                {l.label}
                <ArrowUpRight />
              </a>
            ))}
          </div>
        )}
        <h2 className="mt-12 border-b border-line pb-2 font-serif text-[25px] font-normal tracking-[-0.01em]">
          Pieces <sup className="text-[11px]">{pieces.length}</sup>
        </h2>
        {pieces.length ? <div className="mt-4"><ProductGrid products={pieces} compact /></div> : <p className="mt-4 text-[13px] text-black/60">New pieces are on the loom.</p>}
      </aside>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={jsonLd({
          "@context": "https://schema.org",
          "@type": "Organization",
          name: d.name,
          url: `${SITE_URL}/designers/${d.handle}`,
          ...(d.portrait_url ? { image: d.portrait_url } : {}),
          ...(d.bio ? { description: excerpt(d.bio, 300) } : {}),
          ...(links.length ? { sameAs: links.map((l) => l.href) } : {}),
        })}
      />
    </div>
  )
}

export default function DesignerPage(props: PageProps<"/designers/[handle]">) {
  return (
    <Suspense fallback={<div className="h-svh" />}>
      <Designer params={props.params} />
    </Suspense>
  )
}
