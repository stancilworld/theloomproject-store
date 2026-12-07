// Help pages (and the rules chapters) are written in the admin. New pages are HTML from the
// admin's editor, already cleaned by the server when saved; older pages are simple text
// ("## " headings, "- " bullets, **bold**, [text](link)). Both end up as HTML here, with plain
// web addresses and email addresses turned into links.

export const isHtml = (body: string) => /^\s*</.test(body)

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;")

const safeHref = (url: string) => (/^(https?:\/\/|mailto:|tel:|\/)/i.test(url) ? url : null)

const linkTag = (href: string, text: string) =>
  /^https?:/i.test(href) && !/^https?:\/\/(www\.)?theloomproject\.in(\/|$)/i.test(href) ? `<a href="${esc(href)}" target="_blank" rel="noopener noreferrer">${text}</a>` : `<a href="${esc(href)}">${text}</a>`

// Web addresses, www. addresses and email addresses in plain text (already escaped).
const BARE = /\b(https?:\/\/[^\s<]+[^\s<.,;:!?)\]'"]|www\.[a-z0-9-]+(?:\.[a-z0-9-]+)+(?:\/[^\s<]*[^\s<.,;:!?)\]'"])?|[a-z0-9._%+-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)*\.[a-z]{2,})/gi
const autolink = (escaped: string) =>
  escaped.replace(BARE, (m) => {
    const raw = m.replace(/&amp;/g, "&")
    const href = raw.includes("@") && !/^https?:/i.test(raw) ? `mailto:${raw}` : /^www\./i.test(raw) ? `https://${raw}` : raw
    return linkTag(href, m)
  })

// **bold**, *italic* and [text](link) inside a line; plain addresses become links too.
const inline = (text: string) => {
  const out: string[] = []
  const re = /\[([^\]]+)\]\(([^)\s]+)\)|\*\*([^*]+)\*\*|\*([^*]+)\*/g
  let last = 0
  for (const m of text.matchAll(re)) {
    out.push(autolink(esc(text.slice(last, m.index))))
    if (m[1] !== undefined) {
      const href = safeHref(m[2])
      out.push(href ? linkTag(href, esc(m[1])) : esc(m[1]))
    } else if (m[3] !== undefined) out.push(`<strong>${inline(m[3])}</strong>`)
    else out.push(`<em>${inline(m[4])}</em>`)
    last = (m.index ?? 0) + m[0].length
  }
  out.push(autolink(esc(text.slice(last))))
  return out.join("")
}

export const markdownToHtml = (text: string) =>
  text
    .replace(/\r\n/g, "\n")
    .split(/\n\s*\n/)
    .map((b) => b.trim())
    .filter(Boolean)
    .map((block) => {
      const h = /^(#{2,4})\s+([\s\S]*)$/.exec(block)
      if (h) return `<h${h[1].length}>${inline(h[2].replace(/\n/g, " "))}</h${h[1].length}>`
      const lines = block.split("\n")
      if (lines.every((l) => /^\s*[-*]\s+/.test(l))) return `<ul>${lines.map((l) => `<li>${inline(l.replace(/^\s*[-*]\s+/, ""))}</li>`).join("")}</ul>`
      if (lines.every((l) => /^\s*\d+[.)]\s+/.test(l))) return `<ol>${lines.map((l) => `<li>${inline(l.replace(/^\s*\d+[.)]\s+/, ""))}</li>`).join("")}</ol>`
      return `<p>${lines.map(inline).join("<br>")}</p>`
    })
    .join("")

// Plain addresses typed into the editor's text that the editor didn't link (text pasted in
// before links were automatic): linked here, outside existing links and tags.
const linkLoose = (html: string) => {
  let inA = 0
  return html
    .split(/(<[^>]+>)/g)
    .map((part) => {
      if (part.startsWith("<")) {
        if (/^<a[\s>]/i.test(part)) inA++
        else if (/^<\/a>/i.test(part)) inA = Math.max(0, inA - 1)
        return part
      }
      return inA ? part : autolink(part)
    })
    .join("")
}

export const bodyHtml = (body: string) => (isHtml(body) ? linkLoose(body) : markdownToHtml(body))

export const plainText = (html: string) =>
  html
    .replace(/<[^>]+>/g, " ")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, " ")
    .trim()

export const slugId = (text: string, used: Set<string>) => {
  const base =
    plainText(text)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 60) || "section"
  let id = base
  for (let n = 2; used.has(id); n++) id = `${base}-${n}`
  used.add(id)
  return id
}

export type Section = { id: string; title: string; html: string }

// A page split at its main headings (h2, or h3 when there are no h2s): what comes before the
// first heading, and each heading with what follows it.
export const sectionsOf = (html: string): { intro: string; level: number; sections: Section[] } => {
  const level = /<h2[\s>]/i.test(html) ? 2 : /<h3[\s>]/i.test(html) ? 3 : 0
  if (!level) return { intro: html, level, sections: [] }
  const re = new RegExp(`<h${level}[^>]*>([\\s\\S]*?)</h${level}>`, "gi")
  const used = new Set<string>()
  const sections: Section[] = []
  let intro = ""
  let last = 0
  let current: { id: string; title: string; start: number } | null = null
  for (const m of html.matchAll(re)) {
    if (current) sections.push({ id: current.id, title: current.title, html: html.slice(current.start, m.index) })
    else intro = html.slice(0, m.index)
    const title = plainText(m[1])
    current = { id: slugId(title, used), title, start: (m.index ?? 0) + m[0].length }
    last = current.start
  }
  if (current) sections.push({ id: current.id, title: current.title, html: html.slice(last) })
  return { intro, level, sections }
}

// A page of questions: FAQs, or a page where most headings end with "?".
export const isFaqPage = (handle: string, sections: Section[]) =>
  /faq/i.test(handle) || (sections.length >= 3 && sections.filter((s) => s.title.trim().endsWith("?")).length / sections.length >= 0.6)

// The same headings given ids, for a page shown in full (so the contents list can link to them).
export const withHeadingIds = (html: string, level: number) => {
  if (!level) return html
  const used = new Set<string>()
  return html.replace(new RegExp(`<h${level}([^>]*)>([\\s\\S]*?)</h${level}>`, "gi"), (_, attrs: string, inner: string) => `<h${level}${attrs.replace(/\sid="[^"]*"/, "")} id="${slugId(inner, used)}">${inner}</h${level}>`)
}

// A short plain-text line from text written in the admin (HTML or light formatting): for
// excerpts, page descriptions and the side columns' summaries.
export const excerpt = (text: string, max = 160) => {
  const plain = (isHtml(text) ? plainText(text) : text)
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/[*_#>`]+/g, "")
    .replace(/\s+/g, " ")
    .trim()
  if (plain.length <= max) return plain
  const cut = plain.slice(0, max - 1)
  return `${cut.slice(0, Math.max(cut.lastIndexOf(" "), max * 0.6))}…`
}
