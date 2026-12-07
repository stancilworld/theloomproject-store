import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { Suspense } from "react"
import { ArticleBody } from "@/components/article-body"
import { BackButton } from "@/components/loom/back-button"
import { ArrowUpRight } from "@/components/loom/icons"
import { ShareButtons } from "@/components/share-buttons"
import { getNews, getNewsArticle, getSiteFeatures } from "@/lib/data"
import { newsDate } from "@/lib/format"
import { excerpt } from "@/lib/page-body"
import { currencyOf, getShipTo } from "@/lib/region"
import { jsonLd, seoMetadata } from "@/lib/seo"
import { BRAND, SITE_URL } from "@/lib/site"

export async function generateMetadata({ params }: PageProps<"/news/[handle]">): Promise<Metadata> {
  const { handle } = await params
  const a = await getNewsArticle(handle)
  if (!a) return { title: "Not found", robots: { index: false } }
  return seoMetadata({
    path: `/news/${a.handle}`,
    title: a.title,
    description: a.excerpt || excerpt(a.body_html, 160),
    image: a.cover_url,
    type: "article",
    publishedAt: a.published_at,
  })
}

async function Article({ params }: { params: Promise<{ handle: string }> }) {
  const { handle } = await params
  const a = await getNewsArticle(handle)
  if (!a) notFound()
  const [features, latest, shipTo] = await Promise.all([getSiteFeatures(), getNews(4), getShipTo()])
  const more = latest.articles.filter((x) => x.handle !== a.handle).slice(0, 3)
  return (
    <div className="lp-split">
      <section className="lp-split-media overflow-hidden bg-chalk" aria-label="Picture">
        <BackButton fallback="/news" />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        {a.cover_url && <img src={a.cover_url} alt="" fetchPriority="high" className="absolute inset-0 h-full w-full object-cover" />}
      </section>
      <article className="lp-split-side">
        <p className="caps">
          <time dateTime={a.published_at ?? undefined}>{newsDate(a.published_at)}</time>
          {a.topic && (
            <>
              {" · "}
              <Link href={`/news?topic=${encodeURIComponent(a.topic)}`} className="hover:underline">
                {a.topic}
              </Link>
            </>
          )}
        </p>
        <h1 className="mt-2 text-[36px] font-bold uppercase leading-[0.92] tracking-[-0.03em] lg:text-[46px]">{a.title}</h1>
        {a.excerpt && <p className="mt-4 text-[17px] font-medium leading-[1.35]">{a.excerpt}</p>}
        <div className="mt-6 border-t border-black pt-6">
          <ArticleBody html={a.body_html} className="news-body text-[15px]" currency={currencyOf(shipTo)} />
        </div>
        {features.share_buttons.enabled && <ShareButtons path={`/news/${a.handle}`} title={a.title} className="mt-8" />}
        {more.length > 0 && (
          <div className="mt-12">
            <p className="caps mb-2">More news</p>
            <div>
              {more.map((m) => (
                <Link key={m.handle} href={`/news/${m.handle}`} className="lp-row">
                  <span className="min-w-0">
                    <span className="block truncate">{m.title}</span>
                    <span className="block font-semibold normal-case tracking-normal text-black/50">{newsDate(m.published_at)}</span>
                  </span>
                  <ArrowUpRight />
                </Link>
              ))}
            </div>
          </div>
        )}
      </article>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={jsonLd({
          "@context": "https://schema.org",
          "@type": "NewsArticle",
          headline: a.title,
          ...(a.cover_url ? { image: [a.cover_url] } : {}),
          ...(a.published_at ? { datePublished: a.published_at } : {}),
          author: {
            "@type": a.author ? "Person" : "Organization",
            name: a.author || BRAND,
          },
          publisher: {
            "@type": "Organization",
            name: BRAND,
            logo: { "@type": "ImageObject", url: `${SITE_URL}/icon.png` },
          },
          mainEntityOfPage: `${SITE_URL}/news/${a.handle}`,
          description: a.excerpt || excerpt(a.body_html, 200),
        })}
      />
    </div>
  )
}

export default function NewsArticlePage(props: PageProps<"/news/[handle]">) {
  return (
    <Suspense fallback={<div className="h-svh" />}>
      <Article params={props.params} />
    </Suspense>
  )
}
