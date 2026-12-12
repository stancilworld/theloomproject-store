import type { MedusaContainer } from "@medusajs/framework/types"
import { CONTENT_MODULE } from "../modules/content"
import type ContentModuleService from "../modules/content/service"

// The website's top menu, footer and announcement bar (admin → Website → Menu & footer).
// The defaults are what the designs show, so the site looks the same until someone edits.

export const SITE_NAVIGATION_KEY = "site_navigation"

export type NavLink = { label: string; href: string }
export type FooterLink = NavLink & { same_line?: boolean }

export type SiteNavigation = {
  // Kept for older saved settings; the website no longer uses it.
  experience: { home: "shop" | "play"; show_switch: boolean }
  menu: {
    categories_label: string
    all_label: string
    about_label: string
    about_links: NavLink[]
    extra_links: NavLink[]
  }
  footer: {
    tagline: string
    col1_title: string
    col1_links: FooterLink[]
    col2_title: string
    col2_links: FooterLink[]
    // A short column of its own next to Help (Careers); its title may be empty.
    col3_title: string
    col3_links: FooterLink[]
    socials: { facebook: string; instagram: string; linkedin: string; youtube: string; whatsapp: string }
  }
  announcement: {
    enabled: boolean
    text: string
    link_label: string
    href: string
    colour: "black" | "red" | "yellow" | "blue"
    starts_at: string | null
    ends_at: string | null
    dismissible: boolean
  }
}

export const DEFAULT_SITE_NAVIGATION: SiteNavigation = {
  experience: { home: "shop", show_switch: false },
  menu: {
    // The menu panel: the shop link first, then these pages, then the extra links.
    categories_label: "Shop",
    all_label: "All products",
    about_label: "Studio",
    about_links: [
      { label: "History", href: "/history" },
      { label: "Designers", href: "/designers" },
      { label: "Exhibitions", href: "/exhibitions" },
      { label: "News", href: "/news" },
    ],
    extra_links: [{ label: "Contact", href: "/contact" }],
  },
  footer: {
    tagline: "Woven furniture & objects.",
    col1_title: "Shop",
    col1_links: [
      { label: "All products", href: "/shop" },
      { label: "Contact", href: "/contact" },
    ],
    col2_title: "Help",
    col2_links: [
      { label: "Delivery", href: "/help/delivery" },
      { label: "Returns & warranty", href: "/help/returns-and-warranty" },
      { label: "Care", href: "/help/care" },
      { label: "FAQs", href: "/help/faqs" },
      { label: "Privacy", href: "/help/privacy", same_line: true },
      { label: "Terms", href: "/help/terms", same_line: true },
    ],
    col3_title: "",
    col3_links: [{ label: "Careers", href: "/careers" }],
    socials: {
      facebook: "",
      instagram: "",
      linkedin: "",
      youtube: "",
      whatsapp: "",
    },
  },
  announcement: {
    enabled: false,
    text: "",
    link_label: "",
    href: "",
    colour: "black",
    starts_at: null,
    ends_at: null,
    dismissible: true,
  },
}

export const resolveSiteNavigation = (stored: Record<string, unknown> | null | undefined): SiteNavigation => {
  const s = (stored ?? {}) as Partial<SiteNavigation>
  const d = DEFAULT_SITE_NAVIGATION
  return {
    experience: { ...d.experience, ...(s.experience ?? {}) },
    menu: { ...d.menu, ...(s.menu ?? {}) },
    footer: { ...d.footer, ...(s.footer ?? {}), socials: { ...d.footer.socials, ...(s.footer?.socials ?? {}) } },
    announcement: { ...d.announcement, ...(s.announcement ?? {}) },
  }
}

export const loadSiteNavigation = async (container: MedusaContainer) => {
  const content: ContentModuleService = container.resolve(CONTENT_MODULE)
  return resolveSiteNavigation(await content.getSettingValue(SITE_NAVIGATION_KEY))
}
