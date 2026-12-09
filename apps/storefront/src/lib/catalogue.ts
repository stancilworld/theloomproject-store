import type { GridProduct } from "@/components/loom/product-grid"
import { formatPrice } from "./format"
import type { ProductCard, StudioCredit } from "./types"

// Product cards shaped for the grids of the homepage, the Shop and the studio pages.

const priceLabel = (p: ProductCard) =>
  p.price === null ? null : p.maxPrice && p.maxPrice > p.price ? `From ${formatPrice(p.price, p.currency)}` : formatPrice(p.price, p.currency)

// The line under the name in the cursor label: the designer, else the product's own line.
const creditOf = (p: ProductCard, studio: Record<string, StudioCredit>) => {
  const d = studio[p.id]?.designer?.name
  return [d, p.year ? String(p.year) : null].filter(Boolean).join(", ") || p.subtitle || null
}

// `colour`: show that colour's picture first (the Shop filtered by colour).
export const gridProducts = (cards: ProductCard[], studio: Record<string, StudioCredit>, colour?: string | null): GridProduct[] =>
  cards
    .filter((p) => p.price !== null)
    .map((p) => {
      const pics = p.images?.length ? [...p.images] : p.thumbnail ? [{ colour: null, url: p.thumbnail }] : []
      if (colour) pics.sort((a, b) => Number(b.colour === colour) - Number(a.colour === colour))
      return {
        key: p.id,
        handle: p.handle,
        title: p.title,
        subtitle: p.subtitle ?? null,
        price: priceLabel(p),
        sub: creditOf(p, studio),
        images: pics.map((i) => i.url).slice(0, 6),
        soldOut: !p.inStock,
        badge: p.badge?.text ?? null,
      }
    })
    .filter((p) => p.images.length > 0)

// Words typed in the search box, matched against a product's name, line, colours, frame,
// category and designer (every word must match somewhere).
export const matchesSearch = (p: ProductCard, q: string, extra: string[] = []) => {
  const hay = [p.title, p.subtitle ?? "", ...p.colours, ...p.materials, p.collection?.title ?? "", ...extra].join(" ").toLowerCase()
  return q
    .toLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .every((w) => hay.includes(w))
}
