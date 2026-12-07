import type { Metadata } from "next"
import { HistoryView } from "@/components/loom/history-view"
import { getHistory } from "@/lib/history"
import { seoMetadata } from "@/lib/seo"

export async function generateMetadata(): Promise<Metadata> {
  const { intro, chapters } = await getHistory()
  return seoMetadata({ path: "/history", title: "History", description: intro, image: chapters[0]?.images[0]?.url ?? "/samples/history-family.webp" })
}

export default async function HistoryPage() {
  const { chapters, intro } = await getHistory()
  return <HistoryView chapters={chapters} intro={intro} />
}
