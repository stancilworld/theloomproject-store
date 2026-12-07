import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ICON_SLOTS, SITE_ICONS_KEY, loadSiteIcons, resolveSiteIcons, validSlot } from "../../../lib/site-icons"
import { refreshWebsite } from "../../../lib/website-cache"
import { saveSettingWorkflow } from "../../../workflows/setting"
import type { SiteIconsBodyType } from "../validators"

// GET /admin/site-icons: every spot (with its default) and what's been uploaded.
export const GET = async (req: AuthenticatedMedusaRequest, res: MedusaResponse) => {
  res.json({ slots: ICON_SLOTS, icons: await loadSiteIcons(req.scope) })
}

// POST /admin/site-icons: { icons: { spot: url | null } }. null puts the default back.
export const POST = async (req: AuthenticatedMedusaRequest<SiteIconsBodyType>, res: MedusaResponse) => {
  const icons = { ...(await loadSiteIcons(req.scope)) }
  for (const [k, v] of Object.entries(req.validatedBody.icons)) {
    if (!validSlot(k)) {
      res.status(400).json({ message: `Unknown spot: ${k}` })
      return
    }
    if (v) icons[k] = v
    else delete icons[k]
  }
  const { result } = await saveSettingWorkflow(req.scope).run({ input: { key: SITE_ICONS_KEY, value: { icons } } })
  await refreshWebsite(["site-icons"])
  res.json({ icons: resolveSiteIcons(result.value) })
}
