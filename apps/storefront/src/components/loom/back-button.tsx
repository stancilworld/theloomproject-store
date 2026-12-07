"use client"

import { useRouter } from "next/navigation"
import { ArrowLeft } from "./icons"

// The square Back button on the picture of split pages (large screens): back where the
// visitor came from, or to `fallback` on a page opened in a new tab.
export function BackButton({ fallback }: { fallback: string }) {
  const router = useRouter()
  return (
    <button
      type="button"
      onClick={() => (window.history.length > 1 ? router.back() : router.push(fallback))}
      className="lp-square absolute left-[var(--edge)] top-[var(--edge)] z-10 max-lg:hidden"
      aria-label="Back"
    >
      <ArrowLeft />
    </button>
  )
}
