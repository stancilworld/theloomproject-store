import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { setProductStudioWorkflow } from "../../../../workflows/studio"
import type { ProductStudioBodyType } from "../../validators"

// GET /admin/product-studio/:id: the product's designer and exhibitions.
export const GET = async (req: AuthenticatedMedusaRequest, res: MedusaResponse) => {
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY)
  const { data } = await query.graph({
    entity: "product",
    fields: ["id", "designer.id", "designer.name", "exhibitions.id", "exhibitions.title"],
    filters: { id: req.params.id },
  })
  const row = (data[0] ?? {}) as { designer?: { id: string; name: string } | null; exhibitions?: ({ id: string; title: string } | null)[] }
  res.json({
    designer_id: row.designer?.id ?? null,
    exhibition_ids: (row.exhibitions ?? []).filter(Boolean).map((e) => e!.id),
  })
}

// POST /admin/product-studio/:id { designer_id?, exhibition_ids? }
export const POST = async (req: AuthenticatedMedusaRequest<ProductStudioBodyType>, res: MedusaResponse) => {
  const { result } = await setProductStudioWorkflow(req.scope).run({ input: { product_id: req.params.id, ...req.validatedBody } })
  res.json(result)
}
