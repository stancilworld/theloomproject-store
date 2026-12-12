import { MedusaContainer } from "@medusajs/framework"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { CONTENT_MODULE } from "../modules/content"
import type ContentModuleService from "../modules/content/service"
import { SITE_NAVIGATION_KEY } from "../lib/site-navigation"

type Link = { label: string; href: string }

/**
 * The footer from the December 2026 changes: the line under the logo reads "Woven furniture &
 * objects.", Designers leaves the Shop column and Careers gets a column of its own. Only a
 * footer saved in the admin is stored; it changes only where it still holds the old wording,
 * so anything written in the admin since stays as it is. Runs once.
 */
export default async function footer_v1({ container }: { container: MedusaContainer }) {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
  const content: ContentModuleService = container.resolve(CONTENT_MODULE)
  const [setting] = await content.listSettings({ key: SITE_NAVIGATION_KEY })
  const value = setting?.value as { footer?: Record<string, unknown> } | undefined
  if (!setting || !value?.footer) return
  const footer = { ...value.footer }
  if (footer.tagline === "Woven furniture, made by hand.") footer.tagline = "Woven furniture & objects."
  if (Array.isArray(footer.col1_links)) footer.col1_links = (footer.col1_links as Link[]).filter((l) => l.href !== "/designers")
  if (!Array.isArray(footer.col3_links)) {
    footer.col3_title = ""
    footer.col3_links = [{ label: "Careers", href: "/careers" }]
  }
  await content.updateSettings({ id: setting.id, value: { ...value, footer } })
  logger.info("Footer: updated to the new wording")
}
