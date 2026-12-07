"use client"

import Link from "next/link"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { Suspense, useCallback, useEffect, useRef, useState, useSyncExternalStore, useTransition } from "react"
import { type Bag, getBag } from "@/lib/bag"
import { getCartCount, removeLine, updateLine } from "@/lib/cart"
import { CART_CHANGED, notifyCartChanged } from "@/lib/cart-events"
import type { FooterLink, NavLink } from "@/lib/data"
import { formatPrice } from "@/lib/format"
import type { ShipTo } from "@/lib/region"
import { setShipTo } from "@/lib/region-actions"
import { track } from "@/lib/tracking/engine"
import { BagIcon, CloseIcon, GlobeIcon, MailIcon, MenuIcon, SearchIcon } from "./icons"
import { Logo, Wordmark } from "./wordmark"

// Pages laid out in two columns (pictures + a side column): the header box moves into the
// side column on large screens.
const SPLIT = [/^\/products\/[^/]+$/, /^\/history(\/[^/]+)?$/, /^\/contact$/, /^\/news\/[^/]+$/, /^\/designers\/[^/]+$/, /^\/exhibitions\/[^/]+$/]
export const isSplit = (path: string) => SPLIT.some((r) => r.test(path))

// What the header box shows in the middle on each page (the logo where there's no title).
const TITLES: [RegExp, string][] = [
  [/^\/history/, "History"],
  [/^\/designers/, "Designers"],
  [/^\/exhibitions/, "Exhibitions"],
  [/^\/news/, "News"],
  [/^\/contact/, "Contact"],
  [/^\/help/, "Help"],
  [/^\/cart/, "Bag"],
  [/^\/checkout/, "Checkout"],
  [/^\/account/, "Account"],
  [/^\/list/, "Saved"],
  [/^\/order/, "Your order"],
]

export type ShellProps = {
  logo: string | null
  shipTo: ShipTo
  signedIn: boolean
  menu: { shop_label: string; links: NavLink[] }
  footer: { tagline: string; links: FooterLink[] }
  newsletter: { title: string; body: string; button: string }
}

type Drop = "menu" | "search" | "newsletter" | null

