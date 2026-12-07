import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"

// GET /store/chapters: the History page's published chapters, in order.
export const GET = async (req: MedusaRequest, res: MedusaResponse) => {
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY)
  const { data } = await query.graph({
    entity: "chapter",
    fields: ["id", "title", "handle", "eyebrow", "body", "images", "rank"],
    filters: { is_published: true },
  })
  res.json({ chapters: data.sort((a, b) => a.rank - b.rank) })
}
