import type { MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { loadSiteIcons } from "../../../lib/site-icons"

// GET /store/site-icons: the pictures and icons staff replaced, by spot (the website keeps
// its built-in picture for every spot not listed).
export const GET = async (req: MedusaRequest, res: MedusaResponse) => {
  res.set("Cache-Control", "public, max-age=30")
  res.json({ icons: await loadSiteIcons(req.scope) })
}
