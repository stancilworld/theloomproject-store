"use server"

import { getCart } from "./cart"

// The bag as the side panel shows it: a few fields per line, in the bag's currency.
export type BagLine = {
  id: string
  title: string
  variant: string | null
  handle: string | null
  thumbnail: string | null
  quantity: number
  total: number
  selected: boolean
}
export type Bag = { currency: string; items: BagLine[]; item_total: number; count: number }

export async function getBag(): Promise<Bag> {
  const cart = await getCart()
  const items = (cart?.items ?? [])
    .slice()
    .sort((a, b) => new Date(a.created_at ?? 0).getTime() - new Date(b.created_at ?? 0).getTime())
    .map((l) => ({
      id: l.id,
      title: l.product_title ?? l.title,
      variant: l.variant_title && l.variant_title !== "Default" && l.variant_title !== "One version" ? l.variant_title : null,
      handle: l.product_handle ?? null,
      thumbnail: l.thumbnail ?? null,
      quantity: l.quantity,
      total: Number(l.total ?? l.unit_price * l.quantity),
      selected: !(l.metadata as { unselected?: boolean } | null)?.unselected,
    }))
  return {
    currency: cart?.currency_code ?? "inr",
    items,
    item_total: Number(cart?.item_total ?? 0),
    count: items.reduce((n, i) => n + i.quantity, 0),
  }
}
