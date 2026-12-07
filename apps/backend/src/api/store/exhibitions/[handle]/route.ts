import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys, MedusaError } from "@medusajs/framework/utils"

const FIELDS = ["id", "title", "handle", "venue", "city", "country", "year", "starts_on", "ends_on", "cover_url", "images", "body", "rank", "products.id"]

// GET /store/exhibitions/:handle: one published exhibition with its product ids.
export const GET = async (req: MedusaRequest, res: MedusaResponse) => {
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY)
  const { data } = await query.graph({ entity: "exhibition", fields: FIELDS, filters: { handle: req.params.handle, is_published: true } })
  const exhibition = data[0]
  if (!exhibition) throw new MedusaError(MedusaError.Types.NOT_FOUND, "Exhibition not found")
  const { products, ...rest } = exhibition
  res.json({ exhibition: { ...rest, product_ids: (products ?? []).filter(Boolean).map((p) => p!.id) } })
}
