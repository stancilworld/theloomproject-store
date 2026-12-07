import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { Suspense } from "react"
import { FaqList } from "@/components/help/faq-list"
import { HelpShell } from "@/components/help/help-shell"
import { helpGroups } from "@/components/help/help-topics"
import { getHelpPages, getSitePage } from "@/lib/data"
import { bodyHtml, isFaqPage, plainText, sectionsOf, withHeadingIds } from "@/lib/page-body"
import { seoMetadata } from "@/lib/seo"

export async function generateMetadata({ params }: PageProps<"/help/[slug]">): Promise<Metadata> {
  const { slug } = await params
  const page = await getSitePage(slug)
  return page ? seoMetadata({ path: `/help/${page.handle}`, title: page.title, description: plainText(bodyHtml(page.body)).slice(0, 155) }) : { title: "Help" }
}

async function Help({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const [page, pages] = await Promise.all([getSitePage(slug), getHelpPages()])
  if (!page) {
    notFound()
  }
  const html = bodyHtml(page.body)
  const { intro, level, sections } = sectionsOf(html)
  const faq = isFaqPage(page.handle, sections)
  return (
    <HelpShell title={page.title} current={page.handle} groups={helpGroups(pages)} updated={page.updated_at} contents={faq ? undefined : sections}>
      {faq ? <FaqList intro={intro} sections={sections} /> : <div className="help-body" dangerouslySetInnerHTML={{ __html: withHeadingIds(html, level) }} />}
    </HelpShell>
  )
}

export default function HelpPage(props: PageProps<"/help/[slug]">) {
  return (
    <Suspense fallback={<div className="h-[900px]" />}>
      <Help params={props.params} />
    </Suspense>
  )
}
