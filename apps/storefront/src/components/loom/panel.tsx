"use client"

import { useEffect, useRef } from "react"
import { type Slide, Gallery } from "./gallery"
import { CloseIcon } from "./icons"

// A panel over the whole page: pictures on the left, a title and text on the right (like a
// chapter of a book). Esc or the close button returns to the page.
export function Panel({
  open,
  onClose,
  title,
  slides,
  fit = "cover",
  children,
}: {
  open: boolean
  onClose: () => void
  title: string
  slides: Slide[]
  fit?: "contain" | "cover"
  children: React.ReactNode
}) {
  const close = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    if (!open) return
    close.current?.focus()
    const key = (e: KeyboardEvent) => e.key === "Escape" && onClose()
    window.addEventListener("keydown", key)
    document.documentElement.style.overflow = "hidden"
    return () => {
      window.removeEventListener("keydown", key)
      document.documentElement.style.overflow = ""
    }
  }, [open, onClose])
  return (
    <div className="lp-panel" data-open={open ? "" : undefined} role="dialog" aria-modal="true" aria-label={title} aria-hidden={!open}>
      {open && (
        <div className="lp-panel-inner">
          <div className="relative h-[55svh] lg:h-full">{slides.length > 0 ? <Gallery slides={slides} fit={fit} label={title} keyboard /> : <div className="h-full bg-chalk" />}</div>
          <div className="lp-panel-text px-[var(--edge)] pb-16 pt-[var(--edge)]">
            <div className="flex items-start justify-between gap-4 border-b border-line pb-4">
              <h2 className="font-serif text-[32px] font-normal leading-none tracking-[-0.01em] lg:text-[37px]">{title}</h2>
              <button ref={close} type="button" onClick={onClose} className="lp-square shrink-0" aria-label="Close">
                <CloseIcon size={18} />
              </button>
            </div>
            <div className="pt-5">{children}</div>
          </div>
        </div>
      )}
    </div>
  )
}
