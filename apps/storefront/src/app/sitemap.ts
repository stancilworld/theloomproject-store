import type { MetadataRoute } from "next"
import { getChapters, getDesigners, getExhibitions, getHelpPages, getNews, getProductCards } from "@/lib/data"
import { getSeoPages } from "@/lib/seo"
import { SITE_URL } from "@/lib/site"

// The list of pages Google should know about. Updates by itself as products, designers,
// exhibitions, History chapters, news and help pages are added in the admin.
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const safe = async <T,>(p: Promise<T>, fallback: T) => {
    try {
      return await p
    } catch {
      return fallback
    }
  }
  const [products, designers, exhibitions, chapters, news, help, seo] = await Promise.all([
    safe(getProductCards(), []),
    safe(getDesigners(), []),
    safe(getExhibitions(), []),
    safe(getChapters(), []),
    safe(getNews(200), { articles: [], topics: [], count: 0 }),
    safe(getHelpPages(), []),
    safe(getSeoPages(), {}),
  ])
  const url = (path: string, priority: number, lastModified?: string | null): MetadataRoute.Sitemap[number] => ({
    url: `${SITE_URL}${path}`,
    priority,
    ...(lastModified ? { lastModified } : {}),
  })
  const all = [
    url("", 1),
    url("/shop", 0.9),
    url("/history", 0.6),
    url("/designers", 0.6),
    url("/exhibitions", 0.5),
    url("/news", 0.6),
    url("/contact", 0.5),
    url("/careers", 0.3),
    url("/help", 0.3),
    ...products.filter((p) => p.price !== null).map((p) => url(`/products/${p.handle}`, 0.8)),
    ...designers.map((d) => url(`/designers/${d.handle}`, 0.5)),
    ...exhibitions.map((e) => url(`/exhibitions/${e.handle}`, 0.4)),
    ...chapters.map((c) => url(`/history/${c.handle}`, 0.4)),
    ...news.articles.map((a) => url(`/news/${a.handle}`, 0.5, a.published_at)),
    ...help.filter((h) => h.handle !== "contact").map((h) => url(`/help/${h.handle}`, 0.3, h.updated_at)),
  ]
  // Pages set to "Don't show in search" in the admin are left out.
  return all.filter((e) => !seo[e.url.slice(SITE_URL.length) || "/"]?.noindex)
}
