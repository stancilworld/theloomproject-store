import type { Metadata } from "next"
import Link from "next/link"
import { Suspense } from "react"
import { Footer } from "@/components/loom/footer"
import { ProductGrid } from "@/components/loom/product-grid"
import { TrackSearch } from "@/components/tracking/track-search"
import { gridProducts, matchesSearch } from "@/lib/catalogue"
import { swatchFrom } from "@/lib/colours"
import { getCategories, getColourPalette, getProductCards, getSiteNavigation, getStudioMap } from "@/lib/data"
import { currencyOf, getShipTo } from "@/lib/region"
import { seoMetadata } from "@/lib/seo"

export const generateMetadata = (): Promise<Metadata> =>
  seoMetadata({
    path: "/shop",
    title: "Shop",
    description: "Chairs, tables, daybeds, lamps and rugs woven by hand in India, in the colours of the cord. Delivered across India and shipped worldwide.",
  })

type Search = Record<string, string | string[] | undefined>
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v) ?? ""

// A link to the Shop with one filter changed (the others kept).
const hrefWith = (sp: { category: string; colour: string; q: string }, change: Partial<{ category: string; colour: string; q: string }>) => {
  const next = { ...sp, ...change }
  const params = new URLSearchParams()
  if (next.category) params.set("category", next.category)
  if (next.colour) params.set("colour", next.colour)
  if (next.q) params.set("q", next.q)
  const qs = params.toString()
  return qs ? `/shop?${qs}` : "/shop"
}

async function Shop({ searchParams }: { searchParams: Promise<Search> }) {
  const raw = await searchParams
  const sp = { category: one(raw.category), colour: one(raw.colour), q: one(raw.q).trim().slice(0, 100) }
  const currency = currencyOf(await getShipTo())
  const [cards, categories, studio, palette, nav] = await Promise.all([getProductCards(currency), getCategories(), getStudioMap(), getColourPalette(), getSiteNavigation()])

  const priced = cards.filter((p) => p.price !== null)
  const category = categories.find((c) => c.handle === sp.category) ?? null
  const inCategory = (p: (typeof cards)[number], id: string) => p.categoryIds.includes(id)
  const catNames = (p: (typeof cards)[number]) => categories.filter((c) => p.categoryIds.includes(c.id)).map((c) => c.name)
  const found = priced.filter(
    (p) =>
      (!category || inCategory(p, category.id)) &&
      (!sp.colour || p.colours.includes(sp.colour)) &&
      (!sp.q || matchesSearch(p, sp.q, [...catNames(p), studio[p.id]?.designer?.name ?? ""]))
  )
  const counted = categories
    .map((c) => ({ ...c, count: priced.filter((p) => inCategory(p, c.id)).length }))
    .filter((c) => c.count > 0)
  const colours = [...new Set(priced.flatMap((p) => p.colours))]
  const title = sp.q ? `“${sp.q}”` : category ? category.name : "Shop"

  return (
    <>
      {sp.q && <TrackSearch q={sp.q} results={found.length} />}
      <div className="px-[var(--edge)] pb-4 pt-[calc(var(--header-h)+var(--edge)*2+20px)] lg:pt-[calc(var(--header-h)+var(--edge)*2+36px)]">
        <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-2">
          <h1 className="text-[40px] font-bold uppercase leading-[0.9] tracking-[-0.035em] lg:text-[72px]">{title}</h1>
          <p className="caps pb-1">
            {found.length} {found.length === 1 ? "piece" : "pieces"}
            {sp.q && (
              <>
                {" · "}
                <Link href={hrefWith(sp, { q: "" })} className="underline underline-offset-4">
                  Clear search
                </Link>
              </>
            )}
          </p>
        </div>
      </div>

      <nav aria-label="Filter the shop" className="border-y border-black bg-white">
        <div className="flex items-stretch overflow-x-auto [scrollbar-width:none]">
          <Link href={hrefWith(sp, { category: "" })} aria-current={!category ? "page" : undefined} className={`caps flex h-11 shrink-0 items-center gap-1.5 border-r border-black px-4 ${!category ? "bg-black text-white" : "hover:bg-chalk"}`}>
            All <sup className="text-[9px]">{priced.length}</sup>
          </Link>
          {counted.map((c) => {
            const on = category?.id === c.id
            return (
              <Link
                key={c.id}
                href={hrefWith(sp, { category: on ? "" : c.handle })}
                aria-current={on ? "page" : undefined}
                className={`caps flex h-11 shrink-0 items-center gap-1.5 border-r border-black px-4 ${on ? "bg-black text-white" : "hover:bg-chalk"}`}
              >
                {c.name} <sup className="text-[9px]">{c.count}</sup>
              </Link>
            )
          })}
          <div className="ml-auto flex shrink-0 items-center gap-1.5 border-l border-black px-3" aria-label="Colour">
            <span className="caps mr-1 max-md:hidden">Colour</span>
            {colours.map((c) => {
              const on = sp.colour === c
              return (
                <Link
                  key={c}
                  href={hrefWith(sp, { colour: on ? "" : c })}
                  aria-label={on ? `${c} (remove)` : c}
                  title={c}
                  aria-current={on ? "true" : undefined}
                  className={`relative block h-6 w-6 border ${on ? "border-black outline outline-2 outline-offset-1 outline-black" : "border-black/25 hover:border-black"}`}
                  style={{ background: swatchFrom(palette, c) }}
                />
              )
            })}
          </div>
        </div>
      </nav>

      {found.length ? (
        <ProductGrid key={`${sp.category}|${sp.colour}|${sp.q}`} flush products={gridProducts(found, studio, sp.colour || null)} />
      ) : (
        <div className="border-b border-black px-[var(--edge)] py-16">
          <p className="text-[16px]">Nothing here{sp.q ? ` for “${sp.q}”` : ""}{sp.colour ? ` in ${sp.colour}` : ""}.</p>
          <Link href="/shop" className="btn btn-solid mt-5">
            See everything
          </Link>
        </div>
      )}
      <Footer nav={nav} />
    </>
  )
}

export default function ShopPage(props: PageProps<"/shop">) {
  return (
    <Suspense fallback={<div className="h-svh" />}>
      <Shop searchParams={props.searchParams} />
    </Suspense>
  )
}
