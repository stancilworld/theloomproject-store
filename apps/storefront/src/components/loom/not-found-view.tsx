import Link from "next/link"
import { NotFoundReport } from "@/components/not-found-report"

// "Not found": a missing address, product or article.
export function NotFoundView() {
  return (
    <section className="flex min-h-svh flex-col justify-center px-[var(--edge)] pb-24 pt-[calc(var(--header-h)+var(--edge)*2+28px)]">
      <NotFoundReport />
      <p className="caps">Error 404</p>
      <h1 className="mt-3 max-w-[14ch] font-serif text-[51px] font-normal leading-[1] tracking-[-0.01em] lg:text-[106px]">This thread came loose</h1>
      <p className="mt-5 max-w-[44ch] text-[15px] leading-[1.45] text-black/70">The page may have moved, or the piece is no longer made. Everything we make is in the shop.</p>
      <div className="mt-8 flex flex-wrap">
        <Link href="/shop" className="btn btn-solid">
          Go to the shop
        </Link>
        <Link href="/" className="btn btn-outline -ml-px">
          Home
        </Link>
      </div>
    </section>
  )
}
