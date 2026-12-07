"use client"

import type { HttpTypes } from "@medusajs/types"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useEffect, useTransition } from "react"
import { removeLine, setLineSelected, updateLine } from "@/lib/cart"
import { notifyCartChanged } from "@/lib/cart-events"
import { formatPrice } from "@/lib/format"
import { useList } from "@/lib/list"
import { track } from "@/lib/tracking/engine"
import { cartItems, lineItem } from "@/lib/tracking/items"
import { ListStrip } from "./list-cards"

type Line = HttpTypes.StoreCartLineItem

export const isSelected = (line: Line) => !(line.metadata as { unselected?: boolean } | null)?.unselected

// One piece in the bag: the picture, the name and version, how many, and what it costs. The
// square on the left says whether it's bought now (ticked) or kept in the bag for later.
function Item({ line, currency, onChange }: { line: Line; currency: string; onChange: (fn: () => Promise<void>) => void }) {
  const list = useList()
  const selected = isSelected(line)
  const removed = () => track("RemoveFromCart", { value: Number(line.unit_price ?? 0) * line.quantity, currency: currency.toUpperCase(), items: [lineItem(line)] })
  return (
    <li className={`grid grid-cols-[28px_92px_minmax(0,1fr)] gap-x-3 border-b border-black py-4 sm:grid-cols-[28px_132px_minmax(0,1fr)_auto] sm:gap-x-5 ${selected ? "" : "text-black/55"}`}>
      <button
        type="button"
        role="checkbox"
        aria-checked={selected}
        aria-label={`Buy ${line.product_title} now`}
        title={selected ? "In this order" : "Kept for later"}
        onClick={() => onChange(() => setLineSelected(line.id, !selected))}
        className="mt-1 flex h-[18px] w-[18px] items-center justify-center border border-black"
      >
        {selected && <span className="h-[10px] w-[10px] bg-black" />}
      </button>
      <Link href={`/products/${line.product_handle}`} className="relative aspect-square w-full border border-black bg-white">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {line.thumbnail && <img src={line.thumbnail} alt="" className="absolute inset-[6%] h-[88%] w-[88%] object-contain" />}
      </Link>
      <div className="flex min-w-0 flex-col">
        <Link href={`/products/${line.product_handle}`} className="text-[20px] font-bold uppercase leading-[0.95] tracking-[-0.02em] lg:text-[26px]">
          {line.product_title}
        </Link>
        {line.variant_title && line.variant_title !== "Default" && <p className="caps mt-1.5 text-black/60">{line.variant_title}</p>}
        {!selected && <p className="mt-1 text-[12px]">Kept in the bag for later: tick the square to buy it now.</p>}
        <div className="mt-auto flex flex-wrap items-center gap-x-5 gap-y-2 pt-4">
          <div className="flex h-9 items-center border border-black text-black">
            <button type="button" aria-label="One less" className="h-full w-9 hover:bg-chalk" onClick={() => onChange(() => updateLine(line.id, line.quantity - 1))}>
              −
            </button>
            <span className="w-8 text-center text-[13px] font-bold" aria-label={`Quantity ${line.quantity}`}>
              {line.quantity}
            </span>
            <button type="button" aria-label="One more" className="h-full w-9 hover:bg-chalk" onClick={() => onChange(() => updateLine(line.id, line.quantity + 1))}>
              +
            </button>
          </div>
          <button
            type="button"
            className="caps underline underline-offset-4"
            onClick={() => {
              removed()
              onChange(() => removeLine(line.id))
            }}
          >
            Remove
          </button>
          <button
            type="button"
            className="caps underline underline-offset-4"
            onClick={() =>
              onChange(async () => {
                removed()
                list.add(line.product_id!, line.variant_id ?? null)
                await removeLine(line.id)
              })
            }
          >
            Save for later
          </button>
        </div>
      </div>
      <p className="col-start-3 mt-3 text-[15px] font-bold sm:col-start-4 sm:mt-0 sm:text-right">{formatPrice(line.total ?? line.unit_price * line.quantity, currency)}</p>
    </li>
  )
}