function SearchBox({ onClose }: { onClose: () => void }) {
  const router = useRouter()
  const [q, setQ] = useState("")
  const [results, setResults] = useState<{ title: string; subtitle: string | null; handle: string; image: string | null; price: number | null; currency: string }[]>([])
  const [busy, setBusy] = useState(false)
  const term = q.trim()
  const shown = term.length >= 2 ? results : []
  useEffect(() => {
    if (term.length < 2) return
    const ctl = new AbortController()
    const t = setTimeout(() => {
      setBusy(true)
      fetch(`/api/search?q=${encodeURIComponent(term)}`, { signal: ctl.signal })
        .then((r) => r.json())
        .then((d: { results: typeof results }) => {
          setResults(d.results ?? [])
          setBusy(false)
          track("Search", { search: term, results: d.results?.length ?? 0 })
        })
        .catch(() => setBusy(false))
    }, 180)
    return () => {
      clearTimeout(t)
      ctl.abort()
    }
  }, [term])
  return (
    <div className="border-t border-black">
      <form
        role="search"
        onSubmit={(e) => {
          e.preventDefault()
          if (q.trim()) {
            onClose()
            router.push(`/shop?q=${encodeURIComponent(q.trim())}`)
          }
        }}
        className="flex items-center gap-2 px-3 py-3"
      >
        <label htmlFor="lp-search" className="sr-only">
          Search the shop
        </label>
        <input
          id="lp-search"
          autoFocus
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search: chair, rug, indigo…"
          autoComplete="off"
          className="h-10 min-w-0 flex-1 border-0 bg-transparent px-1 text-[18px] font-semibold uppercase tracking-[-0.01em] outline-none placeholder:font-normal placeholder:normal-case placeholder:text-black/35"
        />
        {busy && <span className="caps text-black/40">…</span>}
      </form>
      {shown.length > 0 && (
        <ul className="max-h-[52svh] overflow-y-auto border-t border-black">
          {shown.map((r) => (
            <li key={r.handle} className="border-b border-black last:border-b-0">
              <Link href={`/products/${r.handle}`} onClick={onClose} className="flex items-center gap-3 px-3 py-2 hover:bg-chalk">
                <span className="relative h-14 w-14 shrink-0 bg-white">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {r.image && <img src={r.image} alt="" className="absolute inset-0 h-full w-full object-contain" />}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[15px] font-bold uppercase leading-tight">{r.title}</span>
                  {r.subtitle && <span className="block truncate text-[12px] text-black/60">{r.subtitle}</span>}
                </span>
                <span className="caps shrink-0">{formatPrice(r.price, r.currency)}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      {term.length >= 2 && !busy && shown.length === 0 && <p className="border-t border-black px-4 py-4 text-[13px] text-black/60">Nothing matches “{q.trim()}”.</p>}
    </div>
  )
}

function NewsletterBox({ title, body, button }: ShellProps["newsletter"]) {
  const [state, setState] = useState<"idle" | "sending" | "done" | "error">("idle")
  const submit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const email = new FormData(e.currentTarget).get("email")
    setState("sending")
    try {
      const res = await fetch("/api/newsletter", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email, source: "menu" }) })
      setState(res.ok ? "done" : "error")
      if (res.ok) track("Lead")
    } catch {
      setState("error")
    }
  }
  return (
    <div className="border-t border-black px-5 py-6 text-center">
      <p className="text-[22px] font-bold uppercase leading-none tracking-[-0.02em]">{title}</p>
      {body && <p className="mx-auto mt-3 max-w-[320px] text-[13px] text-black/70">{body}</p>}
      {state === "done" ? (
        <p className="mt-5 caps">Thank you. You&apos;re on the list.</p>
      ) : (
        <form onSubmit={submit} className="mt-5 flex border border-black">
          <label htmlFor="lp-news" className="sr-only">
            Email
          </label>
          <input id="lp-news" name="email" type="email" required autoComplete="email" placeholder="Your email" className="h-11 min-w-0 flex-1 bg-white px-3 text-[14px] outline-none" />
          <button type="submit" disabled={state === "sending"} className="caps h-11 shrink-0 border-l border-black bg-black px-4 text-white disabled:opacity-60">
            {state === "sending" ? "…" : button || "Subscribe"}
          </button>
        </form>
      )}
      {state === "error" && <p className="mt-2 text-[12px] text-love">That didn&apos;t work. Please check the email and try again.</p>}
    </div>
  )
}

function BagPanel({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [bag, setBag] = useState<Bag | null>(null)
  const [pending, start] = useTransition()
  const load = useCallback(() => {
    getBag()
      .then(setBag)
      .catch(() => {})
  }, [])
  useEffect(() => {
    if (open) load()
  }, [open, load])
  useEffect(() => {
    window.addEventListener(CART_CHANGED, load)
    return () => window.removeEventListener(CART_CHANGED, load)
  }, [load])
  const change = (fn: () => Promise<unknown>) =>
    start(async () => {
      await fn()
      notifyCartChanged()
      load()
    })
  const currency = bag?.currency ?? "inr"
  return (
    <aside
      aria-label="Bag"
      aria-hidden={!open}
      className={`fixed inset-y-0 right-0 z-[66] flex w-full max-w-[var(--side-w)] flex-col border-l border-black bg-white transition-transform duration-300 ease-[cubic-bezier(0.2,0.8,0.2,1)] max-lg:max-w-[440px] ${
        open ? "translate-x-0" : "pointer-events-none translate-x-full"
      }`}
    >
      <div className="flex h-[calc(var(--edge)*2+var(--header-h))] shrink-0 items-center justify-between border-b border-black px-[var(--edge)]">
        <p className="text-[22px] font-bold uppercase tracking-[-0.02em]">Bag{bag?.count ? ` (${bag.count})` : ""}</p>
        <button type="button" onClick={onClose} className="lp-square" aria-label="Close the bag">
          <CloseIcon size={18} />
        </button>
      </div>
      <div className={`min-h-0 flex-1 overflow-y-auto ${pending ? "opacity-60" : ""}`}>
        {!bag ? (
          <p className="p-[var(--edge)] text-black/50">…</p>
        ) : bag.items.length === 0 ? (
          <div className="p-[var(--edge)]">
            <p className="text-[15px]">Your bag is empty.</p>
            <Link href="/shop" onClick={onClose} className="btn btn-solid mt-5">
              See the collection
            </Link>
          </div>
        ) : (
          <ul>
            {bag.items.map((l) => (
              <li key={l.id} className="flex gap-4 border-b border-black px-[var(--edge)] py-4">
                <Link href={l.handle ? `/products/${l.handle}` : "/shop"} onClick={onClose} className="relative h-[88px] w-[88px] shrink-0 border border-black bg-white">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {l.thumbnail && <img src={l.thumbnail} alt="" className="absolute inset-[6%] h-[88%] w-[88%] object-contain" />}
                </Link>
                <div className="flex min-w-0 flex-1 flex-col">
                  <div className="flex items-start justify-between gap-3">
                    <Link href={l.handle ? `/products/${l.handle}` : "/shop"} onClick={onClose} className="text-[16px] font-bold uppercase leading-tight">
                      {l.title}
                    </Link>
                    <span className="caps shrink-0">{formatPrice(l.total, currency)}</span>
                  </div>
                  {l.variant && <p className="mt-0.5 text-[12px] text-black/60">{l.variant}</p>}
                  {!l.selected && <p className="mt-0.5 text-[12px] text-black/60">Saved for later (not in this order)</p>}
                  <div className="mt-auto flex items-center justify-between pt-3">
                    <div className="flex h-8 items-center border border-black">
                      <button type="button" aria-label="One less" className="h-full w-8" onClick={() => change(() => updateLine(l.id, l.quantity - 1))}>
                        −
                      </button>
                      <span className="w-7 text-center text-[13px] font-semibold">{l.quantity}</span>
                      <button type="button" aria-label="One more" className="h-full w-8" onClick={() => change(() => updateLine(l.id, l.quantity + 1))}>
                        +
                      </button>
                    </div>
                    <button type="button" className="caps underline underline-offset-4" onClick={() => change(() => removeLine(l.id))}>
                      Remove
                    </button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        )}
      </div>
      {bag && bag.items.length > 0 && (
        <div className="shrink-0 border-t border-black px-[var(--edge)] py-5">
          <div className="flex items-baseline justify-between">
            <span className="caps">Subtotal</span>
            <span className="text-[20px] font-bold">{formatPrice(bag.item_total, currency)}</span>
          </div>
          <p className="mt-1 text-[12px] text-black/60">{currency === "inr" ? "GST included. Free delivery across India." : "Shipping is added at checkout. Import duties are paid on delivery."}</p>
          <div className="mt-4 grid grid-cols-2 gap-2">
            <Link href="/cart" onClick={onClose} className="btn btn-outline">
              View bag
            </Link>
            <Link href="/checkout" onClick={onClose} className="btn btn-solid">
              Checkout
            </Link>
          </div>
        </div>
      )}
    </aside>
  )
}

// A veil while the next page loads after a click (only if it takes more than a moment). It
// belongs to the address the click left from, so it lifts as soon as the address changes.
function useNavigationVeil() {
  const pathname = usePathname()
  const search = useSearchParams()
  const here = `${pathname}?${search.toString()}`
  const [leaving, setLeaving] = useState<string | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  useEffect(() => {
    const click = (e: MouseEvent) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
      const a = (e.target as Element).closest("a")
      if (!a || a.target === "_blank" || a.hasAttribute("download")) return
      const url = new URL(a.href, location.href)
      if (url.origin !== location.origin || (url.pathname === location.pathname && url.search === location.search)) return
      const from = `${location.pathname}?${location.search.replace(/^\?/, "")}`
      if (timer.current) clearTimeout(timer.current)
      timer.current = setTimeout(() => {
        setLeaving(from)
        // Never stuck: a navigation that doesn't happen lifts it after a while.
        timer.current = setTimeout(() => setLeaving(null), 8000)
      }, 160)
    }
    document.addEventListener("click", click)
    return () => document.removeEventListener("click", click)
  }, [])
  return leaving === here
}

function Veil() {
  const on = useNavigationVeil()
  return (
    <div className="lp-veil" data-on={on ? "" : undefined} aria-hidden="true">
      <Wordmark className="text-[34px] opacity-90" />
    </div>
  )
}

// The loading screen: the wordmark on white, on the first page of a visit only.
const PRELOAD_SCRIPT = `try{if(!sessionStorage.getItem('loom_seen')){document.documentElement.setAttribute('data-preload','')}}catch(e){}`

const noSubscribe = () => () => {}

function Preloader({ logo }: { logo: string | null }) {
  const [gone, setGone] = useState(false)
  const [finished, setFinished] = useState(false)
  // In the page as sent (the script decides whether it shows); in the browser, only on the
  // first page of a visit.
  const first = useSyncExternalStore(noSubscribe, () => document.documentElement.hasAttribute("data-preload"), () => true)
  useEffect(() => {
    const html = document.documentElement
    if (!html.hasAttribute("data-preload")) return
    try {
      sessionStorage.setItem("loom_seen", "1")
    } catch {}
    const started = performance.now()
    const finish = () => {
      const wait = Math.max(0, 900 - (performance.now() - started))
      setTimeout(() => {
        setGone(true)
        setTimeout(() => {
          html.removeAttribute("data-preload")
          setFinished(true)
        }, 650)
      }, wait)
    }
    if (document.readyState === "complete") finish()
    else window.addEventListener("load", finish, { once: true })
    const safety = setTimeout(finish, 4000)
    return () => clearTimeout(safety)
  }, [])
  if (!first || finished) return null
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: PRELOAD_SCRIPT }} />
      <div className="lp-preloader" data-gone={gone ? "" : undefined} aria-hidden="true">
        <Logo src={logo} className="max-h-[90px] w-auto max-w-[70vw]" wordmarkClass="text-[clamp(44px,9vw,120px)]" />
      </div>
    </>
  )
}

export function Shell(props: ShellProps) {
  const pathname = usePathname()
  const router = useRouter()
  const [drop, setDrop] = useState<Drop>(null)
  const [bagOpen, setBagOpen] = useState(false)
  const [count, setCount] = useState(0)
  const [shipping, startShip] = useTransition()
  const split = isSplit(pathname)
  const title = TITLES.find(([r]) => r.test(pathname))?.[1] ?? null

  // Close everything when the page changes (set while rendering, React's way to reset state
  // when a value changes).
  const [shownPath, setShownPath] = useState(pathname)
  if (shownPath !== pathname) {
    setShownPath(pathname)
    setDrop(null)
    setBagOpen(false)
  }

  // The bag counter.
  useEffect(() => {
    let alive = true
    const load = () =>
      getCartCount()
        .then((n) => alive && setCount(n))
        .catch(() => {})
    load()
    const opened = () => setBagOpen(true)
    window.addEventListener(CART_CHANGED, load)
    window.addEventListener("loom:open-bag", opened)
    window.addEventListener("focus", load)
    return () => {
      alive = false
      window.removeEventListener(CART_CHANGED, load)
      window.removeEventListener("loom:open-bag", opened)
      window.removeEventListener("focus", load)
    }
  }, [])

  // Esc closes; the page behind doesn't scroll while something is open.
  const anything = !!drop || bagOpen
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setDrop(null)
        setBagOpen(false)
      }
    }
    window.addEventListener("keydown", key)
    return () => window.removeEventListener("keydown", key)
  }, [])
  useEffect(() => {
    document.documentElement.style.overflow = anything ? "hidden" : ""
    return () => {
      document.documentElement.style.overflow = ""
    }
  }, [anything])

  const toggle = (d: Exclude<Drop, null>) => {
    setBagOpen(false)
    setDrop((cur) => (cur === d ? null : d))
  }

  const ship = (to: ShipTo) =>
    startShip(async () => {
      await setShipTo(to)
      notifyCartChanged()
      router.refresh()
    })

  const links = [{ label: props.menu.shop_label || "Shop", href: "/shop" }, ...props.menu.links]
  const isCurrent = (href: string) => (href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`))

  return (
    <>
      <Preloader logo={props.logo} />
      <div className="lp-blur" data-open={anything ? "" : undefined} onClick={() => (setDrop(null), setBagOpen(false))} aria-hidden="true" />
      <header className="lp-header" data-split={split ? "" : undefined} style={drop ? { zIndex: 62 } : undefined}>
        <div className="lp-header-row">
          <div className="flex items-center">
            <button
              type="button"
              className="lp-icon-btn -ml-1"
              aria-label={drop === "menu" || drop === "newsletter" ? "Close the menu" : "Open the menu"}
              aria-expanded={drop === "menu" || drop === "newsletter"}
              onClick={() => toggle("menu")}
            >
              {drop === "menu" || drop === "newsletter" ? <CloseIcon /> : <MenuIcon />}
            </button>
          </div>
          <Link href="/" className="group lp-logo relative" aria-label="The Loom Project, home">
            {title && !drop ? (
              <>
                <span className="lp-page-title transition-opacity duration-150 group-hover:opacity-0">{title}</span>
                <span className="absolute inset-0 flex items-center justify-center opacity-0 transition-opacity duration-150 group-hover:opacity-100">
                  <Logo src={props.logo} className="max-h-[24px] w-auto" />
                </span>
              </>
            ) : (
              <Logo src={props.logo} className="max-h-[26px] w-auto" />
            )}
          </Link>
          <div className="flex items-center justify-end gap-1">
            <button type="button" className="lp-icon-btn" aria-label={drop === "search" ? "Close search" : "Search"} aria-expanded={drop === "search"} onClick={() => toggle("search")}>
              {drop === "search" ? <CloseIcon size={20} /> : <SearchIcon />}
            </button>
            <button
              type="button"
              className="lp-icon-btn relative -mr-1"
              aria-label={count ? `Bag, ${count} item${count === 1 ? "" : "s"}` : "Bag"}
              onClick={() => {
                setDrop(null)
                setBagOpen((o) => !o)
              }}
            >
              <BagIcon />
              {count > 0 && (
                <span className="absolute right-0 top-0 flex h-[15px] min-w-[15px] items-center justify-center bg-black px-[3px] text-[9px] font-bold leading-none text-white">
                  {count > 99 ? "99+" : count}
                </span>
              )}
            </button>
          </div>
        </div>

        <div className="lp-drop" data-open={drop ? "" : undefined}>
          <div>
            {drop === "search" && <SearchBox onClose={() => setDrop(null)} />}
            {drop === "newsletter" && <NewsletterBox {...props.newsletter} />}
            {drop === "menu" && (
              <nav aria-label="Main" className="border-t border-black">
                <div className="lp-menu-links">
                  {links.map((l) => (
                    <Link key={l.href + l.label} href={l.href} aria-current={isCurrent(l.href) ? "page" : undefined}>
                      {l.label}
                    </Link>
                  ))}
                </div>
                <div className="grid grid-cols-2 border-t border-black">
                  <button
                    type="button"
                    disabled={shipping}
                    onClick={() => ship(props.shipTo === "in" ? "intl" : "in")}
                    className="caps flex h-12 items-center justify-center gap-2 disabled:opacity-50"
                    title="Prices and delivery for your country"
                  >
                    <GlobeIcon />
                    {shipping ? "…" : props.shipTo === "in" ? "Ship to: India ₹" : "Ship to: World $"}
                  </button>
                  <button type="button" onClick={() => setDrop("newsletter")} className="caps flex h-12 items-center justify-center gap-2 border-l border-black">
                    <MailIcon />
                    Newsletter
                  </button>
                </div>
                <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 bg-black px-4 py-2.5 text-[11px] font-bold uppercase tracking-[0.03em] text-white">
                  <Link href="/account">{props.signedIn ? "Your account" : "Sign in"}</Link>
                  <Link href="/list">Saved</Link>
                  {props.footer.links.slice(0, 4).map((l) => (
                    <Link key={l.href} href={l.href}>
                      {l.label}
                    </Link>
                  ))}
                </div>
                <p className="px-4 py-2 text-center text-[10.5px] font-semibold uppercase tracking-[0.02em]">
                  {props.footer.tagline} · © {new Date().getFullYear()} The Loom Project
                </p>
              </nav>
            )}
          </div>
        </div>
      </header>
      <BagPanel open={bagOpen} onClose={() => setBagOpen(false)} />
      <Suspense fallback={null}>
        <Veil />
      </Suspense>
    </>
  )
}

// Opens the bag panel from anywhere (e.g. after "Add to bag").
export const openBag = () => window.dispatchEvent(new Event("loom:open-bag"))
