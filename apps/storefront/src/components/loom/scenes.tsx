"use client"

import Link from "next/link"
import { useCallback, useEffect, useRef, useState } from "react"
import { launch } from "@/lib/piece-flight"
import type { GridProduct } from "./product-grid"

// Scenes: the collection one piece at a time, as a moving poster. Each piece gets a flat
// colour and a line, "WHERE ___ / MEETS ___", in two huge blocks on opposite corners with the
// piece between them. Between pieces the blocks and the picture speed towards the next
// layout, everything swaps in one frame, and they glide to rest: the movement carries across
// the cut, so it reads as one continuous film. Scrolling, swiping or the arrow keys step
// through by hand; it carries on by itself after a pause.

// Edit the words and colours here (by product handle). Colours sit with the site's cotton,
// ink and paper white: earth, clay, cane and indigo, each chosen against its piece.
export const SCENES: Record<string, { where: string; meets: string; bg: string; ink?: "light" }> = {
  "taana-lounge-chair": { where: "Warp", meets: "Comfort", bg: "#e6d9bf" },
  "baana-bench": { where: "Weft", meets: "Wood", bg: "#c6cbb5" },
  "khaat-daybed": { where: "Village", meets: "City", bg: "#c9d3d8" },
  "gola-pouf": { where: "Rope", meets: "Rest", bg: "#2f3b52", ink: "light" },
  "bunai-pendant": { where: "Cane", meets: "Light", bg: "#e5c6ab" },
  "chakra-rug": { where: "Spiral", meets: "Floor", bg: "#d8d2c4" },
  "peti-side-table": { where: "Cord", meets: "Mango", bg: "#d6b25e" },
  "jharokha-mirror": { where: "Haveli", meets: "Home", bg: "#1a1a1a", ink: "light" },
  "loop-coat-stand": { where: "Knot", meets: "Doorway", bg: "#ead0c5" },
  "kursi-armchair": { where: "Dinner", meets: "Morning", bg: "#f1eee6" },
  "tokri-planters": { where: "Coil", meets: "Green", bg: "#5f6447", ink: "light" },
  "tala-shelf": { where: "Shelf", meets: "Colour", bg: "#b9c4cb" },
}
// A piece added later gets its own name and type, on cotton, until it has a line above.
const fallback = (p: GridProduct) => ({ where: p.title, meets: p.subtitle?.split(" ").pop() ?? "Home", bg: "#f1eee6" })

const HOLD = 4600 // ms each piece stays: long enough to read the name and price
const ENTER = 620 // the glide into place after a cut
const LEAVE = 560 // the run towards the next layout before a cut
const AHEAD = 0.3 // how far towards the next layout things travel before the cut
const RESUME = 7000 // after stepping by hand, it carries on by itself after this long

// Where things sit, as fractions of the stage. [x, y] is the corner of the block that the
// align/valign point at ("end" = right or bottom edge). The picture's x, y is its centre
// and s its height as a share of the stage height.
type Spot = { x: number; y: number; h: "start" | "end"; v: "start" | "end" }
type Layout = { where: Spot; meets: Spot; pic: { x: number; y: number; s: number }; metaA: Spot; metaB: Spot }
const WIDE: Layout[] = [
  {
    where: { x: 0.03, y: 0.05, h: "start", v: "start" },
    meets: { x: 0.97, y: 0.87, h: "end", v: "end" },
    pic: { x: 0.48, y: 0.5, s: 0.68 },
    metaA: { x: 0.97, y: 0.05, h: "end", v: "start" },
    metaB: { x: 0.03, y: 0.955, h: "start", v: "end" },
  },
  {
    where: { x: 0.97, y: 0.06, h: "end", v: "start" },
    meets: { x: 0.03, y: 0.87, h: "start", v: "end" },
    pic: { x: 0.53, y: 0.48, s: 0.64 },
    metaA: { x: 0.03, y: 0.05, h: "start", v: "start" },
    metaB: { x: 0.97, y: 0.955, h: "end", v: "end" },
  },
  {
    where: { x: 0.08, y: 0.09, h: "start", v: "start" },
    meets: { x: 0.92, y: 0.86, h: "end", v: "end" },
    pic: { x: 0.55, y: 0.48, s: 0.7 },
    metaA: { x: 0.97, y: 0.05, h: "end", v: "start" },
    metaB: { x: 0.03, y: 0.955, h: "start", v: "end" },
  },
  {
    where: { x: 0.9, y: 0.1, h: "end", v: "start" },
    meets: { x: 0.08, y: 0.86, h: "start", v: "end" },
    pic: { x: 0.44, y: 0.52, s: 0.66 },
    metaA: { x: 0.03, y: 0.05, h: "start", v: "start" },
    metaB: { x: 0.97, y: 0.955, h: "end", v: "end" },
  },
]
// Phones: the blocks top and bottom, the piece between them.
const NARROW: Layout[] = [
  {
    where: { x: 0.05, y: 0.08, h: "start", v: "start" },
    meets: { x: 0.95, y: 0.77, h: "end", v: "end" },
    pic: { x: 0.5, y: 0.45, s: 0.42 },
    metaA: { x: 0.95, y: 0.025, h: "end", v: "start" },
    metaB: { x: 0.05, y: 0.8, h: "start", v: "start" },
  },
  {
    where: { x: 0.95, y: 0.08, h: "end", v: "start" },
    meets: { x: 0.05, y: 0.77, h: "start", v: "end" },
    pic: { x: 0.5, y: 0.46, s: 0.4 },
    metaA: { x: 0.05, y: 0.025, h: "start", v: "start" },
    metaB: { x: 0.95, y: 0.8, h: "end", v: "start" },
  },
]

