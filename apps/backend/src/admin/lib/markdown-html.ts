// Turns a help page written before the editor (simple text: "## " headings, "- " bullets,
// **bold**, *italic*, [text](link)) into HTML for the editor, linking plain web and email
// addresses on the way. Saving then stores it as HTML.

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;")

const BARE = /\b(https?:\/\/[^\s<]+[^\s<.,;:!?)\]'"]|www\.[a-z0-9-]+(?:\.[a-z0-9-]+)+(?:\/[^\s<]*[^\s<.,;:!?)\]'"])?|[a-z0-9._%+-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)*\.[a-z]{2,})/gi
const autolink = (escaped: string) =>
  escaped.replace(BARE, (m) => {
    const raw = m.replace(/&amp;/g, "&")
    const href = raw.includes("@") && !/^https?:/i.test(raw) ? `mailto:${raw}` : /^www\./i.test(raw) ? `https://${raw}` : raw
    return `<a href="${esc(href)}">${m}</a>`
  })

const inline = (text: string): string => {
  const out: string[] = []
  const re = /\[([^\]]+)\]\(([^)\s]+)\)|\*\*([^*]+)\*\*|\*([^*]+)\*/g
  let last = 0
  for (const m of text.matchAll(re)) {
    out.push(autolink(esc(text.slice(last, m.index))))
    if (m[1] !== undefined) out.push(/^(https?:\/\/|mailto:|tel:|\/)/i.test(m[2]) ? `<a href="${esc(m[2])}">${esc(m[1])}</a>` : esc(m[1]))
    else if (m[3] !== undefined) out.push(`<strong>${inline(m[3])}</strong>`)
    else out.push(`<em>${inline(m[4])}</em>`)
    last = (m.index ?? 0) + m[0].length
  }
  out.push(autolink(esc(text.slice(last))))
  return out.join("")
}

export const isHtml = (body: string) => /^\s*</.test(body)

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
      if (lines.every((l) => /^\s*[-*]\s+/.test(l))) return `<ul>${lines.map((l) => `<li><p>${inline(l.replace(/^\s*[-*]\s+/, ""))}</p></li>`).join("")}</ul>`
      if (lines.every((l) => /^\s*\d+[.)]\s+/.test(l))) return `<ol>${lines.map((l) => `<li><p>${inline(l.replace(/^\s*\d+[.)]\s+/, ""))}</p></li>`).join("")}</ol>`
      return `<p>${lines.map(inline).join("<br>")}</p>`
    })
    .join("")

export const toEditorHtml = (body: string) => (!body.trim() ? "" : isHtml(body) ? body : markdownToHtml(body))
