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
  seoMetadata({ path: "/help", title: "Help centre", description: "Answers about orders, delivery in India and abroad, returns, caring for woven furniture, and your account at The Loom Project." })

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
  entries.push({ title: "Delete your account", href: "/help/delete-account", where: "Help page", text: "delete account remove data" })
  entries.push({ title: "Contact us", href: "/contact", where: "Email, WhatsApp or a message", text: "contact email phone whatsapp support" })

  const faqs = pages.find((p) => p.handle === "faqs")
  const popular = faqs ? sectionsOf(bodyHtml(faqs.body)).sections.slice(0, 6) : []

  return (
    <div className="mx-auto max-w-[1360px] px-[var(--edge)] pb-28 pt-[calc(var(--header-h)+var(--edge)*2+28px)] lg:pt-[calc(var(--header-h)+var(--edge)*2+48px)]">
      <section className="flex flex-col items-start gap-6 border-b border-line pb-8">
        <div>
          <h1 className="font-serif text-[51px] font-normal leading-[1] tracking-[-0.01em] lg:text-[79px]">How can we help?</h1>
          <p className="mt-3 max-w-[560px] text-[15px] leading-[1.45] text-black/70">Answers about your order, delivery in India and abroad, caring for your pieces, and your account.</p>
        </div>
        <HelpSearch entries={entries} />
      </section>

      <div>
        <div className="mt-10 grid gap-x-10 gap-y-12 md:grid-cols-2 xl:grid-cols-3">
          {groups.map((g) => (
            <section key={g.title} aria-labelledby={`g-${g.title}`}>
              <h2 id={`g-${g.title}`} className="border-b border-line pb-2 font-serif text-[23px] font-normal tracking-[-0.01em]">
                {g.title}
              </h2>
              <ul>
                {g.links.map((l) => (
                  <li key={l.handle} className="border-b border-line">
                    <Link href={l.href} className="group flex items-start justify-between gap-4 py-4">
                      <span className="min-w-0">
                        <span className="block font-serif text-[18px] font-normal leading-snug group-hover:underline group-hover:underline-offset-4">{l.title}</span>
                        {l.about && <span className="mt-1 line-clamp-2 block text-[13px] leading-snug text-black/60">{l.about}</span>}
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
            <h2 id="popular" className="border-b border-line pb-2 font-serif text-[25px] font-normal tracking-[-0.01em]">
              Common questions
            </h2>
            <ul className="grid gap-x-10 md:grid-cols-2">
              {popular.map((s) => (
                <li key={s.id} className="border-b border-line">
                  <Link href={`/help/faqs#${s.id}`} className="block py-3.5 text-[15px] font-semibold leading-snug underline-offset-4 hover:underline">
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
