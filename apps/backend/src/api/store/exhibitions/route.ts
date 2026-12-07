import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"

const FIELDS = ["id", "title", "handle", "venue", "city", "country", "year", "starts_on", "ends_on", "cover_url", "images", "body", "rank", "products.id"]

// GET /store/exhibitions: published exhibitions, newest first, with their product ids.
export const GET = async (req: MedusaRequest, res: MedusaResponse) => {
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY)
  const { data } = await query.graph({ entity: "exhibition", fields: FIELDS, filters: { is_published: true } })
  const exhibitions = data
    .sort((a, b) => (b.year ?? 0) - (a.year ?? 0) || a.rank - b.rank)
    .map(({ products, ...e }) => ({ ...e, product_ids: (products ?? []).filter(Boolean).map((p) => p!.id) }))
  res.json({ exhibitions })
}
