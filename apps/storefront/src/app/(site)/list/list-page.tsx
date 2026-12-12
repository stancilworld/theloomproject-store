"use client"

import Link from "next/link"
import { ListCell, useListCards, useTossIn } from "@/components/list-cards"

export function ListPageView() {
  const cards = useListCards()
  const { toss, busy } = useTossIn()

  if (cards === null) {
    return <div className="h-[400px]" aria-busy="true" />
  }
  if (!cards.length) {
    return (
      <div className="py-6">
        <p className="text-[16px]">Nothing saved yet. Press Save on any piece to keep it here.</p>
        <Link href="/shop" className="btn btn-solid mt-5">
          See the collection
        </Link>
      </div>
    )
  }
  return (
    <div className="lp-grid border-l border-black">
      {cards.map((c) => (
        <ListCell key={c.productId + (c.variantId ?? "")} card={c} onToss={() => toss(c)} busy={busy === c.productId + c.variantId} />
      ))}
    </div>
  )
}
