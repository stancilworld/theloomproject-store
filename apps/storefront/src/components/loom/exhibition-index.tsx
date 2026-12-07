"use client"

import Link from "next/link"
import { useState } from "react"
import { ArrowUpRight } from "./icons"

export type ExhibitionRow = { handle: string; title: string; place: string; year: number | null; cover: string | null }

// Exhibitions as an index: one line each, the year, the name in big letters and where. On a
// computer the picture of the line under the pointer shows on the right; on phones every line
// carries its own picture.
export function ExhibitionIndex({ rows }: { rows: ExhibitionRow[] }) {
  const [on, setOn] = useState(0)
  return (
    <div className="relative lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(320px,38vw)]">
      <ol className="border-t border-black">
        {rows.map((r, i) => (
          <li key={r.handle}>
            <Link
              href={`/exhibitions/${r.handle}`}
              onPointerEnter={() => setOn(i)}
              onFocus={() => setOn(i)}
              className="group grid grid-cols-[64px_minmax(0,1fr)_auto] items-start gap-x-3 border-b border-black px-[var(--edge)] py-5 lg:grid-cols-[110px_minmax(0,1fr)_auto] lg:py-6"
            >
              <span className="caps pt-1.5">{r.year ?? ""}</span>
              <span className="min-w-0">
                <span className="block text-[30px] font-bold uppercase leading-[0.9] tracking-[-0.03em] group-hover:underline group-hover:decoration-[3px] group-hover:underline-offset-[6px] lg:text-[52px]">{r.title}</span>
                {r.place && <span className="caps mt-2 block text-black/60">{r.place}</span>}
                {r.cover && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={r.cover} alt="" loading="lazy" className="mt-4 aspect-[4/3] w-full border border-black object-cover lg:hidden" />
                )}
              </span>
              <ArrowUpRight className="mt-2" />
            </Link>
          </li>
        ))}
      </ol>
      <div className="sticky top-0 hidden h-svh border-l border-t border-black lg:block" aria-hidden="true">
        {rows.map((r, i) =>
          r.cover ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img key={r.handle} src={r.cover} alt="" className="absolute inset-0 h-full w-full object-cover transition-opacity duration-500" style={{ opacity: i === on ? 1 : 0 }} />
          ) : null
        )}
      </div>
    </div>
  )
}
