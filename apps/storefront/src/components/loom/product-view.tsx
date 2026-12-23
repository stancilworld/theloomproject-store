"use client"

import { useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, useTransition } from "react"
import { flushSync } from "react-dom"
import { NotifyMe } from "@/components/notify-me"
import { SaleCountdown } from "@/components/sale-countdown"
import { addToCart } from "@/lib/cart"
import { notifyCartChanged } from "@/lib/cart-events"
import { formatPrice } from "@/lib/format"
import { land } from "@/lib/piece-flight"
import { notifyVariantSelected } from "@/lib/product-events"
import { track } from "@/lib/tracking/engine"
import type { Slide } from "./gallery"
import { openBag } from "./shell"

export type PVVariant = {
  id: string
  title: string | null
  sku: string | null
  colour: string | null
  material: string | null
  price: number | null
  was: number | null
  inStock: boolean
  maxQty: number
  images: string[]
}

export type PVPanel = { key: string; label: string; title: string; slides?: Slide[]; fit?: "contain" | "cover"; content: React.ReactNode }

export type ProductViewProps = {
  product: { id: string; title: string; subtitle: string | null; handle: string; category: string | null }
  variants: PVVariant[]
  colours: { name: string; hex: string | null }[]
  materials: string[]
  images: string[]
  currency: string
  designer: { name: string; handle: string } | null
  year: number | null
  leadTime: string | null
  makeDays: number | null
  info: { dispatch_days: number; transit_days: number; dispatch_from: string; in_carts: number | null; sale_ends_at: string | null; back_in_stock: boolean }
  taxNote: string
  description: React.ReactNode
  panels: PVPanel[]
}

// The sections that open from the boxed buttons under the description, in this order.
const SHOWN = ["details", "care", "delivery"]
// How many colours show before the rest fold into a "+N" square.
const COLOURS_SHOWN = 5

