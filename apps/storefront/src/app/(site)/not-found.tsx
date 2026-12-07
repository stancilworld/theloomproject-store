import type { Metadata } from "next"
import { NotFoundView } from "@/components/loom/not-found-view"

// Search engines get a 404 status from the proxy; this is what the tab and the result say.
export const metadata: Metadata = { title: "Page not found", robots: { index: false } }

// A missing product or article inside the site: the header box is already there.
export default function NotFound() {
  return <NotFoundView />
}
