"use client"

import Link from "next/link"
import { useState } from "react"

export type HelpEntry = { title: string; href: string; where: string; text: string }

// The search box at the top of the Help centre: questions and sections from every help page.
export function HelpSearch({ entries }: { entries: HelpEntry[] }) {
  const [q, setQ] = useState("")
  const words = q.toLowerCase().split(/\s+/).filter(Boolean)
  const found = words.length
    ? entries
        .map((e) => {
          const title = e.title.toLowerCase()
          const all = `${title} ${e.text.toLowerCase()} ${e.where.toLowerCase()}`
          if (!words.every((w) => all.includes(w))) return null
          return { e, score: words.filter((w) => title.includes(w)).length }
        })
        .filter((x): x is { e: HelpEntry; score: number } => !!x)
        .sort((a, b) => b.score - a.score)
        .slice(0, 8)
    : []
  return (
    <div className="relative w-full max-w-[680px]">
      <label className="relative block">
        <span className="sr-only">Search help</span>
        <svg viewBox="0 0 20 20" className="pointer-events-none absolute left-5 top-1/2 h-5 w-5 -translate-y-1/2 text-black/50" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
          <circle cx="9" cy="9" r="6" />
          <path d="m14 14 4 4" />
        </svg>
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search: delivery, returns, care…"
          className="h-[56px] w-full border border-black bg-white pl-14 pr-5 text-[17px] font-semibold text-black outline-none placeholder:font-normal placeholder:text-black/40 focus:shadow-[inset_0_0_0_1px_#000]"
        />
      </label>
      {words.length > 0 && (
        <div className="absolute inset-x-0 top-[55px] z-20 overflow-hidden border border-black bg-white text-black">
          {found.length ? (
            <ul>
              {found.map(({ e }) => (
                <li key={e.href} className="border-b border-black last:border-0">
                  <Link href={e.href} className="block px-5 py-3 hover:bg-chalk">
                    <span className="block text-[15px] font-bold uppercase leading-snug">{e.title}</span>
                    <span className="mt-0.5 block text-[12px] text-black/55">{e.where}</span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <p className="px-5 py-4 text-[15px] text-black/60">
              Nothing found for &ldquo;{q}&rdquo;.{" "}
              <Link href="/contact" className="font-semibold underline underline-offset-4">
                Ask us
              </Link>
            </p>
          )}
        </div>
      )}
    </div>
  )
}
