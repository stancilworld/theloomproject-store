import { type NextRequest, NextResponse } from "next/server"
import { getCategories, getProductCards } from "@/lib/data"
import { SHIP_COOKIE } from "@/lib/region"

// GET /api/search?q=…: products whose name, line, colour, material or category matches, for
// the search box in the header. The catalogue is cached, so this is quick.
export async function GET(req: NextRequest) {
  const q = (req.nextUrl.searchParams.get("q") ?? "").trim().toLowerCase().slice(0, 80)
  const currency = req.cookies.get(SHIP_COOKIE)?.value === "intl" ? "usd" : "inr"
  if (q.length < 2) return NextResponse.json({ results: [] })
  const [cards, categories] = await Promise.all([getProductCards(currency), getCategories()])
  const catName = new Map(categories.map((c) => [c.id, c.name.toLowerCase()]))
  const words = q.split(/\s+/).filter(Boolean)
  const results = cards
    .map((p) => {
      const hay = [p.title, p.subtitle ?? "", ...p.colours, ...p.materials, ...p.categoryIds.map((id) => catName.get(id) ?? "")].join(" ").toLowerCase()
      const score = words.every((w) => hay.includes(w)) ? (p.title.toLowerCase().startsWith(words[0]) ? 2 : 1) : 0
      return { p, score }
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 8)
    .map(({ p }) => ({
      title: p.title,
      subtitle: p.subtitle ?? null,
      handle: p.handle,
      image: p.images?.[0]?.url ?? p.thumbnail,
      price: p.price,
      currency: p.currency ?? currency,
    }))
  return NextResponse.json({ results }, { headers: { "Cache-Control": "private, max-age=30" } })
}
