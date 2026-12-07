import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { createStudioItemWorkflow } from "../../../workflows/studio"
import type { ChapterBodyType } from "../validators"

// GET /admin/chapters: the History page's chapters in order, hidden ones too.
export const GET = async (req: AuthenticatedMedusaRequest, res: MedusaResponse) => {
  const query = req.scope.resolve(ContainerRegistrationKeys.QUERY)
  const { data } = await query.graph({ entity: "chapter", fields: ["*"] })
  res.json({ chapters: data.sort((a, b) => a.rank - b.rank) })
}

export const POST = async (req: AuthenticatedMedusaRequest<ChapterBodyType>, res: MedusaResponse) => {
  const { result } = await createStudioItemWorkflow(req.scope).run({ input: { kind: "chapter", data: req.validatedBody } })
  res.json({ chapter: result })
}
