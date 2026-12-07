import type { Metadata } from "next"
import Link from "next/link"
import { notFound, redirect } from "next/navigation"
import { Suspense } from "react"
import { PageFrame } from "@/components/loom/page-frame"
import { OrderDetails, orderDate } from "@/components/order-details"
import { getCustomer, getMyOrder } from "@/lib/auth"

export const metadata: Metadata = { title: "Order", robots: { index: false } }

async function AccountOrder({ params }: PageProps<"/account/orders/[id]">) {
  const { id } = await params
  if (!(await getCustomer())) {
    redirect(`/account?next=/account/orders/${id}`)
  }
  const order = await getMyOrder(id)
  if (!order) {
    notFound()
  }
  return (
    <>
      <div className="mb-8 border-b border-black pb-4">
        <Link href="/account" className="caps mb-2 inline-block underline underline-offset-4">
          ← Your account
        </Link>
        <h1 className="text-[34px] font-bold uppercase leading-[0.92] tracking-[-0.03em] lg:text-[54px]">Order #{order.display_id}</h1>
        <p className="caps mt-2 text-black/60">Placed on {orderDate(order.created_at)}</p>
      </div>
      <OrderDetails order={order} />
    </>
  )
}

export default function Page(props: PageProps<"/account/orders/[id]">) {
  return (
    <PageFrame>
      <Suspense fallback={<p className="text-[15px] text-black/60">Loading…</p>}>
        <AccountOrder {...props} />
      </Suspense>
    </PageFrame>
  )
}
