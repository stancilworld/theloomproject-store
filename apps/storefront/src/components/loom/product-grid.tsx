"use client"

import Link from "next/link"
import { useEffect, useRef, useState, type CSSProperties } from "react"
import { launch } from "@/lib/piece-flight"

export type GridProduct = {
  key: string
  handle: string
  title: string
  subtitle: string | null
  price: string | null
  // The label under the name in the cursor (designer, or the line).
  sub: string | null
  images: string[]
  soldOut?: boolean
  badge?: string | null
}

// One square of the grid. Pointing at it turns the piece through its colours, like a
// turntable; the caption keeps the name and price readable on every device.
function Cell({ p, priority, compact, n }: { p: GridProduct; priority: boolean; compact: boolean; n: number }) {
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
    <Link
      href={`/products/${p.handle}`}
      className="lp-cell block"
      // Its turn as the grid forms: squares follow one another, the first rows first.
      style={{ "--d": `${Math.min(n, 15) * 55}ms` } as CSSProperties}
      data-cursor-title={p.title}
      data-cursor-sub={p.sub ?? undefined}
      onClick={(e) => {
        // The picture shown leaves its square and travels into the product page.
        if (compact || e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
        const shown = e.currentTarget.querySelector<HTMLImageElement>("img.lp-cell-img[data-on]")
        if (shown) launch(p.handle, shown)
      }}
      onPointerEnter={start}
      onPointerLeave={stop}
      onFocus={start}
      onBlur={stop}
    >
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
      {p.badge && <span className="caps absolute left-3 top-3 bg-black px-1.5 py-0.5 text-[10px] text-white">{p.badge}</span>}
      <span className="lp-cell-caption">
        <span className="min-w-0 truncate">
          {p.title}
          {p.subtitle && <span className="font-medium normal-case tracking-normal text-black/55"> {p.subtitle}</span>}
        </span>
        <span className="shrink-0">{p.soldOut ? "Sold out" : p.price}</span>
      </span>
    </Link>
  )
}

// `flush`: no rule on top (when a bar with its own rule sits right above). `compact`: two
// columns in a box (the side column of designer and exhibition pages).
export function ProductGrid({ products, flush = false, compact = false }: { products: GridProduct[]; flush?: boolean; compact?: boolean }) {
  return (
    <div className="lp-grid" data-compact={compact ? "" : undefined} data-forming={compact ? undefined : ""} style={flush ? { borderTop: 0 } : undefined}>
      {products.map((p, n) => (
        <Cell key={p.key} p={p} priority={!compact && n < 8} compact={compact} n={n} />
      ))}
    </div>
  )
}
