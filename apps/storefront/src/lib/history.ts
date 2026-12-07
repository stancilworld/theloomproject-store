import type { HistoryChapter } from "@/components/loom/history-view"
import { getChapters, getContent } from "./data"
import { excerpt } from "./page-body"

const INTRO = "Furniture made the way cloth is made: a frame that holds and a cord that travels across it. Where the pieces come from, who makes them, and how they last."

// The History page's chapters (admin → Studio → History) and its opening line (a content
// block "intro" on the page "history", if one is set).
export async function getHistory(): Promise<{ chapters: HistoryChapter[]; intro: string }> {
  const [chapters, blocks] = await Promise.all([getChapters(), getContent("history").catch(() => [])])
  const intro = blocks.find((b) => b.section === "intro")?.body?.trim() || INTRO
  return {
    intro,
    chapters: chapters.map((c) => ({
      handle: c.handle,
      title: c.title,
      eyebrow: c.eyebrow,
      body: c.body,
      images: c.images ?? [],
      summary: excerpt(c.body, 120),
    })),
  }
}
