"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useEffect, useState, useTransition } from "react"
import { addToCart } from "@/lib/cart"
import { notifyCartChanged } from "@/lib/cart-events"
import { formatPrice } from "@/lib/format"
import { useList } from "@/lib/list"
import { getListCards, type ListCard } from "@/lib/list-actions"

// Loads product details for everything the visitor saved.
export function useListCards() {
  const { items, ready } = useList()
  const [cards, setCards] = useState<ListCard[] | null>(null)
  const key = items.map((i) => `${i.productId}:${i.variantId}`).join(",")

  useEffect(() => {
    if (!ready) {
      return
    }
    let live = true
    getListCards(items.map(({ productId, variantId }) => ({ productId, variantId })))
      .then((c) => live && setCards(c))
      .catch(() => live && setCards([]))
    return () => {
      live = false
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- `key` captures the items
  }, [key, ready])

  return cards
}

// "Add to bag": moves a saved piece into the bag (or opens the product to choose a version).
export function useTossIn() {
  const list = useList()
  const router = useRouter()
  const [busy, setBusy] = useState<string | null>(null)
  const [, start] = useTransition()

  const toss = (card: ListCard) => {
    if (!card.variantId) {
      router.push(`/products/${card.handle}`)
      return
    }
    setBusy(card.productId + card.variantId)
    start(async () => {
      try {
        await addToCart(card.variantId!, 1)
        notifyCartChanged()
        list.remove(card.productId, card.variantId)
        router.refresh()
      } finally {
        setBusy(null)
      }
    })
  }
  return { toss, busy }
}

// A saved piece as a square cell of the grid, with "Add to bag" and a cross to forget it.
export function ListCell({ card, onToss, busy }: { card: ListCard; onToss: () => void; busy: boolean }) {
  const list = useList()
  const href = `/products/${card.handle}`
  return (
    <article className="lp-cell group">
      <Link href={href} aria-label={card.title} className="absolute inset-0">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {card.thumbnail && <img src={card.thumbnail} alt="" data-on="" className="lp-cell-img" />}
      </Link>
      <button
        type="button"
        aria-label={`Remove ${card.title} from Saved`}
        onClick={() => list.remove(card.productId, card.variantId)}
        className="lp-square absolute right-2 top-2 z-10 h-8 w-8 text-[18px] leading-none"
      >
        ×
      </button>
      <div className="absolute inset-x-0 bottom-0 z-10 flex items-end justify-between gap-2 p-2.5">
        <div className="min-w-0">
          <p className="truncate text-[14px] font-bold uppercase leading-tight">{card.title}</p>
          <p className="caps truncate text-black/60">{[card.variantTitle, formatPrice(card.price, card.currency)].filter(Boolean).join(" · ")}</p>
        </div>
        <button type="button" onClick={onToss} disabled={!card.inStock || busy} className="caps h-8 shrink-0 border border-black bg-white px-2.5 hover:bg-black hover:text-white disabled:opacity-50">
          {!card.inStock ? "Sold out" : busy ? "…" : card.variantId ? "Add to bag" : "Choose"}
        </button>
      </div>
    </article>
  )
}

// Under the bag: the pieces saved for later, in one row.
export function ListStrip() {
  const cards = useListCards()
  const { toss, busy } = useTossIn()
  if (!cards?.length) {
    return null
  }
  return (
    <section className="mt-16" aria-labelledby="saved-strip">
      <div className="flex items-baseline justify-between border-b border-black pb-2">
        <h2 id="saved-strip" className="text-[22px] font-bold uppercase tracking-[-0.02em]">
          Saved for later
        </h2>
        <Link href="/list" className="caps underline underline-offset-4">
          See all
        </Link>
      </div>
      <div className="flex snap-x overflow-x-auto border-l border-black [scrollbar-width:none]">
        {cards.map((c) => (
          <div key={c.productId + (c.variantId ?? "")} className="w-[230px] shrink-0 snap-start lg:w-[280px]">
            <ListCell card={c} onToss={() => toss(c)} busy={busy === c.productId + c.variantId} />
          </div>
        ))}
      </div>
    </section>
  )
}
