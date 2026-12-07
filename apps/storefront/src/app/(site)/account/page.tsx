import type { Metadata } from "next"
import { Suspense } from "react"
import { AccountHome } from "@/components/account/account-home"
import { SignIn } from "@/components/account/sign-in"
import { PageFrame } from "@/components/loom/page-frame"
import { getCustomer, getMyInvite, getMyOrders } from "@/lib/auth"
import { getCheckoutConfig } from "@/lib/checkout"

export const metadata: Metadata = { title: "Account", robots: { index: false } }

async function Account({ searchParams }: PageProps<"/account">) {
  const sp = await searchParams
  const next = typeof sp.next === "string" ? sp.next : undefined
  const customer = await getCustomer()
  if (!customer) {
    const config = await getCheckoutConfig()
    return <SignIn google={config.google} next={next} />
  }
  const [orders, invite] = await Promise.all([getMyOrders(), getMyInvite()])
  return <AccountHome customer={customer} orders={orders} invite={invite} />
}

export default function AccountPage(props: PageProps<"/account">) {
  return (
    <PageFrame>
      <Suspense fallback={<p className="text-[15px] text-black/60">Loading…</p>}>
        <Account {...props} />
      </Suspense>
    </PageFrame>
  )
}
