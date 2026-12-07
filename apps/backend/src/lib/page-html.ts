import { cleanArticleHtml } from "./news-html"

// Help pages are written in the admin's editor and stored as HTML (older pages are simple
// text with "## " headings). HTML is cleaned before saving, like News articles.

export const isHtml = (body: string) => /^\s*</.test(body)

export const cleanPageBody = (body: string | undefined) => (body !== undefined && isHtml(body) ? cleanArticleHtml(body) : body)

const decode = (s: string) => s.replace(/&nbsp;/g, " ").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, "&")

// The simple text form of a page (for the chatbot, which splits answers at "## " headings).
export const pageText = (body: string) => {
  if (!isHtml(body)) return body
  return decode(
    body
      .replace(/<h[23][^>]*>([\s\S]*?)<\/h[23]>/gi, (_, t: string) => `\n\n## ${t.replace(/<[^>]+>/g, "").trim()}\n\n`)
      .replace(/<h4[^>]*>([\s\S]*?)<\/h4>/gi, "\n\n**$1**\n\n")
      .replace(/<a [^>]*href="([^"]+)"[^>]*>([\s\S]*?)<\/a>/gi, (_, href: string, t: string) => `[${t.replace(/<[^>]+>/g, "")}](${href})`)
      .replace(/<(strong|b)>([\s\S]*?)<\/\1>/gi, "**$2**")
      .replace(/<li[^>]*>/gi, "\n- ")
      .replace(/<br\s*\/?>/gi, "\n")
      .replace(/<\/(p|ul|ol|blockquote|table|tr)>/gi, "\n\n")
      .replace(/<[^>]+>/g, "")
  )
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim()
}
