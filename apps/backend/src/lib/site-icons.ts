import type { MedusaContainer } from "@medusajs/framework/types"
import { CONTENT_MODULE } from "../modules/content"
import type ContentModuleService from "../modules/content/service"

// Website → Pictures & icons: staff can swap the logo and the pictures around the site for
// their own picture, animation or video. Spots with nothing uploaded show the built-in default
// (none for the logos: the website then writes the store's name in its own type). Public: the
// website reads it.
export const SITE_ICONS_KEY = "site_icons"

export type IconSlot = { key: string; group: string; label: string; default: string | null; kind: "art" | "icon" }

const art = (group: string, key: string, label: string, def: string | null): IconSlot => ({ key, group, label, default: def, kind: "art" })

export const ICON_SLOTS: IconSlot[] = [
  art("Logo", "brand.logo", "Logo in the header (SVG, or a wide PNG on a transparent background)", null),
  art("Logo", "brand.intro", "Big logo in the middle of the homepage and on the loading screen", null),
  art("Pages", "contact.picture", "Contact page picture", "/samples/contact-studio.webp"),
  art("Pages", "notfound.picture", "Page not found picture", "/samples/history-family.webp"),
  art("Pages", "news.placeholder", "News article without a picture", "/samples/og-default.webp"),
  art("Pages", "share.default", "Picture shown when a page is shared (Google, WhatsApp, social media)", "/samples/og-default.webp"),
]

export const SLOT_KEY = /^[a-z]+\.[a-z0-9]+$/
const FIXED = new Set(ICON_SLOTS.map((s) => s.key))
export const validSlot = (key: string) => SLOT_KEY.test(key) && FIXED.has(key)

// The replacements staff uploaded, by spot (spots left at their default aren't stored).
export type SiteIcons = Record<string, string>

export const resolveSiteIcons = (stored: unknown): SiteIcons => {
  const out: SiteIcons = {}
  const s = (stored ?? {}) as { icons?: Record<string, unknown> }
  for (const [k, v] of Object.entries(s.icons ?? {})) {
    if (validSlot(k) && typeof v === "string" && v) out[k] = v
  }
  return out
}

export const loadSiteIcons = async (container: MedusaContainer) => {
  const content: ContentModuleService = container.resolve(CONTENT_MODULE)
  return resolveSiteIcons(await content.getSettingValue(SITE_ICONS_KEY))
}
