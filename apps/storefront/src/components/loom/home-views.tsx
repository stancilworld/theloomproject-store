"use client"

import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { useEffect, useRef, useState, useSyncExternalStore } from "react"
import { HomeGrid } from "./home-grid"
import type { GridProduct } from "./product-grid"
import { Scenes } from "./scenes"
import { Space, type SpaceItem } from "./space"

type View = "space" | "scenes" | "grid"
const VIEWS: View[] = ["space", "scenes", "grid"]
const KEY = "loom_home_view"

const noSubscribe = () => () => {}
const savedView = (): View | null => {
  try {
    const saved = localStorage.getItem(KEY)
    if (VIEWS.includes(saved as View)) return saved as View
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "grid" : null
  } catch {
    return null
  }
}

// The homepage: the collection floating in Space, one piece at a time in Scenes, or laid
// out in the Grid. The switch at the
// bottom changes between them; the choice is remembered on this device.
export function HomeViews({
  space,
  grid,
  logo,
  intro,
  footer,
}: {
  space: SpaceItem[]
  grid: GridProduct[]
  logo: string | null
  intro: { title: string | null; body: string | null }
  footer: React.ReactNode
}) {
  const params = useSearchParams()
  const router = useRouter()
  const pathname = usePathname()
  const raw = params.get("view")
  const asked: View | null = VIEWS.includes(raw as View) ? (raw as View) : null
  // The last choice on this device (or the Grid for people who prefer less motion).
  const saved = useSyncExternalStore(noSubscribe, savedView, () => null)
  const [chosen, setChosen] = useState<View | null>(null)
  const view: View = asked ?? chosen ?? saved ?? "space"

  // The switch steps aside while the footer is in view, so it never covers its links.
  const switchRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const foot = document.querySelector("footer")
    const sw = switchRef.current
    if (!foot || !sw) return
    const io = new IntersectionObserver(([e]) => sw.toggleAttribute("data-away", e.isIntersecting), { rootMargin: "0px 0px -40px 0px" })
    io.observe(foot)
    return () => io.disconnect()
  }, [view])

  const choose = (v: View) => {
    setChosen(v)
    try {
      localStorage.setItem(KEY, v)
    } catch {}
    if (asked) router.replace(pathname, { scroll: false })
    window.scrollTo({ top: 0 })
  }

  return (
    <>
      {view === "space" ? (
        <Space items={space} logo={logo} intro={intro} />
      ) : view === "scenes" ? (
        <Scenes products={grid} />
      ) : (
        <div className="pt-[var(--bar-h)]">
          <HomeGrid products={grid} />
          {footer}
          <div className="h-24" />
        </div>
      )}
      <div ref={switchRef} className="lp-switch" role="group" aria-label="How to show the collection">
        <button type="button" aria-pressed={view === "space"} onClick={() => choose("space")}>
          Space
        </button>
        <button type="button" aria-pressed={view === "scenes"} onClick={() => choose("scenes")}>
          Scenes
        </button>
        <button type="button" aria-pressed={view === "grid"} onClick={() => choose("grid")}>
          Grid
        </button>
      </div>
    </>
  )
}
