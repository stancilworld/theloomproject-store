"use client"

import Link from "next/link"
import { useEffect, useRef, useState } from "react"

export type GridProduct = {
  key: string
  handle: string
  title: string
  subtitle: string | null
  price: string | null
  // The line under the name (designer and year, or the product's own line).
  sub: string | null
  images: string[]
  soldOut?: boolean
  badge?: string | null
}

// One piece of the grid: its picture on a cotton-coloured ground, the name in serif below.
// Pointing at it turns the piece through its colours.
function Cell({ p, priority }: { p: GridProduct; priority: boolean }) {
  const [i, setI] = useState(0)
  const timer = useRef<ReturnType<typeof setInterval> | null>(null)
  const start = () => {
    if (p.images.length < 2 || timer.current) return
    setI(1)
    timer.current = setInterval(() => setI((x) => (x + 1) % p.images.length), 900)
  }
  const stop = () => {
    if (timer.current) clearInterval(timer.current)
    timer.current = null
    setI(0)
  }
  useEffect(() => () => stop(), [])
  return (
    <Link href={`/products/${p.handle}`} className="lp-cell group" onPointerEnter={start} onPointerLeave={stop} onFocus={start} onBlur={stop}>
      <span className="lp-cell-frame">
        {p.images.map((src, k) => (
          // eslint-disable-next-line @next/next/no-img-element -- product cut-outs, shown contained
          <img
            key={src}
            src={src}
            alt={k === 0 ? `${p.title}${p.subtitle ? `, ${p.subtitle}` : ""}` : ""}
            loading={priority && k === 0 ? "eager" : "lazy"}
            decoding="async"
            className="lp-cell-img"
            data-on={k === i ? "" : undefined}
            style={{ opacity: k === i ? 1 : 0 }}
          />
        ))}
        {p.badge && <span className="lp-badge">{p.badge}</span>}
        {p.images.length > 1 && <span className="lp-cell-count">{p.images.length} colours</span>}
      </span>
      <span className="lp-cell-caption">
        <span className="min-w-0">
          <span className="block truncate font-serif text-[20px] leading-tight">{p.title}</span>
          <span className="block truncate text-black/55">{p.sub ?? p.subtitle}</span>
        </span>
        <span className="shrink-0 pt-1">{p.soldOut ? "Sold out" : p.price}</span>
      </span>
    </Link>
  )
}

// `flush`: right under a bar. `compact`: two columns (the side column of designer and
// exhibition pages).
export function ProductGrid({ products, flush = false, compact = false }: { products: GridProduct[]; flush?: boolean; compact?: boolean }) {
  return (
    <div className="lp-grid" data-compact={compact ? "" : undefined} data-flush={flush ? "" : undefined}>
      {products.map((p, n) => (
        <Cell key={p.key} p={p} priority={!compact && n < 8} />
      ))}
    </div>
  )
}
