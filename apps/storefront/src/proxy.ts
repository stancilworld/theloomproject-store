import { type NextFetchEvent, type NextRequest, NextResponse } from "next/server"

// Redirects made in the admin (SEO → Redirects): an old address sends visitors and Google to
// the new one. The list is fetched from the store and kept for 60 seconds. Also: real 404s for
// missing items (below).

type Redirect = { from: string; to: string; permanent: boolean }

const BACKEND = (process.env.MEDUSA_BACKEND_URL || "http://localhost:9000").replace(/\/$/, "")
const KEY = process.env.NEXT_PUBLIC_MEDUSA_PUBLISHABLE_KEY || ""
let cache: { at: number; map: Map<string, Redirect> } | null = null
let loading: Promise<Map<string, Redirect>> | null = null

const load = async () => {
  if (cache && Date.now() - cache.at < 60_000) return cache.map
  if (!loading) {
    loading = fetch(`${BACKEND}/store/seo/redirects`, { headers: { "x-publishable-api-key": KEY }, signal: AbortSignal.timeout(2000) })
      .then((r) => (r.ok ? r.json() : { redirects: [] }))
      .then((d: { redirects?: Redirect[] }) => {
        const map = new Map((d.redirects ?? []).map((r) => [r.from, r]))
        cache = { at: Date.now(), map }
        return map
      })
      // If the store can't be reached, keep using the last list (or none) and try again soon.
      .catch(() => {
        cache = { at: Date.now() - 45_000, map: cache?.map ?? new Map() }
        return cache.map
      })
      .finally(() => {
        loading = null
      })
  }
  return loading
}

const norm = (p: string) => (p.replace(/\/+$/, "") || "/").toLowerCase()

// ---------------------------------------------------------------- missing pages
// A missing product, article, designer, exhibition, History chapter or help page gets a real
// 404. Pages stream, so once they start the answer is already "200 OK": the check has to happen
// here, before the page. The same store lookups the pages use; results kept a minute. If a
// lookup fails, the page decides as before.

type Found = { exists: boolean }
const found = new Map<string, { at: number; v: Found }>()
const pending = new Map<string, Promise<Found | null>>()

const ask = async (url: string) => {
  const r = await fetch(url, { headers: { "x-publishable-api-key": KEY }, signal: AbortSignal.timeout(2500) })
  if (r.status === 404) return null
  if (!r.ok) throw new Error(String(r.status))
  return r.json().catch(() => ({}))
}
const exists = async (url: string): Promise<Found> => ({ exists: !!(await ask(url)) })

const lookups: [RegExp, (m: RegExpExecArray) => Promise<Found>][] = [
  [/^\/products\/([^/]+)$/, async (m) => {
    const d = (await ask(`${BACKEND}/store/products?handle=${encodeURIComponent(m[1])}&limit=1&fields=id`)) as { products?: unknown[] } | null
    return { exists: !!d?.products?.length }
  }],
  [/^\/news\/([^/]+)$/, (m) => exists(`${BACKEND}/store/news/${encodeURIComponent(m[1])}`)],
  [/^\/designers\/([^/]+)$/, (m) => exists(`${BACKEND}/store/designers/${encodeURIComponent(m[1])}`)],
  [/^\/exhibitions\/([^/]+)$/, (m) => exists(`${BACKEND}/store/exhibitions/${encodeURIComponent(m[1])}`)],
  [/^\/history\/([^/]+)$/, async (m) => {
    const d = (await ask(`${BACKEND}/store/chapters`)) as { chapters?: { handle: string }[] } | null
    return { exists: !!d?.chapters?.some((c) => c.handle === decodeURIComponent(m[1])) }
  }],
  // The help pages written into the website itself, then the ones from the admin.
  [/^\/help\/([^/]+)$/, async (m) => (m[1] === "delete-account" ? { exists: true } : exists(`${BACKEND}/store/pages/${encodeURIComponent(m[1])}`))],
]

const lookup = async (path: string): Promise<Found | null> => {
  for (const [re, fn] of lookups) {
    const m = re.exec(path)
    if (!m) continue
    const hit = found.get(path)
    if (hit && Date.now() - hit.at < (hit.v.exists ? 60_000 : 20_000)) return hit.v
    let p = pending.get(path)
    if (!p) {
      p = fn(m)
        .then((v) => {
          if (found.size > 5000) found.clear()
          found.set(path, { at: Date.now(), v })
          return v
        })
        .catch(() => null)
        .finally(() => pending.delete(path))
      pending.set(path, p)
    }
    return p
  }
  return null
}

const missing = async (request: NextRequest) => {
  // Draft previews (admins) see unpublished articles: leave those to the page.
  if (request.method !== "GET" || request.cookies.has("__prerender_bypass")) return null
  const path = request.nextUrl.pathname.replace(/\/+$/, "") || "/"
  const f = await lookup(path)
  // An address nothing lives at: the site's "not found" page, with a real 404.
  if (f && !f.exists) return NextResponse.rewrite(new URL("/_not-found-page", request.nextUrl.origin), { status: 404 })
  return null
}

export async function proxy(request: NextRequest, event: NextFetchEvent) {
  return route(request, event)
}

async function route(request: NextRequest, event: NextFetchEvent) {
  const map = await load()
  if (!map.size) return (await missing(request)) ?? NextResponse.next()
  const from = norm(request.nextUrl.pathname)
  const r = map.get(from)
  if (!r) return (await missing(request)) ?? NextResponse.next()
  const target = r.to.startsWith("/") ? new URL(r.to, request.nextUrl.origin) : new URL(r.to)
  // Keep any campaign tags (?utm_…) on the way through.
  if (r.to.startsWith("/")) for (const [k, v] of request.nextUrl.searchParams) if (!target.searchParams.has(k)) target.searchParams.set(k, v)
  event.waitUntil(
    fetch(`${BACKEND}/store/seo/redirects`, {
      method: "POST",
      headers: { "content-type": "application/json", "x-publishable-api-key": KEY, ...(request.headers.get("x-real-ip") ? { "x-real-ip": request.headers.get("x-real-ip")! } : {}) },
      body: JSON.stringify({ from }),
    }).catch(() => {})
  )
  return NextResponse.redirect(target, r.permanent ? 308 : 307)
}

export const config = {
  // Pages only: not Next's own files, the API, or files with an extension (pictures, fonts…).
  matcher: ["/((?!_next/|api/|.*\\.[a-zA-Z0-9]{2,5}$).*)"],
}
