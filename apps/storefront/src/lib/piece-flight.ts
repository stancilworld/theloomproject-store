"use client"

// Opening a piece from the Grid: its picture lifts out of the square, the page fades to white
// behind it while the product page loads, and the picture glides into its place on that page.
// Works the same whether the product page is ready at once or takes a moment, and on every
// browser. Nothing moves for people who prefer less motion.

type Box = { left: number; top: number; width: number; height: number }

type Flight = {
  handle: string
  picture: HTMLImageElement
  cover: HTMLDivElement
  expires: ReturnType<typeof setTimeout>
}

let flight: Flight | null = null

const EASE = "cubic-bezier(0.22, 0.8, 0.2, 1)"

// Where a contained picture is actually drawn inside its element (object-fit: contain, padding).
const drawnBox = (img: HTMLImageElement): Box => {
  const r = img.getBoundingClientRect()
  const cs = getComputedStyle(img)
  const pl = parseFloat(cs.paddingLeft) || 0
  const pr = parseFloat(cs.paddingRight) || 0
  const pt = parseFloat(cs.paddingTop) || 0
  const pb = parseFloat(cs.paddingBottom) || 0
  const w = r.width - pl - pr
  const h = r.height - pt - pb
  const ratio = img.naturalWidth && img.naturalHeight ? img.naturalWidth / img.naturalHeight : w / Math.max(1, h)
  const fw = Math.min(w, h * ratio)
  const fh = fw / ratio
  return { left: r.left + pl + (w - fw) / 2, top: r.top + pt + (h - fh) / 2, width: fw, height: fh }
}

const place = (el: HTMLElement, b: Box) => {
  el.style.left = `${b.left}px`
  el.style.top = `${b.top}px`
  el.style.width = `${b.width}px`
  el.style.height = `${b.height}px`
}

const end = (f: Flight) => {
  clearTimeout(f.expires)
  f.picture.remove()
  f.cover.remove()
  if (flight === f) flight = null
}

const quiet = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches

// From the grid square: called on click, before the page changes.
export function launch(handle: string, from: HTMLImageElement) {
  if (quiet() || !from.complete || !from.naturalWidth) return
  if (flight) end(flight)

  const cover = document.createElement("div")
  cover.className = "lp-flight-cover"
  const picture = document.createElement("img")
  picture.src = from.currentSrc || from.src
  picture.alt = ""
  picture.className = "lp-flight-piece"
  place(picture, drawnBox(from))
  document.body.append(cover, picture)
  cover.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260, easing: "ease-out", fill: "forwards" })

  // If the page never arrives (offline, an error), put everything back.
  const f: Flight = { handle, picture, cover, expires: setTimeout(() => leave(f), 6000) }
  flight = f
}

const leave = (f: Flight) => {
  f.cover.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200, fill: "forwards" })
  f.picture.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 200, fill: "forwards" }).finished.then(
    () => end(f),
    () => end(f),
  )
}

// On the product page: the first picture there is where the flying one lands.
export function land(handle: string, to: HTMLImageElement) {
  const f = flight
  if (!f || f.handle !== handle) return
  clearTimeout(f.expires)
  to.style.opacity = "0"
  const go = () => {
    const from = f.picture.getBoundingClientRect()
    const target = drawnBox(to)
    const move = f.picture.animate(
      [
        { left: `${from.left}px`, top: `${from.top}px`, width: `${from.width}px`, height: `${from.height}px` },
        { left: `${target.left}px`, top: `${target.top}px`, width: `${target.width}px`, height: `${target.height}px` },
      ],
      { duration: 720, easing: EASE, fill: "forwards" },
    )
    f.cover.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 420, delay: 180, easing: "ease-out", fill: "forwards" })
    const done = () => {
      to.style.opacity = ""
      requestAnimationFrame(() => end(f))
    }
    move.finished.then(done, done)
  }
  // The page's own picture decides the landing size, so wait for it (briefly).
  let started = false
  const once = () => {
    if (started) return
    started = true
    go()
  }
  if (to.complete && to.naturalWidth) requestAnimationFrame(once)
  else {
    setTimeout(once, 600)
    to.addEventListener("load", once, { once: true })
  }
}

export const flying = () => !!flight
