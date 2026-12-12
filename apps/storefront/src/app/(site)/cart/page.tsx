import type { Metadata } from "next"
import { Suspense } from "react"
import { BagView } from "@/components/bag-view"
import { PageFrame } from "@/components/loom/page-frame"
import { getCart } from "@/lib/cart"

export const metadata: Metadata = { title: "Bag", robots: { index: false } }

async function BagLoader() {
  const cart = await getCart()
  return <BagView cart={cart} />
}

async function Restored({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const sp = await searchParams
  if (sp.restored !== "1") return null
  return (
    <p role="status" className="mb-6 border border-black px-4 py-3 text-[14px]">
      Welcome back. The pieces from your last visit are in your bag.
    </p>
  )
}

export default function BagPage(props: PageProps<"/cart">) {
  return (
    <PageFrame title="Bag">
      <Suspense fallback={null}>
        <Restored searchParams={props.searchParams} />
      </Suspense>
      <Suspense fallback={<div className="h-[400px]" />}>
        <BagLoader />
      </Suspense>
    </PageFrame>
  )
}
