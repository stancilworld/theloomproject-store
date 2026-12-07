import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { createStudioItemWorkflow } from "../../../workflows/studio"
import type { ExhibitionBodyType } from "../validators"

// GET /admin/exhibitions: every exhibition, newest year first, with how many products each shows.
export const GET = async (req: AuthenticatedMedusaRequest, res: MedusaResponse) => {
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY)
  const { data } = await query.graph({ entity: "exhibition", fields: ["*", "products.id"] })
  const exhibitions = data
    .map(({ products, ...e }) => ({ ...e, product_count: (products ?? []).filter(Boolean).length }))
    .sort((a, b) => (b.year ?? 0) - (a.year ?? 0) || a.rank - b.rank)
  res.json({ exhibitions })
}

export const POST = async (req: AuthenticatedMedusaRequest<ExhibitionBodyType>, res: MedusaResponse) => {
  const { result } = await createStudioItemWorkflow(req.scope).run({ input: { kind: "exhibition", data: req.validatedBody } })
  res.json({ exhibition: result })
}
