import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { deleteStudioItemWorkflow, updateStudioItemWorkflow } from "../../../../workflows/studio"
import type { UpdateExhibitionBodyType } from "../../validators"

export const POST = async (req: AuthenticatedMedusaRequest<UpdateExhibitionBodyType>, res: MedusaResponse) => {
  const { result } = await updateStudioItemWorkflow(req.scope).run({ input: { kind: "exhibition", id: req.params.id, data: req.validatedBody } })
  res.json({ exhibition: result })
}

export const DELETE = async (req: AuthenticatedMedusaRequest, res: MedusaResponse) => {
  await deleteStudioItemWorkflow(req.scope).run({ input: { kind: "exhibition", id: req.params.id } })
  res.json({ id: req.params.id, object: "exhibition", deleted: true })
}
