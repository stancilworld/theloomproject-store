"use client"

import { usePathname } from "next/navigation"
import { useCallback, useState } from "react"
import { RichText } from "@/components/rich-text"
import type { StudioImage } from "@/lib/types"
import { ArrowRight, ArrowUpRight } from "./icons"
import { Panel } from "./panel"

export type HistoryChapter = { handle: string; title: string; eyebrow: string | null; body: string; images: StudioImage[]; summary: string }

// History: the chapters of the story as rows in the side column. Pointing at a row shows its
// picture on the left; opening it covers the page with its pictures and text, at its own
// address (/history/<chapter>), so a chapter can be shared and found by search engines.
export function HistoryView({ chapters, intro }: { chapters: HistoryChapter[]; intro: string }) {
  const pathname = usePathname()
  const [hover, setHover] = useState(0)
  const openHandle = /^\/history\/([^/]+)$/.exec(pathname)?.[1] ?? null
  const index = chapters.findIndex((c) => c.handle === openHandle)
  const open = index >= 0 ? chapters[index] : null

  const go = useCallback(
    (handle: string | null) => {
      const to = handle ? `/history/${handle}` : "/history"
      if (to === window.location.pathname) return
      // Closing goes back when this page opened the chapter (so the Back button closes it too).
      if (!handle && (window.history.state as { loomChapter?: boolean } | null)?.loomChapter) window.history.back()
      else if (handle && !openHandle) window.history.pushState({ ...window.history.state, loomChapter: true }, "", to)
      else window.history.replaceState(window.history.state, "", to)
    },
    [openHandle],
  )

  const pictures = chapters.map((c) => c.images[0]).filter((x): x is StudioImage => !!x)
  const shown = chapters[hover]?.images[0] ? hover : 0

  return (
    <div className="lp-split">
      <section className="lp-split-media overflow-hidden bg-chalk" aria-label="Pictures">
        {chapters.map((c, i) =>
          c.images[0] ? (
            // eslint-disable-next-line @next/next/no-img-element -- full-bleed pictures, cross-faded
            <img
              key={c.handle}
              src={c.images[0].url}
              alt={c.images[0].caption ?? c.title}
              loading={i === 0 ? "eager" : "lazy"}
              fetchPriority={i === 0 ? "high" : undefined}
              className="absolute inset-0 h-full w-full object-cover transition-opacity duration-500"
              style={{ opacity: i === shown ? 1 : 0 }}
            />
          ) : null,
        )}
        {pictures.length === 0 && <div className="absolute inset-0 bg-chalk" />}
        {chapters[shown]?.images[0]?.caption && (
          <p className="absolute bottom-[var(--edge)] left-[var(--edge)] z-10">
            <span className="lp-caption">{chapters[shown].images[0].caption}</span>
          </p>
        )}
      </section>

      <aside className="lp-split-side">
        <h1 className="text-[44px] font-bold uppercase leading-[0.9] tracking-[-0.035em] lg:text-[64px]">History</h1>
        <p className="mt-4 max-w-[46ch] text-[15px] leading-[1.45]">{intro}</p>
        <ol className="mt-8">
          {chapters.map((c, i) => (
            <li key={c.handle}>
              <button
                type="button"
                className="group grid w-full grid-cols-[34px_minmax(0,1fr)_auto] items-start gap-x-2 border-b border-black py-4 text-left first:border-t"
                onPointerEnter={() => setHover(i)}
                onFocus={() => setHover(i)}
                onClick={() => go(c.handle)}
                aria-haspopup="dialog"
              >
                <span className="caps pt-1 text-black/45">{String(i + 1).padStart(2, "0")}</span>
                <span className="min-w-0">
                  {c.eyebrow && <span className="caps block text-black/55">{c.eyebrow}</span>}
                  <span className="mt-0.5 block text-[24px] font-bold uppercase leading-[0.95] tracking-[-0.02em] group-hover:underline group-hover:decoration-2 group-hover:underline-offset-4">
                    {c.title}
                  </span>
                  {c.summary && <span className="mt-2 block text-[13px] leading-snug text-black/65">{c.summary}</span>}
                </span>
                <ArrowUpRight className="mt-1" />
              </button>
            </li>
          ))}
        </ol>
      </aside>

      {open && (
        <Panel open onClose={() => go(null)} title={open.title} slides={open.images.map((img) => ({ url: img.url, caption: img.caption ?? null, alt: img.caption ?? open.title }))} fit="cover">
          {open.eyebrow && <p className="caps mb-4">{open.eyebrow}</p>}
          <RichText text={open.body} className="lp-prose text-[15px]" />
          {chapters[index + 1] && (
            <button type="button" onClick={() => go(chapters[index + 1].handle)} className="lp-row mt-10 border-t border-black">
              <span>
                <span className="block text-black/50">Next chapter</span>
                <span className="mt-1 block text-[20px] tracking-[-0.01em]">{chapters[index + 1].title}</span>
              </span>
              <ArrowRight />
            </button>
          )}
        </Panel>
      )}
    </div>
  )
}
