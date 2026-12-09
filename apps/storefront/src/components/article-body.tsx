import Link from "next/link"
import { Fragment } from "react"
import { getProductCards } from "@/lib/data"
import { formatPrice } from "@/lib/format"

// A news article's HTML, with its product blocks drawn in (added with the editor's product
// button, stored as empty <div>s with data attributes).

const BLOCK = /<div (data-loom-product="[^"]*"[^>]*)><\/div>/g
const attr = (s: string, name: string) => {
  const m = s.match(new RegExp(`${name}="([^"]*)"`))
  return m ? m[1].replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&") : null
}

async function ArticleProduct({ handle, title, currency }: { handle: string; title: string | null; currency: string }) {
  const p = (await getProductCards(currency)).find((x) => x.handle === handle)
  if (!p) return null
  const image = p.images?.[0]?.url ?? p.thumbnail
  return (
    <aside className="my-8">
      <Link href={`/products/${p.handle}`} className="group flex items-center gap-4 border border-line p-2 pr-4 hover:bg-chalk">
        <span className="relative block h-[96px] w-[96px] shrink-0 border border-line bg-white">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {image && <img src={image} alt="" className="absolute inset-[6%] h-[88%] w-[88%] object-contain" />}
        </span>
        <span className="min-w-0 flex-1">
          <span className="block font-serif text-[21px] font-normal leading-tight tracking-[-0.01em] group-hover:underline">{p.title || title}</span>
          <span className="caps mt-1 block text-black/60">
            {p.price != null ? (p.maxPrice && p.maxPrice > p.price ? `From ${formatPrice(p.price, p.currency)}` : formatPrice(p.price, p.currency)) : ""}
            {!p.inStock && " · Sold out"}
          </span>
        </span>
        <span className="caps shrink-0">View →</span>
      </Link>
    </aside>
  )
}

export function ArticleBody({ html, className, currency = "inr" }: { html: string; className?: string; currency?: string }) {
  const parts: React.ReactNode[] = []
  let last = 0
  let i = 0
  for (const m of html.matchAll(BLOCK)) {
    const before = html.slice(last, m.index)
    if (before.trim()) parts.push(<div key={`h${i}`} className={className} dangerouslySetInnerHTML={{ __html: before }} />)
    const handle = attr(m[1], "data-loom-product")
    if (handle) parts.push(<ArticleProduct key={`p${i}`} handle={handle} title={attr(m[1], "data-loom-title")} currency={currency} />)
    last = (m.index ?? 0) + m[0].length
    i++
  }
  const rest = html.slice(last)
  if (rest.trim() || !parts.length) parts.push(<div key="end" className={className} dangerouslySetInnerHTML={{ __html: rest }} />)
  return <Fragment>{parts}</Fragment>
}
