import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"

// GET /store/designers: published designers in display order, with their product ids.
export const GET = async (req: MedusaRequest, res: MedusaResponse) => {
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY)
  const { data } = await query.graph({
    entity: "designer",
    fields: ["id", "name", "handle", "role", "location", "since", "portrait_url", "bio", "website_url", "instagram_url", "rank", "products.id"],
    filters: { is_published: true },
  })
  const designers = data
    .sort((a, b) => a.rank - b.rank || a.name.localeCompare(b.name))
    .map(({ products, ...d }) => ({ ...d, product_ids: (products ?? []).filter(Boolean).map((p) => p!.id) }))
  res.json({ designers })
}