function Totals({ lines, currency }: { lines: Line[]; currency: string }) {
  const chosen = lines.filter(isSelected)
  const count = chosen.reduce((n, l) => n + l.quantity, 0)
  const sum = (f: (l: Line) => number) => chosen.reduce((n, l) => n + f(l), 0)
  const total = sum((l) => l.total ?? l.unit_price * l.quantity)
  const full = sum((l) => (l.compare_at_unit_price ?? l.unit_price) * l.quantity)
  const saving = Math.max(0, full - total)
  const tax = sum((l) => l.tax_total ?? 0)
  const india = currency === "inr"
  return (
    <aside className="h-fit border border-black lg:sticky lg:top-[calc(var(--header-h)+var(--edge)*2)]" aria-labelledby="bag-total">
      <h2 id="bag-total" className="caps border-b border-black px-4 py-3">
        Order · {count} {count === 1 ? "piece" : "pieces"}
      </h2>
      <dl className="space-y-2.5 px-4 py-4 text-[13px]">
        {saving > 0 && (
          <div className="flex justify-between">
            <dt>Before the sale</dt>
            <dd>{formatPrice(full, currency)}</dd>
          </div>
        )}
        {saving > 0 && (
          <div className="flex justify-between">
            <dt>You save</dt>
            <dd>− {formatPrice(saving, currency)}</dd>
          </div>
        )}
        {india && (
          <div className="flex justify-between">
            <dt>GST (included)</dt>
            <dd>{formatPrice(tax, currency)}</dd>
          </div>
        )}
        <div className="flex justify-between">
          <dt>Delivery</dt>
          <dd>{india ? "Free" : "At checkout"}</dd>
        </div>
      </dl>
      <div className="flex items-baseline justify-between border-t border-black px-4 py-4">
        <span className="caps">Total</span>
        <span className="text-[24px] font-bold tracking-[-0.02em]">{formatPrice(total, currency)}</span>
      </div>
      <div className="px-4 pb-4">
        {count > 0 ? (
          <Link href="/checkout" className="btn btn-solid w-full">
            Checkout
          </Link>
        ) : (
          <p className="caps flex h-12 items-center justify-center bg-chalk text-black/55">Tick a piece to check out</p>
        )}
        <p className="mt-3 text-[12px] leading-snug text-black/60">
          {india ? "Cash on delivery, UPI, cards and net banking." : "International cards through Razorpay or PayU. Import duties are paid on delivery."}{" "}
          <Link href="/contact" className="underline underline-offset-2">
            Questions? Write to us
          </Link>
        </p>
      </div>
    </aside>
  )
}

export function BagView({ cart }: { cart: HttpTypes.StoreCart | null }) {
  // The bag was looked at (once per visit to the page).
  const cartId = cart?.id
  useEffect(() => {
    if (cart?.items?.length) track("ViewCart", { value: Number(cart.total ?? 0), currency: (cart.currency_code ?? "inr").toUpperCase(), items: cartItems(cart) })
    // eslint-disable-next-line react-hooks/exhaustive-deps -- once per bag page view
  }, [cartId])
  const router = useRouter()
  const [pending, start] = useTransition()
  const currency = cart?.currency_code ?? "inr"
  const lines = [...(cart?.items ?? [])].sort((a, b) => String(a.created_at).localeCompare(String(b.created_at)))
  const run = (fn: () => Promise<void>) =>
    start(async () => {
      await fn()
      notifyCartChanged()
      router.refresh()
    })

  return (
    <div className={pending ? "opacity-60 transition-opacity" : ""}>
      {lines.length ? (
        <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-12">
          <ul className="border-t border-black">
            {lines.map((l) => (
              <Item key={l.id} line={l} currency={currency} onChange={run} />
            ))}
          </ul>
          <div className="mt-10 lg:mt-0">
            <Totals lines={lines} currency={currency} />
          </div>
        </div>
      ) : (
        <div className="py-6">
          <p className="text-[16px]">Your bag is empty.</p>
          <Link href="/shop" className="btn btn-solid mt-5">
            See the collection
          </Link>
        </div>
      )}
      <ListStrip />
    </div>
  )
}
