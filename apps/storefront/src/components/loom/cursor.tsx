"use client"

import { useEffect, useRef, useState, useSyncExternalStore } from "react"

type Label = { title: string; sub: string | null; big: boolean }

// The label that follows the pointer over products, designers and exhibitions. Any element
// with data-cursor-title (and optionally data-cursor-sub, data-cursor-big) shows it. Only on
// devices with a real mouse; on phones the tiles show their own captions.
//
// Things can also move under a still pointer (the Space homepage): while
// window.__loomCursorPoll is set, the label is re-checked every frame.
declare global {
  interface Window {
    __loomCursorPoll?: boolean
  }
}

const read = (el: Element | null): Label | null => {
  const t = el?.closest<HTMLElement>("[data-cursor-title]")
  if (!t) return null
  return { title: t.dataset.cursorTitle ?? "", sub: t.dataset.cursorSub || null, big: t.dataset.cursorBig !== undefined }
}

const FINE = "(hover: hover) and (pointer: fine)"
const watchPointer = (change: () => void) => {
  const m = window.matchMedia(FINE)
  m.addEventListener("change", change)
  return () => m.removeEventListener("change", change)
}

export function CursorLabel() {
  const box = useRef<HTMLDivElement>(null)
  const [label, setLabel] = useState<Label | null>(null)
  const enabled = useSyncExternalStore(watchPointer, () => window.matchMedia(FINE).matches, () => false)

  useEffect(() => {
    if (!enabled) return
    let x = -100
    let y = -100
    let raf = 0
    let current = ""
    const apply = (l: Label | null) => {
      const key = l ? `${l.title}|${l.sub}|${l.big}` : ""
      if (key !== current) {
        current = key
        setLabel(l)
      }
    }
    const frame = () => {
      raf = 0
      if (box.current) box.current.style.transform = `translate3d(${x}px, ${y}px, 0)`
      if (window.__loomCursorPoll) {
        apply(read(document.elementFromPoint(x, y)))
        raf = requestAnimationFrame(frame)
      }
    }
    const kick = () => {
      if (!raf) raf = requestAnimationFrame(frame)
    }
    const move = (e: PointerEvent) => {
      x = e.clientX
      y = e.clientY
      apply(read(e.target as Element))
      kick()
    }
    const leave = () => apply(null)
    // A click opens something else: the label goes until the pointer moves again.
    window.addEventListener("click", leave)
    window.addEventListener("pointermove", move, { passive: true })
    document.documentElement.addEventListener("pointerleave", leave)
    window.addEventListener("blur", leave)
    window.addEventListener("loom:cursor-poll", kick)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener("click", leave)
      window.removeEventListener("pointermove", move)
      document.documentElement.removeEventListener("pointerleave", leave)
      window.removeEventListener("blur", leave)
      window.removeEventListener("loom:cursor-poll", kick)
    }
  }, [enabled])

  if (!enabled) return null
  return (
    <div ref={box} className="lp-cursor" data-on={label ? "" : undefined} data-big={label?.big ? "" : undefined} aria-hidden="true">
      <div className="lp-cursor-box">
        <span className="lp-cursor-title">{label?.title}</span>
        {label?.sub && <span className="lp-cursor-sub">{label.sub}</span>}
      </div>
    </div>
  )
}
