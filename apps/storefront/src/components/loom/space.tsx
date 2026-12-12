"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useEffect, useMemo, useRef, useState } from "react"
import { launch } from "@/lib/piece-flight"
import { Logo } from "./wordmark"

export type SpaceItem = {
  key: string
  handle: string
  title: string
  sub: string | null
  image: string
}

// Space: the homepage's products floating in depth. Scrolling (wheel, touch, keys) moves the
// viewer forward through them; they drift slowly when nothing happens. Pointing at one shows
// its name; clicking opens it. Everything moves by direct style updates in one animation
// frame loop, not React renders, so it stays smooth with many pictures.

const GAP = 420 // depth between two items (px)
const FAR = 3600 // how far ahead items start to appear
const MIN_ITEMS = 30

// Repeatable pseudo-random numbers, so every visitor sees the same arrangement.
const rng = (seed: number) => () => {
  seed = (seed * 16807) % 2147483647
  return (seed - 1) / 2147483646
}

type Placed = SpaceItem & { x: number; y: number; z: number; size: number; id: string }

const place = (items: SpaceItem[]): Placed[] => {
  if (!items.length) return []
  const list: SpaceItem[] = []
  while (list.length < Math.max(MIN_ITEMS, items.length)) list.push(...items)
  const r = rng(20261207)
  let lastAngle = 0
  return list.map((it, i) => {
    // Around the middle (where the logo is), never on it; each next one in another direction.
    const angle = lastAngle + 1.3 + r() * 2.4
    lastAngle = angle
    const radius = 0.34 + r() * 0.62
    return {
      ...it,
      id: `${it.key}-${i}`,
      x: Math.cos(angle) * radius,
      y: Math.sin(angle) * radius,
      z: -i * GAP,
      size: 0.75 + r() * 0.55,
    }
  })
}

// Whether the wordmark has already greeted this visit (until the page is opened again or
// refreshed): coming back to Space from the Grid or another page doesn't bring it back.
let greeted = false

