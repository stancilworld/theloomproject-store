"use server"

import { getCart } from "./cart"
import { sdk } from "./medusa"

// The bag as the side panel shows it: a few fields per line, in the bag's currency.
export type BagLine = {
  id: string
  title: string
  variant: string | null
  handle: string | null
  thumbnail: string | null
  variantId: string | null
  productId: string | null
  quantity: number
  total: number
  unit: number
  selected: boolean
}
export type Bag = { currency: string; items: BagLine[]; item_total: number; count: number }

export async function getBag(): Promise<Bag> {
  const cart = await getCart()
  const items: BagLine[] = (cart?.items ?? [])
    .slice()
    .sort((a, b) => new Date(a.created_at ?? 0).getTime() - new Date(b.created_at ?? 0).getTime())
    .map((l) => ({
      id: l.id,
      title: l.product_title ?? l.title,
      variant: l.variant_title && l.variant_title !== "Default" && l.variant_title !== "One version" ? l.variant_title : null,
      handle: l.product_handle ?? null,
      thumbnail: l.thumbnail ?? null,
      variantId: l.variant_id ?? null,
      productId: l.product_id ?? null,
      quantity: l.quantity,
      total: Number(l.total ?? l.unit_price * l.quantity),
      unit: Number(l.total ?? l.unit_price * l.quantity) / Math.max(1, l.quantity),
      selected: !(l.metadata as { unselected?: boolean } | null)?.unselected,
    }))
  // Each line shows the picture of the colour chosen, where that colour has pictures of its
  // own (the bag's own data only carries the product's first picture).
  const products = [...new Set(items.map((l) => l.productId).filter((x): x is string => !!x))]
  if (products.length) {
    try {
      const { products: found } = await sdk.store.product.list({ id: products, limit: products.length, fields: "id,*variants.images" })
      const pic = new Map<string, string>()
      for (const p of found)
        for (const v of p.variants ?? []) {
          const imgs = ((v as { images?: { url: string; rank?: number }[] }).images ?? []).slice().sort((a, b) => (a.rank ?? 0) - (b.rank ?? 0))
          if (imgs[0]) pic.set(v.id, imgs[0].url)
        }
      for (const l of items) if (l.variantId && pic.has(l.variantId)) l.thumbnail = pic.get(l.variantId) ?? l.thumbnail
    } catch {
      // the product's own picture will do
    }
  }
  return {
    currency: cart?.currency_code ?? "inr",
    items,
    item_total: Number(cart?.item_total ?? 0),
    count: items.reduce((n, i) => n + i.quantity, 0),
  }
}
