import type { Metadata } from "next"
import Link from "next/link"
import { NotFoundReport } from "@/components/not-found-report"
import { Footer } from "@/components/footer"
import { Header } from "@/components/header"

// Search engines get a 404 status from the proxy; this is what the tab and the result say.
export const metadata: Metadata = { title: "Page not found", robots: { index: false } }

export default function NotFound() {
  return (
    <>
      <Header />
      <main className="flex-1">
    <section className="mx-auto max-w-[1440px] px-6 py-[120px] text-center">
      <NotFoundReport />
      <h1 className="font-display h-page">We couldn&apos;t find that page</h1>
      <p className="mt-4 text-[16px] text-muted">It may have moved. The shop has everything we sell.</p>
      <Link href="/shop" className="mt-8 btn btn-solid">
        Go to the shop
      </Link>
    </section>
      </main>
      <Footer />
    </>
  )
}
