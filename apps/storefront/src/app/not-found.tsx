import type { Metadata } from "next"
import { CursorLabel } from "@/components/loom/cursor"
import { NotFoundView } from "@/components/loom/not-found-view"
import { SiteShell } from "@/components/loom/site-shell"

// Search engines get a 404 status from the proxy; this is what the tab and the result say.
export const metadata: Metadata = { title: "Page not found", robots: { index: false } }

// An address that matches no page at all (outside the site's own pages, so with its own header).
export default function NotFound() {
  return (
    <>
      <SiteShell />
      <main id="main">
        <NotFoundView />
      </main>
      <CursorLabel />
    </>
  )
}
