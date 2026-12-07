import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { deleteStudioItemWorkflow, updateStudioItemWorkflow } from "../../../../workflows/studio"
import type { UpdateChapterBodyType } from "../../validators"

export const POST = async (req: AuthenticatedMedusaRequest<UpdateChapterBodyType>, res: MedusaResponse) => {
  const { result } = await updateStudioItemWorkflow(req.scope).run({ input: { kind: "chapter", id: req.params.id, data: req.validatedBody } })
  res.json({ chapter: result })
}

export const DELETE = async (req: AuthenticatedMedusaRequest, res: MedusaResponse) => {
  await deleteStudioItemWorkflow(req.scope).run({ input: { kind: "chapter", id: req.params.id } })
  res.json({ id: req.params.id, object: "chapter", deleted: true })
}
