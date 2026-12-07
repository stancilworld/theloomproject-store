import type { Metadata } from "next"
import { PageFrame } from "@/components/loom/page-frame"
import { ListPageView } from "./list-page"

export const metadata: Metadata = { title: "Saved", robots: { index: false } }

// The pieces a visitor saved for later (kept in this browser).
export default function ListPage() {
  return (
    <PageFrame title="Saved">
      <ListPageView />
    </PageFrame>
  )
}