export function Space({ items, logo, intro }: { items: SpaceItem[]; logo: string | null; intro: { title: string | null; body: string | null } }) {
  const router = useRouter()
  const placed = useMemo(() => place(items), [items])
  const root = useRef<HTMLDivElement>(null)
  const nodes = useRef<(HTMLDivElement | null)[]>([])
  const logoRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = root.current
    if (!el || !placed.length) return
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    const depth = placed.length * GAP
    let cam = 0
    let target = 0
    let raf = 0
    let w = window.innerWidth
    let h = window.innerHeight
    let lastInput = performance.now()
    const resize = () => {
      w = window.innerWidth
      h = window.innerHeight
    }
    const mobile = () => w < 768

    const frame = (now: number) => {
      // Drift forward slowly when nobody is scrolling.
      if (!reduce && now - lastInput > 1200) target += 0.55
      cam += (target - cam) * 0.075
      const spreadX = w * (mobile() ? 0.36 : 0.4)
      const spreadY = h * (mobile() ? 0.34 : 0.33)
      const base = Math.min(w, h) * (mobile() ? 0.34 : 0.27)
      for (let i = 0; i < placed.length; i++) {
        const n = nodes.current[i]
        if (!n) continue
        const p = placed[i]
        // Position along the depth, wrapped so the space never ends.
        let z = (p.z + cam) % depth
        if (z > 260) z -= depth
        if (z < -depth + 260) z += depth
        let o = 1
        if (z < -FAR) o = 0
        else if (z < -FAR + 900) o = (z + FAR) / 900
        if (z > -120) o = Math.max(0, 1 - (z + 120) / 380)
        n.style.opacity = o.toFixed(3)
        n.style.transform = `translate3d(${(p.x * spreadX - (base * p.size) / 2).toFixed(1)}px, ${(p.y * spreadY - (base * p.size) / 2).toFixed(1)}px, ${z.toFixed(1)}px)`
        n.style.width = `${(base * p.size).toFixed(0)}px`
        n.style.visibility = o < 0.02 ? "hidden" : "visible"
        n.style.pointerEvents = o > 0.45 ? "auto" : "none"
        n.style.zIndex = String(Math.round(z + depth))
      }
      raf = requestAnimationFrame(frame)
    }

    const push = (d: number) => {
      target += d
      lastInput = performance.now()
    }
    const wheel = (e: WheelEvent) => {
      e.preventDefault()
      push((e.deltaMode === 1 ? e.deltaY * 32 : e.deltaY) * 1.15)
    }
    let ty: number | null = null
    let moved = 0
    const touchStart = (e: TouchEvent) => {
      ty = e.touches[0].clientY
      moved = 0
    }
    const touchMove = (e: TouchEvent) => {
      if (ty === null) return
      const y = e.touches[0].clientY
      moved += Math.abs(y - ty)
      push((ty - y) * 3)
      ty = y
    }
    const touchEnd = () => {
      ty = null
    }
    const key = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.isContentEditable)) return
      if (["ArrowDown", "PageDown", " "].includes(e.key)) {
        e.preventDefault()
        push(GAP)
      } else if (["ArrowUp", "PageUp"].includes(e.key)) {
        e.preventDefault()
        push(-GAP)
      }
    }
    // Taps on phones: a short touch on an item opens it (a drag doesn't).
    const tap = (e: MouseEvent) => {
      if (moved > 12) {
        e.preventDefault()
        e.stopPropagation()
      }
    }

    window.__loomCursorPoll = true
    window.dispatchEvent(new Event("loom:cursor-poll"))
    el.addEventListener("wheel", wheel, { passive: false })
    el.addEventListener("touchstart", touchStart, { passive: true })
    el.addEventListener("touchmove", touchMove, { passive: true })
    el.addEventListener("touchend", touchEnd)
    el.addEventListener("click", tap, true)
    window.addEventListener("keydown", key)
    window.addEventListener("resize", resize)
    raf = requestAnimationFrame(frame)
    return () => {
      window.__loomCursorPoll = false
      cancelAnimationFrame(raf)
      el.removeEventListener("wheel", wheel)
      el.removeEventListener("touchstart", touchStart)
      el.removeEventListener("touchmove", touchMove)
      el.removeEventListener("touchend", touchEnd)
      el.removeEventListener("click", tap, true)
      window.removeEventListener("keydown", key)
      window.removeEventListener("resize", resize)
    }
  }, [placed])

  // The wordmark greets each visit (opening or refreshing the page) and then fades away by
  // itself, once: it never zooms and never comes back with scrolling, which moves only the
  // products. On a first visit it waits for the loading screen to finish.
  const [greet] = useState(() => !greeted)
  useEffect(() => {
    const el = logoRef.current
    if (!el || !greet) return
    greeted = true
    const html = document.documentElement
    let timer: ReturnType<typeof setTimeout> | undefined
    const fade = () => {
      timer = setTimeout(() => el.setAttribute("data-gone", ""), 900)
    }
    if (!html.hasAttribute("data-preload")) {
      fade()
      return () => clearTimeout(timer)
    }
    const watch = new MutationObserver(() => {
      if (html.hasAttribute("data-preload")) return
      watch.disconnect()
      fade()
    })
    watch.observe(html, { attributes: true, attributeFilter: ["data-preload"] })
    return () => {
      watch.disconnect()
      clearTimeout(timer)
    }
  }, [greet])

  // Warm the next pictures so they're ready before they come close.
  useEffect(() => {
    for (const it of items) router.prefetch(`/products/${it.handle}`)
  }, [items, router])

  return (
    <div ref={root} className="lp-space" aria-label="The collection, floating in space. Scroll to move through it.">
      <div ref={logoRef} className="lp-space-logo" data-gone={greet ? undefined : ""}>
        <Logo src={logo} className="max-h-[72px] w-auto max-w-[56vw]" wordmarkClass="lp-intro-word" />
        {/* Below the wordmark without moving it: the wordmark stays exactly where the intro had it. */}
        {(intro.title || intro.body) && (
          <div className="absolute left-1/2 top-full w-[min(520px,86vw)] -translate-x-1/2 pt-5">
            {intro.title && <p className="text-[15px] font-medium">{intro.title}</p>}
            {intro.body && <p className="mt-1 text-[13px] text-black/60">{intro.body}</p>}
          </div>
        )}
      </div>
      {placed.map((p, i) => (
        <div key={p.id} ref={(n) => void (nodes.current[i] = n)} className="lp-space-item" style={{ opacity: 0 }}>
          {/* eslint-disable-next-line @next/next/no-img-element -- moved in 3D every frame */}
          <img src={p.image} alt="" loading={i < 10 ? "eager" : "lazy"} decoding="async" draggable={false} />
          <Link
            href={`/products/${p.handle}`}
            onClick={(e) => {
              const img = e.currentTarget.parentElement?.querySelector("img")
              if (!e.defaultPrevented && img) launch(p.handle, img)
            }}
            className="lp-space-hit"
            data-cursor-title={p.title}
            data-cursor-sub={p.sub ?? undefined}
            aria-label={p.title}
            tabIndex={-1}
          />
        </div>
      ))}
      <nav className="sr-only" aria-label="Products">
        <ul>
          {items.map((it) => (
            <li key={it.key}>
              <Link href={`/products/${it.handle}`}>{it.title}</Link>
            </li>
          ))}
        </ul>
      </nav>
    </div>
  )
}
