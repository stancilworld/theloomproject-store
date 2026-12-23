"use client"

import Link from "next/link"
import type { CSSProperties } from "react"
import { launch } from "@/lib/piece-flight"
import type { GridProduct } from "./product-grid"

// The homepage Grid: a catalogue page. Small pieces on soft grey squares, with a heading
// square for each group set in among them, zig-zagging down the page (columns 2, 4, 1, 3).

// Edit the groups here: their words, the shop page "View all" opens, and which pieces (by
// handle) belong to each, in order. Pieces not listed here follow at the end.
export const GRID_GROUPS = [
  {
    key: "seats",
    name: "Seats",
    view: "Seats",
    href: "/shop?category=seating",
    definition: "SEAT: noun. A place to land at the end of the day. Ours are strung by hand, knot by knot, so they give a little when you do.",
    pieces: ["khaat-daybed", "kursi-armchair", "taana-lounge-chair", "baana-bench", "gola-pouf"],
  },
  {
    key: "light",
    name: "Light",
    view: "Light",
    href: "/shop?category=lighting",
    definition: "LIGHT: noun. What a room looks like after dark. A woven shade lets it through in patterns, the way afternoon sun comes through a jaali.",
    pieces: ["bunai-pendant"],
  },
  {
    key: "storage",
    name: "Storage",
    view: "Storage",
    href: "/shop?category=storage",
    definition: "STORAGE: noun. Where things go so a room can breathe. Open weaves, because some things are worth leaving on show.",
    pieces: ["tala-shelf", "loop-coat-stand", "peti-side-table"],
  },
  {
    key: "objects",
    name: "Objects",
    view: "Objects",
    href: "/shop?category=objects",
    definition: "OBJECT: noun. The small things that make a house yours. Coiled, braided and wound — each one by a single pair of hands.",
    pieces: ["tokri-planters", "jharokha-mirror", "chakra-rug"],
  },
]

// Where everything sits on a computer screen, four to a row ("#seats" is a group's square).
// The group squares land in columns 2, 4, 1 and 3, one per row.
const DESKTOP = [
  ["khaat-daybed", "#seats", "kursi-armchair", "taana-lounge-chair"],
  ["baana-bench", "gola-pouf", "bunai-pendant", "#light"],
  ["#storage", "tala-shelf", "loop-coat-stand", "peti-side-table"],
  ["tokri-planters", "jharokha-mirror", "#objects", "chakra-rug"],
].flat()

type Group = (typeof GRID_GROUPS)[number]
type Square = { kind: "group"; group: Group } | { kind: "piece"; p: GridProduct; wide?: boolean }

export function HomeGrid({ products }: { products: GridProduct[] }) {
  const byHandle = new Map(products.map((p) => [p.handle, p]))
  const listed = new Set(GRID_GROUPS.flatMap((g) => g.pieces))

  // Page order (phones and tablets, and the keyboard): each group's band, then its pieces.
  const squares: Square[] = []
  for (const group of GRID_GROUPS) {
    squares.push({ kind: "group", group })
    const found = group.pieces.map((h) => byHandle.get(h)).filter((p): p is GridProduct => !!p)
    // Two to a row on tablets and phones: an odd last piece takes the whole row, so a group
    // never ends with an empty square.
    found.forEach((p, i) => squares.push({ kind: "piece", p, wide: found.length % 2 === 1 && i === found.length - 1 }))
  }
  for (const p of products) if (!listed.has(p.handle)) squares.push({ kind: "piece", p })

  // The place of each square on a computer: from DESKTOP while every piece is there,
  // otherwise simply in page order (a missing piece mustn't leave holes).
  const complete = DESKTOP.every((id) => id.startsWith("#") || byHandle.has(id))
  const idOf = (s: Square) => (s.kind === "group" ? `#${s.group.key}` : s.p.handle)
  const slot = (s: Square, n: number) => {
    const i = complete ? DESKTOP.indexOf(idOf(s)) : -1
    return i >= 0 ? i : complete ? DESKTOP.length + n : n
  }

  return (
    <section className="lp-cat" aria-labelledby="lp-cat-title">
      <h1 id="lp-cat-title" className="lp-cat-title">
        The collection
      </h1>
      <div className="lp-cat-grid">
        {squares.map((s, n) => {
          const i = slot(s, n)
          const place = { "--row": Math.floor(i / 4) + 1, "--col": (i % 4) + 1, "--d": `${Math.min(i, 15) * 45}ms` } as CSSProperties
          return s.kind === "group" ? <GroupSquare key={`g-${s.group.key}`} group={s.group} style={place} /> : <PieceSquare key={s.p.key} p={s.p} priority={i < 8} style={place} wide={!!s.wide} />
        })}
      </div>
    </section>
  )
}

function GroupSquare({ group, style }: { group: Group; style: CSSProperties }) {
  return (
    <div className="lp-cat-group" style={style}>
      <div>
        <Link href={group.href} className="lp-cat-all">
          View all {group.view} →
        </Link>
        <h2 className="lp-cat-name">{group.name}</h2>
      </div>
      <p className="lp-cat-def">{group.definition}</p>
    </div>
  )
}

function PieceSquare({ p, priority, style, wide }: { p: GridProduct; priority: boolean; style: CSSProperties; wide: boolean }) {
  const alt = `${p.title}${p.subtitle ? `, ${p.subtitle}` : ""}`
  return (
    <Link
      href={`/products/${p.handle}`}
      className="lp-cat-piece"
      data-wide={wide ? "" : undefined}
      style={style}
      onClick={(e) => {
        // The picture leaves its square and travels into the product page.
        if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
        const img = e.currentTarget.querySelector("img")
        if (img) launch(p.handle, img)
      }}
    >
      {p.images[0] && (
        // eslint-disable-next-line @next/next/no-img-element -- product cut-outs, contained in a square that holds its size
        <img src={p.images[0]} alt={alt} loading={priority ? "eager" : "lazy"} fetchPriority={priority ? "high" : undefined} decoding="async" />
      )}
      <span className="lp-cat-label">
        <span className="lp-cat-label-name">{p.title}</span>
        {p.subtitle && <span className="lp-cat-label-sub">{p.subtitle}</span>}
      </span>
      {p.price && <span className="lp-cat-price">{p.price}</span>}
    </Link>
  )
}