type XY = { x: number; y: number }
const easeOut = (t: number) => 1 - Math.pow(1 - t, 4)
const easeIn = (t: number) => t * t * t
const mix = (a: XY, b: XY, t: number): XY => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t })

export function Scenes({ products }: { products: GridProduct[] }) {
  const pieces = products.filter((p) => p.images[0])
  const count = pieces.length
  const [index, setIndex] = useState(0)
  const stage = useRef<HTMLDivElement>(null)
  const whereRef = useRef<HTMLDivElement>(null)
  const meetsRef = useRef<HTMLDivElement>(null)
  const picRef = useRef<HTMLAnchorElement>(null)
  const metaARef = useRef<HTMLDivElement>(null)
  const metaBRef = useRef<HTMLDivElement>(null)
  // The film's clock: when the current piece began, and which way the last step went.
  const clock = useRef({ start: 0, index: 0, paused: 0, step: 1 })
  const quiet = useRef(false)

  const go = useCallback(
    (to: number, byHand: boolean) => {
      if (!count) return
      const next = ((to % count) + count) % count
      clock.current.step = to < clock.current.index ? -1 : 1
      clock.current.index = next
      clock.current.start = performance.now()
      if (byHand) clock.current.paused = performance.now() + RESUME
      setIndex(next)
    },
    [count],
  )

  // The movement, drawn every frame by direct style updates (no React renders).
  useEffect(() => {
    if (!count) return
    quiet.current = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    clock.current.start = performance.now()
    let raf = 0
    const parts = [
      [whereRef, "where"],
      [meetsRef, "meets"],
      [metaARef, "metaA"],
      [metaBRef, "metaB"],
    ] as const

    const frame = (now: number) => {
      raf = requestAnimationFrame(frame)
      const el = stage.current
      if (!el) return
      const W = el.clientWidth
      const H = el.clientHeight
      const layouts = W < 768 ? NARROW : WIDE
      const c = clock.current
      const at = (i: number) => layouts[((i % layouts.length) + layouts.length) % layouts.length]
      const cur = at(c.index)
      const prev = at(c.index - c.step)
      const next = at(c.index + 1)
      let t = now - c.start

      // Time to cut to the next piece (unless someone is stepping by hand).
      if (t >= HOLD && now >= c.paused) {
        go(c.index + 1, false)
        return
      }
      if (now < c.paused) t = Math.min(t, HOLD - LEAVE) // hold still while paused

      // Where each part is now: arriving from a point partway from the last layout, resting,
      // then leaving partway towards the next one, fastest at the cut either side.
      const place = (spot: (l: Layout) => XY): XY => {
        const here = spot(cur)
        if (quiet.current) return here
        if (t < ENTER) return mix(mix(spot(prev), here, 1 - AHEAD), here, easeOut(t / ENTER))
        if (t > HOLD - LEAVE) return mix(here, spot(next), AHEAD * easeIn((t - (HOLD - LEAVE)) / LEAVE))
        return here
      }

      for (const [ref, key] of parts) {
        const node = ref.current
        if (!node) continue
        const w = node.offsetWidth
        const h = node.offsetHeight
        const p = place((l) => {
          const s = l[key]
          return { x: s.x * W - (s.h === "end" ? w : 0), y: s.y * H - (s.v === "end" ? h : 0) }
        })
        node.style.transform = `translate3d(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px, 0)`
        node.style.textAlign = cur[key].h === "end" ? "right" : "left"
      }

      const pic = picRef.current
      if (pic) {
        const size = (l: Layout) => Math.min(l.pic.s * H, W * (W < 768 ? 0.86 : 0.5))
        const p = place((l) => ({ x: l.pic.x * W - size(l) / 2, y: l.pic.y * H - size(l) / 2 }))
        const s = place((l) => ({ x: size(l), y: 0 })).x
        pic.style.width = `${s.toFixed(1)}px`
        pic.style.height = `${s.toFixed(1)}px`
        pic.style.transform = `translate3d(${p.x.toFixed(1)}px, ${p.y.toFixed(1)}px, 0)`
      }
    }
    raf = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(raf)
  }, [count, go])

  // Stepping by hand: the wheel, a swipe or the arrow keys.
  useEffect(() => {
    const el = stage.current
    if (!el || !count) return
    let lock = 0
    const step = (d: number) => {
      const now = performance.now()
      if (now < lock) return
      lock = now + 650
      go(clock.current.index + d, true)
    }
    const wheel = (e: WheelEvent) => {
      if (Math.abs(e.deltaY) < 8 && Math.abs(e.deltaX) < 8) return
      e.preventDefault()
      step((Math.abs(e.deltaY) > Math.abs(e.deltaX) ? e.deltaY : e.deltaX) > 0 ? 1 : -1)
    }
    let sx = 0
    let sy = 0
    const down = (e: TouchEvent) => {
      sx = e.touches[0].clientX
      sy = e.touches[0].clientY
    }
    const up = (e: TouchEvent) => {
      const dx = e.changedTouches[0].clientX - sx
      const dy = e.changedTouches[0].clientY - sy
      const d = Math.abs(dx) > Math.abs(dy) ? -dx : -dy
      if (Math.abs(d) > 40) step(d > 0 ? 1 : -1)
    }
    const key = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return
      if (e.key === "ArrowRight" || e.key === "ArrowDown") step(1)
      if (e.key === "ArrowLeft" || e.key === "ArrowUp") step(-1)
    }
    el.addEventListener("wheel", wheel, { passive: false })
    el.addEventListener("touchstart", down, { passive: true })
    el.addEventListener("touchend", up, { passive: true })
    window.addEventListener("keydown", key)
    return () => {
      el.removeEventListener("wheel", wheel)
      el.removeEventListener("touchstart", down)
      el.removeEventListener("touchend", up)
      window.removeEventListener("keydown", key)
    }
  }, [count, go])

  // The next picture, fetched and decoded ahead (the same <img> just changes its source), so
  // the cut never shows an empty frame.
  useEffect(() => {
    const n = pieces[(index + 1) % Math.max(1, count)]
    if (!n?.images[0]) return
    const img = new Image()
    img.src = n.images[0]
    img.decode().catch(() => {})
  }, [index, count, pieces])

  if (!count) return null
  const p = pieces[index]
  const words = SCENES[p.handle] ?? fallback(p)
  const light = words.ink === "light"

  return (
    <div ref={stage} className="lp-scenes" style={{ background: words.bg, color: light ? "#fff" : "#1a1a1a" }} aria-roledescription="carousel" aria-label="The collection, one piece at a time">
      <h1 className="sr-only">The collection</h1>
      <div ref={whereRef} className="lp-scene-words" aria-hidden="true">
        <span>Where</span>
        <span>{words.where}</span>
      </div>
      <div ref={meetsRef} className="lp-scene-words" aria-hidden="true">
        <span>Meets</span>
        <span>{words.meets}</span>
      </div>
      <Link
        ref={picRef}
        href={`/products/${p.handle}`}
        className="lp-scene-pic"
        aria-label={`${p.title}${p.subtitle ? `, ${p.subtitle}` : ""}${p.price ? `, ${p.price}` : ""}. Where ${words.where} meets ${words.meets}.`}
        onClick={(e) => {
          const img = e.currentTarget.querySelector("img")
          if (img && !e.metaKey && !e.ctrlKey && !e.shiftKey) launch(p.handle, img)
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- product cut-out, contained */}
        <img src={p.images[0]} alt="" decoding="sync" />
      </Link>
      <div ref={metaARef} className="lp-scene-meta" aria-hidden="true">
        <span>
          {String(index + 1).padStart(2, "0")} / {String(count).padStart(2, "0")}
        </span>
        <span>The Loom Project</span>
      </div>
      <div ref={metaBRef} className="lp-scene-meta lp-scene-meta-piece">
        <Link href={`/products/${p.handle}`} className="lp-scene-name">
          {p.title}
          {p.subtitle && <span> {p.subtitle}</span>}
        </Link>
        {p.price && <span className="lp-scene-price">{p.price}</span>}
      </div>
      <p className="sr-only" aria-live="polite">
        {p.title}
        {p.subtitle ? `, ${p.subtitle}` : ""}
        {p.price ? `, ${p.price}` : ""}
      </p>
    </div>
  )
}
