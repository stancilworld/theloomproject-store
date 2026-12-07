import { type NextFetchEvent, type NextRequest, NextResponse } from "next/server"

// Redirects made in the admin (SEO → Redirects): an old address sends visitors and Google to
// the new one. The list is fetched from the store and kept for 60 seconds. Also: real 404s for
// missing items and real redirects for tournaments at the wrong address (below).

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
// A missing product, post, article, certificate, tournament, game or player gets a real 404
// (and a tournament at the wrong address a real redirect). Pages stream, so once they start
// the answer is already "200 OK": the check has to happen here, before the page. The same
// store and game-server lookups the pages use; results kept a minute. If a lookup fails, the
// page decides as before.

const GAME = (process.env.GAME_SERVER_URL || process.env.NEXT_PUBLIC_GAME_URL || "http://localhost:9200").replace(/\/$/, "")
type Found = { exists: boolean; mode?: string; handle?: string }
const found = new Map<string, { at: number; v: Found }>()
const pending = new Map<string, Promise<Found | null>>()

// /play/<segment> pages that aren't games.
const PLAY_PAGES = new Set(["analysis", "arena", "clubs", "computer", "shop", "friend", "friends", "history", "leaderboard", "my-tournaments", "news", "online", "openings", "player", "profile", "puzzles", "rules", "tournaments"])

const ask = async (url: string, store: boolean) => {
  const r = await fetch(url, { headers: store ? { "x-publishable-api-key": KEY } : {}, signal: AbortSignal.timeout(2500) })
  if (r.status === 404) return null
  if (!r.ok) throw new Error(String(r.status))
  return r.json().catch(() => ({}))
}

const lookups: [RegExp, (m: RegExpExecArray) => Promise<Found>][] = [
  [/^\/products\/([^/]+)$/, async (m) => {
    const d = (await ask(`${BACKEND}/store/products?handle=${encodeURIComponent(m[1])}&limit=1&fields=id`, true)) as { products?: unknown[] } | null
    return { exists: !!d?.products?.length }
  }],
  [/^\/blog\/([^/]+)$/, async (m) => ({ exists: !!(await ask(`${BACKEND}/store/posts/${encodeURIComponent(m[1])}`, true)) })],
  [/^\/play\/news\/([^/]+)$/, async (m) => ({ exists: !!(await ask(`${BACKEND}/store/news/${encodeURIComponent(m[1])}`, true)) })],
  [/^\/certificates\/([^/]+)$/, async (m) => ({ exists: !!(await ask(`${BACKEND}/store/certificates/${encodeURIComponent(m[1])}`, true)) })],
  [/^\/(?:play\/)?tournaments\/([^/]+)$/, async (m) => {
    const d = (await ask(`${BACKEND}/store/tournaments/${encodeURIComponent(m[1])}`, true)) as { tournament?: { mode: string; handle: string } } | null
    return d?.tournament ? { exists: true, mode: d.tournament.mode, handle: d.tournament.handle } : { exists: false }
  }],
  [/^\/play\/openings\/([^/]+)$/, async (m) => ({ exists: /^[a-z0-9-]{2,50}$/.test(m[1]) && !!(await ask(`${GAME}/game/openings/${m[1]}`, false)) })],
  [/^\/play\/player\/([A-Za-z0-9_]{3,60})$/, async (m) => ({ exists: !!(await ask(`${GAME}/game/profiles/${m[1]}`, false)) })],
  [/^\/play\/([A-Za-z0-9]{6,20})$/, async (m) => (PLAY_PAGES.has(m[1]) ? { exists: true } : { exists: !!(await ask(`${GAME}/game/games/${m[1]}/status`, false)) })],
  // Anything else directly under /play that isn't a Play page can't be a game (codes are 6-20
  // letters and digits).
  [/^\/play\/([^/]+)$/, async (m) => ({ exists: PLAY_PAGES.has(m[1]) })],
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

const missingOrMoved = async (request: NextRequest) => {
  // Draft previews (admins) see unpublished posts: leave those to the page.
  if (request.method !== "GET" || request.cookies.has("__prerender_bypass")) return null
  const path = request.nextUrl.pathname.replace(/\/+$/, "") || "/"
  const f = await lookup(path)
  if (!f) return null
  // An address nothing lives at: the site's "not found" page, with a real 404.
  if (!f.exists) return NextResponse.rewrite(new URL("/_not-found-page", request.nextUrl.origin), { status: 404 })
  const t = /^\/(play\/)?tournaments\/([^/]+)$/.exec(path)
  if (t && f.handle) {
    const want = f.mode === "online" ? `/play/tournaments/${f.handle}` : `/tournaments/${f.handle}`
    if (want !== path) {
      const to = new URL(want, request.nextUrl.origin)
      for (const [k, v] of request.nextUrl.searchParams) to.searchParams.set(k, v)
      return NextResponse.redirect(to, 308)
    }
  }
  return null
}

// The Android app opens Play with ?source=app; the site remembers that (a cookie) and then
// keeps the app on chess: the shop's home goes to Play and shop pages to the Shop inside Play
// (checkout, account and order pages stay as they are).
const APP_COOKIE = "loom_app"
const appTarget = (path: string) => {
  if (path === "/") return "/play"
  if (path === "/shop") return "/play/shop"
  if (path === "/cart") return "/play/shop/cart"
  const p = /^\/products\/([^/]+)$/.exec(path)
  return p ? `/play/shop/${p[1]}` : null
}

export async function proxy(request: NextRequest, event: NextFetchEvent) {
  const fromApp = request.nextUrl.searchParams.get("source") === "app"
  const app = fromApp || request.cookies.get(APP_COOKIE)?.value === "1"
  const to = app && request.method === "GET" ? appTarget(request.nextUrl.pathname.replace(/\/+$/, "") || "/") : null
  const res = to ? NextResponse.redirect(new URL(to, request.nextUrl.origin), 307) : await route(request, event)
  if (fromApp) {
    const secure = request.nextUrl.protocol === "https:"
    res.cookies.set(APP_COOKIE, "1", { path: "/", maxAge: 60 * 60 * 24 * 365, sameSite: "lax", secure })
    // No cookie banner in the app: it starts with essential cookies only (no analytics or ad
    // tags). Same format as lib/tracking/consent.ts; the choice can still be changed there.
    if (!request.cookies.get("loom_consent")) res.cookies.set("loom_consent", `v1.a0.m0.${Date.now()}`, { path: "/", maxAge: 180 * 86400, sameSite: "lax", secure })
  }
  return res
}

async function route(request: NextRequest, event: NextFetchEvent) {
  const map = await load()
  if (!map.size) return (await missingOrMoved(request)) ?? NextResponse.next()
  const from = norm(request.nextUrl.pathname)
  const r = map.get(from)
  if (!r) return (await missingOrMoved(request)) ?? NextResponse.next()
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
