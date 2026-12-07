import type { Metadata } from "next"
import Link from "next/link"
import { Suspense } from "react"
import { Footer } from "@/components/loom/footer"
import { getNews, getSiteNavigation } from "@/lib/data"
import { newsDate } from "@/lib/format"
import { seoMetadata } from "@/lib/seo"

export const generateMetadata = (): Promise<Metadata> =>
  seoMetadata({ path: "/news", title: "News", description: "New pieces, exhibitions, and stories from the weavers and workshops of The Loom Project." })

const PAGE = 12

async function News({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams
  const topic = typeof sp.topic === "string" ? sp.topic : null
  const shown = Math.min(240, Math.max(PAGE, Number(sp.n) || PAGE))
  const [{ articles, topics, count }, nav] = await Promise.all([getNews(shown, topic), getSiteNavigation()])
  const link = (t: string | null, n?: number) => {
    const q = new URLSearchParams()
    if (t) q.set("topic", t)
    if (n) q.set("n", String(n))
    const s = q.toString()
    return s ? `/news?${s}` : "/news"
  }
  return (
    <>
      <div className="px-[var(--edge)] pb-5 pt-[calc(var(--header-h)+var(--edge)*2+20px)] lg:pt-[calc(var(--header-h)+var(--edge)*2+36px)]">
        <h1 className="text-[44px] font-bold uppercase leading-[0.9] tracking-[-0.035em] lg:text-[72px]">{topic ?? "News"}</h1>
      </div>
      {topics.length > 1 && (
        <nav aria-label="Topics" className="flex overflow-x-auto border-t border-black [scrollbar-width:none]">
          <Link href={link(null)} aria-current={!topic ? "page" : undefined} className={`caps flex h-11 shrink-0 items-center border-r border-black px-4 ${!topic ? "bg-black text-white" : "hover:bg-chalk"}`}>
            All
          </Link>
          {topics.map((t) => (
            <Link
              key={t.name}
              href={link(t.name)}
              aria-current={topic === t.name ? "page" : undefined}
              className={`caps flex h-11 shrink-0 items-center gap-1.5 border-r border-black px-4 ${topic === t.name ? "bg-black text-white" : "hover:bg-chalk"}`}
            >
              {t.name} <sup className="text-[9px]">{t.count}</sup>
            </Link>
          ))}
        </nav>
      )}
      {articles.length ? (
        <ul className="grid grid-cols-1 border-t border-black sm:grid-cols-2 lg:grid-cols-3">
          {articles.map((a, i) => (
            <li key={a.handle} className="border-b border-black sm:border-r">
              <Link href={`/news/${a.handle}`} className="group block" data-cursor-title="Read" data-cursor-sub={a.topic || undefined}>
                <span className="relative block aspect-[4/3] overflow-hidden border-b border-black bg-chalk">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  {a.cover_url && <img src={a.cover_url} alt="" loading={i < 3 ? "eager" : "lazy"} className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.03]" />}
                </span>
                <span className="block p-[var(--edge)] pb-6">
                  <span className="caps block text-black/55">
                    <time dateTime={a.published_at ?? undefined}>{newsDate(a.published_at)}</time>
                    {a.topic ? ` · ${a.topic}` : ""}
                  </span>
                  <span className="mt-2 block text-[24px] font-bold uppercase leading-[0.95] tracking-[-0.02em] group-hover:underline group-hover:decoration-2 group-hover:underline-offset-4">{a.title}</span>
                  {a.excerpt && <span className="mt-2 block text-[13px] leading-snug text-black/70">{a.excerpt}</span>}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="border-t border-black px-[var(--edge)] py-12 text-[15px]">No news yet. Articles appear here once they are published in the admin, under Website → News.</p>
      )}
      {count > articles.length && (
        <div className="border-b border-black px-[var(--edge)] py-6">
          <Link href={link(topic, shown + PAGE)} scroll={false} className="btn btn-outline">
            More news
          </Link>
        </div>
      )}
      <Footer nav={nav} />
    </>
  )
}

export default function NewsPage(props: PageProps<"/news">) {
  return (
    <Suspense fallback={<div className="h-svh" />}>
      <News searchParams={props.searchParams} />
    </Suspense>
  )
}
