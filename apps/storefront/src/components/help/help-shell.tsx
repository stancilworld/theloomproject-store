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
          <p className="text-[13px] font-semibold text-muted">{g.title}</p>
          <ul className="mt-2 flex flex-col">
            {g.links.map((l) => (
              <li key={l.handle}>
                <Link
                  href={l.href}
                  aria-current={l.handle === current ? "page" : undefined}
                  className="-ml-3 block border-l-2 border-transparent py-[7px] pl-3 text-[15px] leading-snug hover:text-ink aria-[current=page]:border-amber aria-[current=page]:font-semibold"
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
    <section aria-labelledby="still-need-help" className="mt-16 flex flex-col items-start gap-5 rounded-md bg-pill px-6 py-7 sm:flex-row sm:items-center sm:justify-between lg:px-9 lg:py-8">
      <div>
        <h2 id="still-need-help" className="font-display h-sub">
          Still need help?
        </h2>
        <p className="mt-1.5 text-[16px] text-muted">Write to us and we&apos;ll get back to you within one working day.</p>
      </div>
      <Link href="/contact" className="btn btn-solid shrink-0">
        Contact us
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
    <div className="mx-auto mb-[96px] max-w-[1440px] px-5 pt-[36px] lg:mb-[140px] lg:px-[64px] lg:pt-[52px] xl:px-[96px]">
      <nav aria-label="Breadcrumb" className="text-[14px] text-muted">
        <Link href="/help" className="underline-offset-4 hover:text-ink hover:underline">
          Help centre
        </Link>
        <span aria-hidden="true" className="mx-2">
          /
        </span>
        <span className="text-ink">{title}</span>
      </nav>

      <div className="mt-6 grid grid-cols-1 gap-10 lg:mt-8 lg:grid-cols-[230px_minmax(0,1fr)] lg:gap-14 xl:grid-cols-[230px_minmax(0,760px)_200px] xl:justify-between">
        <aside className="order-2 lg:order-1">
          <details className="group rounded-md border border-rule lg:hidden">
            <summary className="flex cursor-pointer list-none items-center justify-between px-4 py-3.5 text-[15px] font-semibold">
              All help topics
              <svg viewBox="0 0 16 16" className="h-4 w-4 transition-transform group-open:rotate-180" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                <path d="m4 6 4 4 4-4" />
              </svg>
            </summary>
            <div className="border-t border-rule px-4 py-5">
              <TopicNav groups={groups} current={current} />
            </div>
          </details>
          <div className="sticky top-[110px] hidden lg:block">
            <TopicNav groups={groups} current={current} />
          </div>
        </aside>

        <article className="order-1 min-w-0 lg:order-2">
          <h1 className="font-display h-page">{title}</h1>
          {date && <p className="mt-3 text-[14px] text-muted">Updated {date}</p>}
          <div className="mt-8 lg:mt-10">{children}</div>
          <StillNeedHelp />
        </article>

        {contents && contents.length >= 3 ? (
          <aside className="order-3 hidden xl:block">
            <div className="sticky top-[110px]">
              <p className="text-[13px] font-semibold text-muted">On this page</p>
              <ul className="mt-3 flex flex-col gap-2.5 border-l border-rule">
                {contents.map((s) => (
                  <li key={s.id}>
                    <a href={`#${s.id}`} className="-ml-px block border-l border-transparent pl-3.5 text-[14px] leading-snug text-muted hover:border-ink hover:text-ink">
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
