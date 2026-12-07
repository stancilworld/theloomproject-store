import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { deleteStudioItemWorkflow, updateStudioItemWorkflow } from "../../../../workflows/studio"
import type { UpdateDesignerBodyType } from "../../validators"

export const POST = async (req: AuthenticatedMedusaRequest<UpdateDesignerBodyType>, res: MedusaResponse) => {
  const { result } = await updateStudioItemWorkflow(req.scope).run({ input: { kind: "designer", id: req.params.id, data: req.validatedBody } })
  res.json({ designer: result })
}

export const DELETE = async (req: AuthenticatedMedusaRequest, res: MedusaResponse) => {
  await deleteStudioItemWorkflow(req.scope).run({ input: { kind: "designer", id: req.params.id } })
  res.json({ id: req.params.id, object: "designer", deleted: true })
}
