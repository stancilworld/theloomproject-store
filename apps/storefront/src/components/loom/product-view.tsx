"use client"

import Link from "next/link"
import { useEffect, useMemo, useState, useSyncExternalStore, useTransition } from "react"
import { NotifyMe } from "@/components/notify-me"
import { SaleCountdown } from "@/components/sale-countdown"
import { addToCart } from "@/lib/cart"
import { notifyCartChanged } from "@/lib/cart-events"
import { arrivalDate, formatArrival, indiaToday } from "@/lib/delivery-date"
import { formatPrice } from "@/lib/format"
import { notifyVariantSelected } from "@/lib/product-events"
import { track } from "@/lib/tracking/engine"
import { type Slide, Gallery } from "./gallery"
import { BackButton } from "./back-button"
import { ArrowUpRight } from "./icons"
import { Panel } from "./panel"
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

const noSubscribe = () => () => {}

// The product page: the pictures on the left (they change with the colour), and on the right
// the name, maker, colours and materials, the description, rows that open the details, and
// the Add to bag button that stays in view.
export function ProductView(p: ProductViewProps) {
  const today = useSyncExternalStore(
    noSubscribe,
    () => indiaToday(Date.now()),
    () => null,
  )
  const first = p.variants.find((v) => v.inStock) ?? p.variants[0]
  const [colour, setColour] = useState<string | null>(first?.colour ?? null)
  const [material, setMaterial] = useState<string | null>(first?.material ?? null)
  const [qty, setQty] = useState(1)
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
  const limit = selected?.maxQty ?? 1
  const quantity = Math.min(qty, limit)
  const soldOut = !!selected && !selected.inStock
  const days = (p.makeDays ?? p.info.dispatch_days) + p.info.transit_days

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

  return (
    <div className="lp-split">
      <section className="lp-split-media" aria-label="Pictures">
        <BackButton fallback="/shop" />
        <Gallery key={colour ?? "all"} slides={slides} label={`${p.product.title} pictures`} priority keyboard share={p.product.handle} />
      </section>

      <aside className="lp-split-side lp-rise-in">
        <h1 className="text-[34px] font-bold leading-[1.05] tracking-[-0.02em] lg:text-[40px]">{p.product.title}</h1>
        <div className="mt-3 flex items-baseline justify-between gap-4">
          <p className="caps">{p.product.subtitle}</p>
          <p className="caps whitespace-nowrap">
            {onSale && <span className="mr-2 font-medium text-black/45 line-through">{formatPrice(was, p.currency)}</span>}
            {soldOut ? "Sold out" : formatPrice(price, p.currency)}
          </p>
        </div>
        {(p.designer || p.year) && (
          <div className="mt-2 flex items-baseline justify-between gap-4">
            {p.designer ? (
              <Link href={`/designers/${p.designer.handle}`} className="caps hover:underline">
                {p.designer.name}
              </Link>
            ) : (
              <span />
            )}
            {p.year && <span className="caps">{p.year}</span>}
          </div>
        )}
        {(onSale && p.info.sale_ends_at) || p.info.in_carts ? (
          <p className="mt-2 text-[12px] font-semibold text-love">
            {p.info.in_carts ? `In ${p.info.in_carts}+ bags` : ""}
            {onSale && p.info.sale_ends_at && (
              <>
                {p.info.in_carts ? " · " : ""}
                <SaleCountdown endsAt={p.info.sale_ends_at} />
              </>
            )}
          </p>
        ) : null}

        {p.colours.length > 0 && (
          <fieldset className="mt-5 border-t border-black pt-4">
            <legend className="caps float-left mb-3 w-full">
              Colour: <span className="font-semibold normal-case tracking-normal">{colour}</span>
            </legend>
            <div className="clear-both flex flex-wrap gap-2">
              {p.colours.map((c) => {
                const thumb = thumbOf(c.name)
                const active = c.name === colour
                return (
                  <button
                    key={c.name}
                    type="button"
                    aria-label={c.name}
                    aria-pressed={active}
                    onClick={() => setColour(c.name)}
                    className={`relative h-[58px] w-[58px] border bg-white ${active ? "border-black" : "border-transparent hover:border-black/40"}`}
                  >
                    {thumb ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={thumb} alt="" className="absolute inset-[6%] h-[88%] w-[88%] object-contain" />
                    ) : (
                      <span className="absolute inset-[18%]" style={{ background: c.hex ?? "#ddd" }} />
                    )}
                    {active && <span className="absolute -bottom-[5px] left-0 right-0 h-[2px] bg-black" />}
                  </button>
                )
              })}
            </div>
          </fieldset>
        )}

        {p.materials.length > 1 && (
          <fieldset className="mt-5">
            <legend className="caps mb-2">Frame</legend>
            <div className="flex flex-wrap">
              {p.materials.map((m, i) => (
                <button
                  key={m}
                  type="button"
                  aria-pressed={m === material}
                  onClick={() => setMaterial(m)}
                  className={`caps h-10 border border-black px-4 ${i > 0 ? "-ml-px" : ""} ${m === material ? "bg-black text-white" : "bg-white hover:bg-chalk"}`}
                >
                  {m}
                </button>
              ))}
            </div>
          </fieldset>
        )}
        {p.materials.length === 1 && <p className="caps mt-4 text-black/55">Frame: {p.materials[0]}</p>}

        <div className="lp-prose product-desc mt-6 text-[13.5px]">{p.description}</div>

        {p.panels.length > 0 && (
          <div className="mt-7">
            {p.panels.map((x) => (
              <button key={x.key} type="button" className="lp-row" onClick={() => setPanel(x.key)} aria-haspopup="dialog">
                {x.label}
                <ArrowUpRight />
              </button>
            ))}
          </div>
        )}

        <ul className="mt-5 space-y-1 text-[12px] text-black/65">
          {p.leadTime && <li>{p.leadTime}</li>}
          {today !== null && selected && !soldOut && p.currency === "inr" && (
            <li>
              Arrives by <span className="font-semibold text-black">{formatArrival(arrivalDate(today, days))}</span> if you order today
            </li>
          )}
          {p.info.dispatch_from && <li>Made and dispatched from {p.info.dispatch_from}</li>}
          <li>{p.taxNote}</li>
        </ul>

        {/* The buy box stays in view at the bottom of the column. */}
        <div className="sticky bottom-0 z-10 -mx-[var(--edge)] mt-8 border-t border-black bg-white px-[var(--edge)] pb-[var(--edge)] pt-4">
          {soldOut ? (
            <>
              <p className="caps">This version is sold out.</p>
              {p.info.back_in_stock && selected && <NotifyMe key={selected.id} variantId={selected.id} />}
            </>
          ) : (
            <div className="flex gap-2">
              {limit > 1 && (
                <label className="relative">
                  <span className="sr-only">Quantity</span>
                  <select value={quantity} onChange={(e) => setQty(Number(e.target.value))} className="h-[52px] w-[72px] appearance-none border border-black bg-white pl-4 text-[15px] font-semibold">
                    {Array.from({ length: limit }, (_, i) => i + 1).map((n) => (
                      <option key={n} value={n}>
                        {n}
                      </option>
                    ))}
                  </select>
                  <span aria-hidden="true" className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-[10px]">
                    ▼
                  </span>
                </label>
              )}
              <button type="button" onClick={add} disabled={!selected || pending} className="btn btn-solid h-[52px] flex-1 disabled:opacity-60">
                {pending ? "Adding…" : `Add to bag${price !== null ? ` — ${formatPrice(price * quantity, p.currency)}` : ""}`}
              </button>
            </div>
          )}
          {error && <p className="mt-2 text-[13px] text-love">{error}</p>}
          <Link href={`/contact?about=${encodeURIComponent(p.product.title)}`} className="caps mt-3 inline-block underline underline-offset-4">
            Ask about this piece
          </Link>
        </div>
      </aside>

      {current && (
        <Panel open onClose={() => setPanel(null)} title={current.title} slides={current.slides ?? slides} fit={current.fit ?? (current.slides ? "cover" : "contain")}>
          {current.content}
        </Panel>
      )}
    </div>
  )
}
