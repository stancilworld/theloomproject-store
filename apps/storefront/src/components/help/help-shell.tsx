import Link from "next/link"
import type { ReactNode } from "react"
import type { Section } from "@/lib/page-body"
import type { HelpGroup } from "./help-topics"

const when = (iso?: string) => (iso ? new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" }) : null)

function TopicNav({ groups, current }: { groups: HelpGroup[]; current: string }) {
  return (
    <nav aria-label="Help topics" className="flex flex-col gap-7">
      {groups.map((g) => (
        <div key={g.title}>
          <p className="caps text-black/45">{g.title}</p>
          <ul className="mt-2 flex flex-col">
            {g.links.map((l) => (
              <li key={l.handle}>
                <Link
                  href={l.href}
                  aria-current={l.handle === current ? "page" : undefined}
                  className="-ml-3 block border-l-2 border-transparent py-[6px] pl-3 text-[13px] font-semibold uppercase leading-snug hover:underline aria-[current=page]:border-black"
                >
                  {l.title}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </nav>
  )
}

export function StillNeedHelp() {
  return (
    <section aria-labelledby="still-need-help" className="mt-16 flex flex-col items-start gap-5 border border-black p-5 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <h2 id="still-need-help" className="text-[22px] font-bold uppercase leading-none tracking-[-0.02em]">
          Still need help?
        </h2>
        <p className="mt-2 text-[13px] text-black/65">Write to us and we&apos;ll get back to you within one working day.</p>
      </div>
      <Link href="/contact" className="btn btn-solid shrink-0">
        Write to us
      </Link>
    </section>
  )
}

// A help page: where it sits, its title, the menu of help topics, and its text.
export function HelpShell({
  title,
  current,
  groups,
  updated,
  contents,
  children,
}: {
  title: string
  current: string
  groups: HelpGroup[]
  updated?: string
  // Headings to list beside a long page.
  contents?: Section[]
  children: ReactNode
}) {
  const date = when(updated)
  return (
    <div className="mx-auto max-w-[1360px] px-[var(--edge)] pb-28 pt-[calc(var(--header-h)+var(--edge)*2+28px)] lg:pt-[calc(var(--header-h)+var(--edge)*2+48px)]">
      <nav aria-label="Breadcrumb" className="caps">
        <Link href="/help" className="underline-offset-4 hover:underline">
          Help
        </Link>
        <span aria-hidden="true" className="mx-2">
          /
        </span>
        <span className="text-black/50">{title}</span>
      </nav>

      <div className="mt-6 grid grid-cols-1 gap-10 lg:mt-8 lg:grid-cols-[230px_minmax(0,1fr)] lg:gap-14 xl:grid-cols-[230px_minmax(0,760px)_200px] xl:justify-between">
        <aside className="order-2 lg:order-1">
          <details className="group border border-black lg:hidden">
            <summary className="caps flex cursor-pointer list-none items-center justify-between px-4 py-3.5">
              All help topics
              <svg viewBox="0 0 16 16" className="h-4 w-4 transition-transform group-open:rotate-180" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                <path d="m4 6 4 4 4-4" />
              </svg>
            </summary>
            <div className="border-t border-black px-4 py-5">
              <TopicNav groups={groups} current={current} />
            </div>
          </details>
          <div className="sticky top-[calc(var(--header-h)+var(--edge)*2+16px)] hidden lg:block">
            <TopicNav groups={groups} current={current} />
          </div>
        </aside>

        <article className="order-1 min-w-0 lg:order-2">
          <h1 className="border-b border-black pb-4 text-[34px] font-bold uppercase leading-[0.92] tracking-[-0.03em] lg:text-[54px]">{title}</h1>
          {date && <p className="caps mt-3 text-black/50">Updated {date}</p>}
          <div className="mt-8 lg:mt-10">{children}</div>
          <StillNeedHelp />
        </article>

        {contents && contents.length >= 3 ? (
          <aside className="order-3 hidden xl:block">
            <div className="sticky top-[calc(var(--header-h)+var(--edge)*2+16px)]">
              <p className="caps text-black/45">On this page</p>
              <ul className="mt-3 flex flex-col gap-2.5 border-l border-black">
                {contents.map((s) => (
                  <li key={s.id}>
                    <a href={`#${s.id}`} className="-ml-px block border-l-2 border-transparent pl-3.5 text-[13px] leading-snug text-black/60 hover:border-black hover:text-black">
                      {s.title}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          </aside>
        ) : (
          <div className="order-3 hidden xl:block" />
        )}
      </div>
    </div>
  )
}