// The product page: a row of four tall pictures across the page (the chosen colour's), the
// colours as small squares under them, a line, then the name, price and description, boxed
// buttons that open the details, and Add to Bag.
export function ProductView(p: ProductViewProps) {
  const first = p.variants.find((v) => v.inStock) ?? p.variants[0]
  const [colour, setColour] = useState<string | null>(first?.colour ?? null)
  const [material, setMaterial] = useState<string | null>(first?.material ?? null)
  const [allColours, setAllColours] = useState(false)
  const [panel, setPanel] = useState<string | null>(null)
  const [pending, start] = useTransition()
  const [error, setError] = useState("")

  // A link to one version (?variant=…, e.g. from Google Shopping) opens with it chosen.
  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get("variant")
    const v = id ? p.variants.find((x) => x.id === id) : undefined
    if (v) {
      // eslint-disable-next-line react-hooks/set-state-in-effect -- read once from the address
      setColour(v.colour)
      setMaterial(v.material)
    }
  }, [p.variants])

  const selected = useMemo(
    () => (p.variants.length === 1 ? p.variants[0] : (p.variants.find((v) => v.colour === colour && v.material === material) ?? p.variants.find((v) => v.colour === colour))),
    [p.variants, colour, material],
  )

  useEffect(() => {
    if (selected?.id) notifyVariantSelected(selected.id)
  }, [selected?.id])

  useEffect(() => {
    const v = selected ?? p.variants[0]
    track("ViewContent", {
      value: v?.price ?? null,
      currency: p.currency.toUpperCase(),
      items: [
        {
          product_id: p.product.id,
          variant_id: v?.id ?? null,
          sku: v?.sku ?? null,
          name: p.product.title,
          variant: v?.title ?? null,
          category: p.product.category,
          price: v?.price ?? null,
          quantity: 1,
        },
      ],
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per product
  }, [p.product.id])

  // Pictures: the chosen colour's, else the product's general ones.
  const slides: Slide[] = useMemo(() => {
    const own = p.variants.find((v) => v.colour === colour && v.images.length)?.images ?? []
    const list = own.length ? own : p.images
    return list.map((url, i) => ({ url, alt: `${p.product.title}${colour ? `, ${colour}` : ""} (${i + 1})` }))
  }, [p.variants, p.images, colour, p.product.title])

  const thumbOf = (c: string) => p.variants.find((v) => v.colour === c && v.images.length)?.images[0] ?? null
  const price = selected?.price ?? null
  const was = selected?.was ?? null
  const onSale = price !== null && was !== null && price < was
  const soldOut = !!selected && !selected.inStock
  const quantity = 1

  const add = () => {
    if (!selected || soldOut) return
    setError("")
    start(async () => {
      try {
        await addToCart(selected.id, quantity)
        notifyCartChanged()
        track("AddToCart", {
          value: (selected.price ?? 0) * quantity,
          currency: p.currency.toUpperCase(),
          items: [
            { product_id: p.product.id, variant_id: selected.id, sku: selected.sku, name: p.product.title, variant: selected.title, category: p.product.category, price: selected.price, quantity },
          ],
        })
        openBag()
      } catch {
        setError("It couldn't be added to your bag. Please try again.")
      }
    })
  }

  const current = p.panels.find((x) => x.key === panel)
  // Opening a detail turns the page into two columns on computers (and it stays so); the same
  // button again closes the detail. The change is animated where the browser can.
  const [opened, setSplit] = useState(false)
  // Two columns only while the screen is wide enough; narrowing the window (or turning a
  // tablet) goes back to one column with the detail under the buttons.
  const roomy = useSyncExternalStore(watchWide, isWide, () => false)
  const split = opened && roomy
  const openPanel = (key: string) => {
    const next = panel === key ? null : key
    const wide = window.matchMedia("(min-width: 1024px)").matches
    const change = () =>
      flushSync(() => {
        setPanel(next)
        if (wide) setSplit(true)
      })
    const doc = document as Document & { startViewTransition?: (cb: () => void) => unknown }
    if (wide && !split && doc.startViewTransition && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) doc.startViewTransition(change)
    else change()
  }
  const buttons = SHOWN.map((k) => p.panels.find((x) => x.key === k)).filter((x): x is PVPanel => !!x)

  // A piece opened from the Grid flies into the first picture here (lib/piece-flight).
  const firstPic = useRef<HTMLImageElement>(null)
  useLayoutEffect(() => {
    if (firstPic.current) land(p.product.handle, firstPic.current)
  }, [p.product.handle])

  const colours = allColours || p.colours.length <= COLOURS_SHOWN ? p.colours : p.colours.slice(0, COLOURS_SHOWN - 1)
  const hidden = p.colours.length - colours.length
  const name = `${p.product.title}${colour && p.colours.length > 1 ? ` ${colour}` : ""}`

  // The pieces of the page, laid out one way at first and another once a detail is open.
  const picsEl = (
    <section className="lp-pp-pics" data-count={Math.min(slides.length, 4)} aria-label={`${p.product.title} pictures`}>
      {slides.slice(0, 4).map((s, i) => (
        <figure key={s.url} className="lp-pp-pic" style={{ viewTransitionName: `lp-pp-pic-${i}` }}>
          {/* eslint-disable-next-line @next/next/no-img-element -- product pictures, shown whole or filling the frame */}
          <img ref={i === 0 ? firstPic : undefined} src={s.url} alt={s.alt ?? ""} loading={i < 2 ? "eager" : "lazy"} fetchPriority={i === 0 ? "high" : undefined} data-fit={fitOf(s.url, i)} />
        </figure>
      ))}
    </section>
  )
  const coloursEl = (
    <>
      {p.colours.length > 1 && (
        <fieldset className="lp-pp-colours" style={{ viewTransitionName: "lp-pp-colours" }}>
          <legend className="sr-only">Colour: {colour}</legend>
          {colours.map((c) => {
            const thumb = thumbOf(c.name)
            const active = c.name === colour
            return (
              <button key={c.name} type="button" aria-label={c.name} aria-pressed={active} title={c.name} onClick={() => setColour(c.name)} className="lp-pp-swatch">
                {thumb ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={thumb} alt="" />
                ) : (
                  <span style={{ background: c.hex ?? "#ddd" }} />
                )}
              </button>
            )
          })}
          {hidden > 0 && (
            <button type="button" className="lp-pp-swatch lp-pp-more" onClick={() => setAllColours(true)} aria-label={`Show ${hidden} more colours`}>
              {thumbOf(p.colours[COLOURS_SHOWN - 1].name) && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={thumbOf(p.colours[COLOURS_SHOWN - 1].name) ?? ""} alt="" />
              )}
              <span>+{hidden}</span>
            </button>
          )}
        </fieldset>
      )}
    </>
  )
  const headEl = (
    <div className="lp-pp-head" style={{ viewTransitionName: "lp-pp-head" }}>
      <h1 className="lp-pp-name">{name}</h1>
      <p className="lp-pp-price">
        {onSale && <span className="mr-2 text-black/45 line-through">{formatPrice(was, p.currency)}</span>}
        {soldOut ? "Sold out" : formatPrice(price, p.currency)} <span className="text-black/70">({p.currency === "inr" ? "Taxes included" : "Import duties paid on delivery"})</span>
      </p>
      {(onSale && p.info.sale_ends_at) || p.info.in_carts ? (
        <p className="mt-1 text-[13px] font-semibold text-love">
          {p.info.in_carts ? `In ${p.info.in_carts}+ bags` : ""}
          {onSale && p.info.sale_ends_at && (
            <>
              {p.info.in_carts ? " · " : ""}
              <SaleCountdown endsAt={p.info.sale_ends_at} />
            </>
          )}
        </p>
      ) : null}

      <div className="lp-pp-desc">{p.description}</div>

      {p.materials.length > 1 && (
        <fieldset className="mt-5 flex flex-wrap items-center gap-2">
          <legend className="sr-only">Frame</legend>
          {p.materials.map((m) => (
            <button key={m} type="button" aria-pressed={m === material} onClick={() => setMaterial(m)} className="lp-pp-box aria-pressed:bg-black aria-pressed:text-white">
              {m}
            </button>
          ))}
        </fieldset>
      )}
    </div>
  )
  const buttonsEl = (
    <div className="flex flex-wrap gap-2">
      {buttons.map((x) => (
        <button key={x.key} type="button" className="lp-pp-box lp-pp-tab" aria-pressed={panel === x.key} aria-expanded={panel === x.key} onClick={() => openPanel(x.key)}>
          {x.label}
        </button>
      ))}
    </div>
  )
  const addEl = (
    <div className="lp-pp-buy" style={{ viewTransitionName: "lp-pp-buy" }}>
      {soldOut ? (
        <div className="lp-pp-sold">
          <p className="text-[14px] font-medium">This version is sold out.</p>
          {p.info.back_in_stock && selected && <NotifyMe key={selected.id} variantId={selected.id} />}
        </div>
      ) : (
        <button type="button" onClick={add} disabled={!selected || pending} className="lp-pp-add">
          {pending ? "Adding…" : "Add to Bag"}
        </button>
      )}
      {error && <p className="mt-2 text-right text-[13px] text-love">{error}</p>}
    </div>
  )
  const detailEl = current && (
    <section className="lp-pp-detail" aria-live="polite">
      <h2>{current.title}</h2>
      <div className="lp-pp-detail-body">{current.content}</div>
    </section>
  )

  // Two columns once a detail is open (computers): the pictures two by two on the left,
  // everything else on the right with the detail under its button.
  if (split) {
    return (
      <div className="lp-pp" data-split="">
        <div className="lp-pp-left">{picsEl}</div>
        <div className="lp-pp-right">
          {headEl}
          {coloursEl}
          <div className="mt-6">{buttonsEl}</div>
          {detailEl}
          {addEl}
        </div>
      </div>
    )
  }

  return (
    <div className="lp-pp">
      {picsEl}
      {coloursEl}
      <div className="lp-pp-info lp-rise-in">
        {headEl}
        <div className="lp-pp-actions">
          {buttonsEl}
          {addEl}
        </div>
        {detailEl}
      </div>
      <div className="lp-pp-dock">{addEl}</div>
    </div>
  )
}

const WIDE = "(min-width: 1024px)"
const isWide = () => window.matchMedia(WIDE).matches
const watchWide = (change: () => void) => {
  const m = window.matchMedia(WIDE)
  m.addEventListener("change", change)
  return () => m.removeEventListener("change", change)
}

// The first picture is the piece on its own, shown whole on grey. Photographs after it (JPEG)
// fill their frame; cut-outs (PNG, WebP) are shown whole.
function fitOf(url: string, i: number): "contain" | "cover" {
  if (i === 0) return "contain"
  return /\.jpe?g(\?|$)/i.test(url) ? "cover" : "contain"
}
