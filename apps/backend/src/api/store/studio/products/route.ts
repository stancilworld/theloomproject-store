import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"

type Credit = { name: string; handle: string }
type Shown = { title: string; handle: string; year: number | null; city: string | null }

// GET /store/studio/products: for every product with a published designer or exhibition,
// { [product id]: { designer, exhibitions } }. The website uses it for product cards, the
// cursor labels and product pages (one small request for the whole catalogue).
export const GET = async (req: MedusaRequest, res: MedusaResponse) => {
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY)
  const [{ data: designers }, { data: exhibitions }] = await Promise.all([
    query.graph({ entity: "designer", fields: ["name", "handle", "products.id"], filters: { is_published: true } }),
    query.graph({ entity: "exhibition", fields: ["title", "handle", "year", "city", "rank", "products.id"], filters: { is_published: true } }),
  ])
  const products: Record<string, { designer: Credit | null; exhibitions: Shown[] }> = {}
  const entry = (id: string) => (products[id] ??= { designer: null, exhibitions: [] })
  for (const d of designers) {
    for (const p of d.products ?? []) if (p) entry(p.id).designer = { name: d.name, handle: d.handle }
  }
  const sorted = [...exhibitions].sort((a, b) => (b.year ?? 0) - (a.year ?? 0) || a.rank - b.rank)
  for (const e of sorted) {
    for (const p of e.products ?? []) if (p) entry(p.id).exhibitions.push({ title: e.title, handle: e.handle, year: e.year ?? null, city: e.city ?? null })
  }
  res.json({ products })
}
