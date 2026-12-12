"use client"

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react"
import { land } from "@/lib/piece-flight"
import { ChevronLeft, ChevronRight } from "./icons"

export type Slide = { url: string; caption?: string | null; alt?: string }

// Pictures side by side, one at a time: swipe on phones, arrows (and the keyboard) on
// computers. Give it a new key for a new set of pictures (another colour), so it starts at the
// first. "contain" shows the whole piece on white (products); "cover" fills the frame
// (rooms, exhibitions, history).
export function Gallery({
  slides,
  fit = "contain",
  label = "Pictures",
  priority = false,
  keyboard = false,
  className = "",
  share,
}: {
  slides: Slide[]
  fit?: "contain" | "cover"
  label?: string
  priority?: boolean
  keyboard?: boolean
  className?: string
  // The piece opened from the Grid: its picture, still flying from the square, lands on the
  // first picture here (lib/piece-flight).
  share?: string
}) {
  const track = useRef<HTMLDivElement>(null)
  const first = useRef<HTMLImageElement>(null)
  useLayoutEffect(() => {
    if (share && first.current) land(share, first.current)
  }, [share])
  const [index, setIndex] = useState(0)

  const go = useCallback(
    (i: number) => {
      const el = track.current
      if (!el) return
      const n = Math.max(0, Math.min(slides.length - 1, i))
      el.scrollTo({ left: n * el.clientWidth, behavior: "smooth" })
    },
    [slides.length],
  )

  useEffect(() => {
    const el = track.current
    if (!el) return
    const onScroll = () => setIndex(Math.round(el.scrollLeft / Math.max(1, el.clientWidth)))
    el.addEventListener("scroll", onScroll, { passive: true })
    return () => el.removeEventListener("scroll", onScroll)
  }, [])

  useEffect(() => {
    if (!keyboard) return
    const key = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement
      if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.tagName === "SELECT")) return
      if (e.key === "ArrowLeft") go(index - 1)
      if (e.key === "ArrowRight") go(index + 1)
    }
    window.addEventListener("keydown", key)
    return () => window.removeEventListener("keydown", key)
  }, [keyboard, go, index])

  const caption = slides[index]?.caption
  return (
    <div className={`relative h-full w-full ${className}`} role="region" aria-roledescription="carousel" aria-label={label}>
      <div ref={track} className="flex h-full w-full snap-x snap-mandatory overflow-x-auto overflow-y-hidden [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {slides.map((s, i) => (
          <div key={`${s.url}-${i}`} className="relative h-full w-full shrink-0 snap-start" aria-roledescription="slide" aria-label={`${i + 1} of ${slides.length}`}>
            {/* eslint-disable-next-line @next/next/no-img-element -- full-size pictures, contained or covering */}
            <img
              ref={i === 0 ? first : undefined}
              src={s.url}
              alt={s.alt ?? s.caption ?? ""}
              loading={i === 0 && priority ? "eager" : "lazy"}
              fetchPriority={i === 0 && priority ? "high" : undefined}
              decoding="async"
              className={`absolute inset-0 h-full w-full ${fit === "cover" ? "object-cover" : "object-contain p-[6%]"}`}
            />
          </div>
        ))}
      </div>
      {slides.length > 1 && (
        <div className="absolute bottom-[var(--edge)] left-[var(--edge)] z-10 flex items-center">
          <button type="button" className="lp-square" aria-label="Previous picture" disabled={index === 0} onClick={() => go(index - 1)}>
            <ChevronLeft />
          </button>
          <button type="button" className="lp-square -ml-px" aria-label="Next picture" disabled={index >= slides.length - 1} onClick={() => go(index + 1)}>
            <ChevronRight />
          </button>
          <span className="caps ml-3 bg-white px-1.5">
            {index + 1} / {slides.length}
          </span>
        </div>
      )}
      {caption && (
        <p className="absolute bottom-[var(--edge)] right-[var(--edge)] z-10 max-lg:left-[calc(var(--edge)+120px)] max-lg:text-right">
          <span className="lp-caption">{caption}</span>
        </p>
      )}
    </div>
  )
}
