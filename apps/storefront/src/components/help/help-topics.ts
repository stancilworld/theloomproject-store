import { bodyHtml, isFaqPage, plainText, sectionsOf } from "@/lib/page-body"
import type { SitePage } from "@/lib/types"

// How the Help centre groups the help pages (admin → Website → Help pages). Pages not named
// here go under "More help", so a new page always shows up somewhere.

export type HelpLink = { handle: string; title: string; href: string; about: string }
export type HelpGroup = { title: string; links: HelpLink[] }

const GROUPS: { title: string; handles: string[] }[] = [
  { title: "Orders and delivery", handles: ["faqs", "delivery", "shipping", "returns-and-warranty", "returns", "payments"] },
  { title: "Playing chess here", handles: ["playing-guide", "chess-rules", "tournament-rules", "fair-play"] },
  { title: "Account and policies", handles: ["delete-account", "privacy", "terms", "cookies"] },
]

// The contact help page is replaced by the Contact page itself.
const HIDDEN = new Set(["contact"])

// Not in the admin: written into the website.
const BUILT_IN: HelpLink[] = [{ handle: "delete-account", title: "Delete your account", href: "/help/delete-account", about: "How to delete your account on the website or in the app, and what happens to your data." }]

export const aboutOf = (page: SitePage, max = 120) => {
  const { intro, sections } = sectionsOf(bodyHtml(page.body))
  // A page of questions: its first few questions.
  if (isFaqPage(page.handle, sections)) {
    const qs = sections.map((x) => x.title)
    let text = ""
    for (const t of qs) {
      if ((text + " " + t).length > max) break
      text = text ? `${text} ${t}` : t
    }
    return text || qs[0] || ""
  }
  // Notes for staff ("*This page is a draft…*") aren't a description.
  const text = plainText(intro).replace(/this page is a draft[^.]*\.?/i, "").trim() || (sections[0] ? `${sections[0].title} ${plainText(sections[0].html)}` : "")
  return text.length > max ? `${text.slice(0, max - 1).replace(/\s+\S*$/, "")}…` : text
}

export const helpGroups = (pages: SitePage[]): HelpGroup[] => {
  const links = new Map<string, HelpLink>(BUILT_IN.map((l) => [l.handle, l]))
  for (const p of pages) if (!HIDDEN.has(p.handle)) links.set(p.handle, { handle: p.handle, title: p.title, href: `/help/${p.handle}`, about: aboutOf(p) })
  const placed = new Set<string>()
  const groups: HelpGroup[] = GROUPS.map((g) => ({
    title: g.title,
    links: g.handles.flatMap((h) => {
      const l = links.get(h)
      if (!l) return []
      placed.add(h)
      return [l]
    }),
  }))
  const rest = [...links.values()].filter((l) => !placed.has(l.handle))
  if (rest.length) groups.push({ title: "More help", links: rest })
  return groups.filter((g) => g.links.length)
}
