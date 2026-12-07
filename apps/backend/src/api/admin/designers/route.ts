import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { createStudioItemWorkflow } from "../../../workflows/studio"
import type { DesignerBodyType } from "../validators"

// GET /admin/designers: every designer (hidden ones too) in display order, with how many
// products each has.
export const GET = async (req: AuthenticatedMedusaRequest, res: MedusaResponse) => {
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY)
  const { data } = await query.graph({ entity: "designer", fields: ["*", "products.id"] })
  const designers = data
    .map(({ products, ...d }) => ({ ...d, product_count: (products ?? []).filter(Boolean).length }))
    .sort((a, b) => a.rank - b.rank || a.name.localeCompare(b.name))
  res.json({ designers })
}

export const POST = async (req: AuthenticatedMedusaRequest<DesignerBodyType>, res: MedusaResponse) => {
  const { result } = await createStudioItemWorkflow(req.scope).run({ input: { kind: "designer", data: req.validatedBody } })
  res.json({ designer: result })
}
