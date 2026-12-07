import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys, MedusaError } from "@medusajs/framework/utils"

// GET /store/designers/:handle: one published designer with their product ids.
export const GET = async (req: MedusaRequest, res: MedusaResponse) => {
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY)
  const { data } = await query.graph({
    entity: "designer",
    fields: ["id", "name", "handle", "role", "location", "since", "portrait_url", "bio", "website_url", "instagram_url", "rank", "products.id"],
    filters: { handle: req.params.handle, is_published: true },
  })
  const designer = data[0]
  if (!designer) throw new MedusaError(MedusaError.Types.NOT_FOUND, "Designer not found")
  const { products, ...rest } = designer
  res.json({ designer: { ...rest, product_ids: (products ?? []).filter(Boolean).map((p) => p!.id) } })
}
