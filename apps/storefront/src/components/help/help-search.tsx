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
          placeholder="Search for delivery, returns, ratings…"
          className="h-[60px] w-full rounded-md border-0 bg-white pl-14 pr-5 text-[17px] text-black shadow-[0_1px_0_rgba(0,0,0,0.08)] outline-none ring-2 ring-transparent placeholder:text-black/45 focus:ring-black"
        />
      </label>
      {words.length > 0 && (
        <div className="absolute inset-x-0 top-[68px] z-20 overflow-hidden rounded-md bg-white text-black shadow-[0_12px_40px_rgba(0,0,0,0.18)]">
          {found.length ? (
            <ul>
              {found.map(({ e }) => (
                <li key={e.href} className="border-b border-black/10 last:border-0">
                  <Link href={e.href} className="block px-5 py-3.5 hover:bg-black/[0.04]">
                    <span className="block text-[16px] font-semibold leading-snug">{e.title}</span>
                    <span className="mt-0.5 block text-[13px] text-black/55">{e.where}</span>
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
