import type { Metadata } from "next"
import Link from "next/link"
import { Suspense } from "react"
import { StillNeedHelp } from "@/components/help/help-shell"
import { type HelpEntry, HelpSearch } from "@/components/help/help-search"
import { helpGroups } from "@/components/help/help-topics"
import { getHelpPages } from "@/lib/data"
import { bodyHtml, isFaqPage, plainText, sectionsOf } from "@/lib/page-body"
import { seoMetadata } from "@/lib/seo"

export const generateMetadata = (): Promise<Metadata> =>
  seoMetadata({ path: "/help", title: "Help centre", description: "Answers about orders, delivery, returns, playing chess online, tournaments and your account at The Loom Project." })

async function HelpHome() {
  const pages = await getHelpPages()
  const groups = helpGroups(pages)
  // Everything the search can find: each page, and each question or section in it.
  const entries: HelpEntry[] = []
  for (const p of pages) {
    if (p.handle === "contact") continue
    const { intro, sections } = sectionsOf(bodyHtml(p.body))
    entries.push({ title: p.title, href: `/help/${p.handle}`, where: "Help page", text: plainText(intro).slice(0, 400) })
    const faq = isFaqPage(p.handle, sections)
    for (const s of sections) entries.push({ title: s.title, href: `/help/${p.handle}#${s.id}`, where: faq ? p.title : `In ${p.title}`, text: plainText(s.html).slice(0, 600) })
  }
  entries.push({ title: "Delete your account", href: "/help/delete-account", where: "Help page", text: "delete account remove data app website" })
  entries.push({ title: "Contact us", href: "/contact", where: "Email, WhatsApp or a message", text: "contact email phone whatsapp support" })

  const faqs = pages.find((p) => p.handle === "faqs")
  const popular = faqs ? sectionsOf(bodyHtml(faqs.body)).sections.slice(0, 6) : []

  return (
    <div className="mb-[96px] lg:mb-[140px]">
      <section className="bg-[#111] text-white">
        <div className="mx-auto flex max-w-[1440px] flex-col items-start gap-7 px-5 py-[52px] lg:px-[96px] lg:py-[84px]">
          <div>
            <h1 className="font-display h-page">How can we help?</h1>
            <p className="mt-3 max-w-[560px] text-[17px] leading-[27px] text-white/70 lg:text-[19px]">Answers about your orders, playing on The Loom Project, and your account.</p>
          </div>
          <HelpSearch entries={entries} />
        </div>
      </section>

      <div className="mx-auto max-w-[1440px] px-5 lg:px-[96px]">
        <div className="mt-12 grid gap-x-10 gap-y-12 md:grid-cols-2 lg:mt-16 xl:grid-cols-3">
          {groups.map((g) => (
            <section key={g.title} aria-labelledby={`g-${g.title}`}>
              <h2 id={`g-${g.title}`} className="font-display h-sub border-b-2 border-ink pb-3">
                {g.title}
              </h2>
              <ul>
                {g.links.map((l) => (
                  <li key={l.handle} className="border-b border-rule">
                    <Link href={l.href} className="group flex items-start justify-between gap-4 py-4">
                      <span className="min-w-0">
                        <span className="block text-[17px] font-semibold leading-snug group-hover:underline group-hover:decoration-amber group-hover:decoration-2 group-hover:underline-offset-4">{l.title}</span>
                        {l.about && <span className="mt-1 line-clamp-2 block text-[14px] leading-[21px] text-muted">{l.about}</span>}
                      </span>
                      <svg viewBox="0 0 16 16" className="mt-1 h-4 w-4 shrink-0 transition-transform group-hover:translate-x-0.5" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                        <path d="m6 3 5 5-5 5" />
                      </svg>
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>

        {popular.length > 0 && (
          <section aria-labelledby="popular" className="mt-16 lg:mt-20">
            <h2 id="popular" className="font-display h-section">
              Common questions
            </h2>
            <ul className="mt-6 grid gap-x-10 md:grid-cols-2">
              {popular.map((s) => (
                <li key={s.id} className="border-b border-rule">
                  <Link href={`/help/faqs#${s.id}`} className="block py-4 text-[17px] leading-snug underline-offset-4 hover:underline">
                    {s.title}
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        )}

        <StillNeedHelp />
      </div>
    </div>
  )
}

export default function HelpPage() {
  return (
    <Suspense fallback={<div className="h-[900px]" />}>
      <HelpHome />
    </Suspense>
  )
}
