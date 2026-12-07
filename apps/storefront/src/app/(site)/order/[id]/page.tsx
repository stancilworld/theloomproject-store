import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { Suspense } from "react"
import { PageFrame } from "@/components/loom/page-frame"
import { OrderDetails, orderDate } from "@/components/order-details"
import { TrackPurchase } from "@/components/track-purchase"
import { getCustomer, getOrderStatus } from "@/lib/auth"

export const metadata: Metadata = { title: "Your order", robots: { index: false } }

async function OrderPage({ params, searchParams }: PageProps<"/order/[id]">) {
  const [{ id }, sp] = await Promise.all([params, searchParams])
  const [order, customer] = await Promise.all([getOrderStatus(id), getCustomer()])
  if (!order) {
    notFound()
  }
  const fresh = sp.new === "1"
  return (
    <>
      {fresh && (
        <TrackPurchase
          id={order.id}
          total={order.total}
          currency={(order.currency_code ?? "inr").toUpperCase()}
          items={order.items}
          email={order.email}
          phone={order.shipping_address?.phone ?? null}
        />
      )}
      <div className="mb-8 border-b border-black pb-4">
        <p className="caps mb-2">
          Order #{order.display_id} · {orderDate(order.created_at)}
        </p>
        <h1 className="text-[34px] font-bold uppercase leading-[0.92] tracking-[-0.03em] lg:text-[54px]">{fresh ? "Thank you" : "Your order"}</h1>
        {fresh && (
          <p className="mt-3 max-w-[640px] text-[14px] text-black/70">
            We&apos;ve emailed the details to {order.email}. Your pieces are made by hand: we&apos;ll write again when they&apos;re on their way.
          </p>
        )}
        {fresh && !customer && (
          <p className="mt-2 text-[13px]">
            <Link href="/account" className="underline underline-offset-4">
              Sign in with {order.email}
            </Link>{" "}
            any time to see your orders.
          </p>
        )}
      </div>
      <OrderDetails order={order} />
      <Link href="/shop" className="btn btn-solid mt-10">
        Back to the collection
      </Link>
    </>
  )
}

export default function Page(props: PageProps<"/order/[id]">) {
  return (
    <PageFrame>
      <Suspense fallback={<p className="text-[15px] text-black/60">Loading your order…</p>}>
        <OrderPage {...props} />
      </Suspense>
    </PageFrame>
  )
}
