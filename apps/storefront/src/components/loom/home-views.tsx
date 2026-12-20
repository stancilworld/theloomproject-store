"use client"

import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { useState, useSyncExternalStore } from "react"
import { type GridProduct, ProductGrid } from "./product-grid"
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
          <h1 className="sr-only">The collection</h1>
          <ProductGrid products={grid} />
          {footer}
          <div className="h-24" />
        </div>
      )}
      <div className="lp-switch" role="group" aria-label="How to show the collection">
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
