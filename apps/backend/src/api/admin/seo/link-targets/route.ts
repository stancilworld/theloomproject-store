import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { loadSeoPages } from "../../../../lib/seo-pages"

// Words that, when they appear in an article, suggest linking to one of the site's pages.
const EXTRA: { path: string; label: string; phrases: string[] }[] = [
  { path: "/shop", label: "Shop", phrases: ["woven furniture", "handmade furniture", "the collection"] },
  { path: "/designers", label: "Designers", phrases: ["designers", "makers", "weavers"] },
  { path: "/exhibitions", label: "Exhibitions", phrases: ["exhibition", "exhibitions"] },
  { path: "/history", label: "History", phrases: ["our story", "history"] },
  { path: "/help/care", label: "Care", phrases: ["care for", "caring for", "clean"] },
]

// GET /admin/seo/link-targets: pages an article could link to, with the words that suggest each.
export const GET = async (req: AuthenticatedMedusaRequest, res: MedusaResponse) => {
  const pages = await loadSeoPages(req.scope)
  const targets = pages
    .filter((p) => p.status === "live" && p.type !== "static" && !p.seo.noindex)
    .map((p) => ({
      path: p.path,
      label: p.label,
      type: p.type,
      phrases: [...new Set([p.seo.keyword, p.label].filter((x): x is string => !!x && x.trim().length >= 4).map((x) => x.trim()))],
    }))
  res.json({ targets: [...targets, ...EXTRA.map((e) => ({ ...e, type: "static" }))] })
}
