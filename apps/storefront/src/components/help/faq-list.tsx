"use client"

import { useEffect, useMemo, useState } from "react"
import { plainText, type Section } from "@/lib/page-body"

// Questions and answers: each question opens its answer. A search box narrows the list; a link
// to #question-id opens that question.
export function FaqList({ intro, sections }: { intro: string; sections: Section[] }) {
  const [q, setQ] = useState("")
  const [open, setOpen] = useState<Set<string>>(new Set())

  useEffect(() => {
    const fromHash = () => {
      const id = decodeURIComponent(window.location.hash.slice(1))
      if (!id || !sections.some((s) => s.id === id)) return
      setOpen((o) => new Set(o).add(id))
      requestAnimationFrame(() => document.getElementById(id)?.scrollIntoView({ block: "start" }))
    }
    fromHash()
    window.addEventListener("hashchange", fromHash)
    return () => window.removeEventListener("hashchange", fromHash)
  }, [sections])

  const words = q.toLowerCase().split(/\s+/).filter(Boolean)
  const texts = useMemo(() => sections.map((s) => `${s.title} ${plainText(s.html)}`.toLowerCase()), [sections])
  const shown = sections.filter((_, i) => words.every((w) => texts[i].includes(w)))
  const toggle = (id: string, on: boolean) =>
    setOpen((o) => {
      const n = new Set(o)
      if (on) n.add(id)
      else n.delete(id)
      return n
    })

  return (
    <div>
      {intro.trim() && <div className="help-body mb-8" dangerouslySetInnerHTML={{ __html: intro }} />}
      {sections.length > 5 && (
        <label className="relative mb-6 block">
          <span className="sr-only">Search the questions</span>
          <svg viewBox="0 0 20 20" className="pointer-events-none absolute left-4 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-muted" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
            <circle cx="9" cy="9" r="6" />
            <path d="m14 14 4 4" />
          </svg>
          <input
            type="search"
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search the questions"
            className="h-[52px] w-full rounded-md border border-rule bg-transparent pl-11 pr-4 text-[16px] outline-none placeholder:text-muted focus:border-ink"
          />
        </label>
      )}
      <div className="border-t border-rule">
        {shown.map((s) => {
          const isOpen = open.has(s.id) || words.length > 0
          return (
            <details key={s.id} id={s.id} open={isOpen} onToggle={(e) => toggle(s.id, (e.target as HTMLDetailsElement).open)} className="group scroll-mt-[110px] border-b border-rule">
              <summary className="flex cursor-pointer list-none items-start justify-between gap-6 py-5 text-[18px] font-semibold leading-snug hover:text-ink lg:py-6 lg:text-[19px] [&::-webkit-details-marker]:hidden">
                <span>{s.title}</span>
                <span aria-hidden="true" className="mt-[3px] grid h-6 w-6 shrink-0 place-items-center rounded-full border border-rule transition-transform group-open:rotate-45 group-open:border-ink">
                  <svg viewBox="0 0 12 12" className="h-3 w-3" fill="none" stroke="currentColor" strokeWidth="1.6">
                    <path d="M6 1.5v9M1.5 6h9" />
                  </svg>
                </span>
              </summary>
              <div className="help-body pb-6 pr-10" dangerouslySetInnerHTML={{ __html: s.html }} />
            </details>
          )
        })}
        {!shown.length && <p className="py-8 text-[16px] text-muted">No question matches &ldquo;{q}&rdquo;. Try other words, or contact us below.</p>}
      </div>
    </div>
  )
}
