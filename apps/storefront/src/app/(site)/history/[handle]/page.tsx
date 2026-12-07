import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { Suspense } from "react"
import { HistoryView } from "@/components/loom/history-view"
import { getHistory } from "@/lib/history"
import { excerpt } from "@/lib/page-body"
import { jsonLd, seoMetadata } from "@/lib/seo"
import { BRAND, SITE_URL } from "@/lib/site"

// One chapter of the History, open over the History page.

export async function generateMetadata({ params }: PageProps<"/history/[handle]">): Promise<Metadata> {
  const { handle } = await params
  const chapter = (await getHistory()).chapters.find((c) => c.handle === handle)
  if (!chapter) return { title: "Not found", robots: { index: false } }
  return seoMetadata({ path: `/history/${handle}`, title: `${chapter.title} · History`, description: excerpt(chapter.body, 160), image: chapter.images[0]?.url, type: "article" })
}

async function Chapter({ params }: { params: Promise<{ handle: string }> }) {
  const { handle } = await params
  const { chapters, intro } = await getHistory()
  const chapter = chapters.find((c) => c.handle === handle)
  if (!chapter) notFound()
  return (
    <>
      <HistoryView chapters={chapters} intro={intro} />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={jsonLd({
          "@context": "https://schema.org",
          "@type": "Article",
          headline: chapter.title,
          description: excerpt(chapter.body, 200),
          image: chapter.images.map((i) => i.url),
          url: `${SITE_URL}/history/${chapter.handle}`,
          publisher: { "@type": "Organization", name: BRAND, logo: { "@type": "ImageObject", url: `${SITE_URL}/icon.png` } },
        })}
      />
    </>
  )
}

export default function ChapterPage(props: PageProps<"/history/[handle]">) {
  return (
    <Suspense fallback={<div className="h-svh" />}>
      <Chapter params={props.params} />
    </Suspense>
  )
}
