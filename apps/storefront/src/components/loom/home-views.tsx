"use client"

import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { useState, useSyncExternalStore } from "react"
import { GridIcon, SpaceIcon } from "./icons"
import { type GridProduct, ProductGrid } from "./product-grid"
import { Space, type SpaceItem } from "./space"

type View = "space" | "grid"
const KEY = "loom_home_view"

const noSubscribe = () => () => {}
const savedView = (): View | null => {
  try {
    const saved = localStorage.getItem(KEY)
    if (saved === "grid" || saved === "space") return saved
    return window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "grid" : null
  } catch {
    return null
  }
}

// The homepage: the collection floating in Space, or laid out in the Grid. The switch at the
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
  const asked: View | null = raw === "grid" || raw === "space" ? raw : null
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
      ) : (
        <div className="pt-[calc(var(--edge)*2+var(--header-h))]">
          <h1 className="sr-only">The collection</h1>
          <ProductGrid products={grid} />
          {footer}
          <div className="h-24" />
        </div>
      )}
      <div className="lp-switch" role="group" aria-label="How to show the collection">
        <button type="button" aria-pressed={view === "space"} onClick={() => choose("space")}>
          <SpaceIcon />
          Space
        </button>
        <button type="button" aria-pressed={view === "grid"} onClick={() => choose("grid")}>
          <GridIcon />
          Grid
        </button>
      </div>
    </>
  )
}
