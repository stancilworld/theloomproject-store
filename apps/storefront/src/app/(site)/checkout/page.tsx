import type { Metadata } from "next"
import { Suspense } from "react"
import { Checkout, type Country } from "@/components/checkout/checkout"
import { PageFrame } from "@/components/loom/page-frame"
import { getCustomer } from "@/lib/auth"
import { getCheckoutConfig } from "@/lib/checkout"
import { getRegion, getSiteFeatures } from "@/lib/data"

export const metadata: Metadata = { title: "Checkout", robots: { index: false } }

const names = new Intl.DisplayNames(["en"], { type: "region" })

async function CheckoutLoader() {
  const [config, customer, features, world] = await Promise.all([getCheckoutConfig(), getCustomer(), getSiteFeatures(), getRegion("usd")])
  // The countries we ship to abroad (the International region, set in the admin).
  const countries: Country[] = (world?.currency_code === "usd" ? (world.countries ?? []) : [])
    .map((c) => ({ code: (c.iso_2 ?? "").toLowerCase(), name: names.of((c.iso_2 ?? "").toUpperCase()) ?? c.display_name ?? c.iso_2 ?? "" }))
    .filter((c) => c.code && c.code !== "in")
    .sort((a, b) => a.name.localeCompare(b.name))
  return <Checkout config={config} customer={customer} coupons={features.coupon_box.enabled} countries={countries} />
}

// Bag → Address → Payment. Only the pieces ticked in the bag are bought.
export default function CheckoutPage() {
  return (
    <PageFrame title="Checkout">
      <Suspense fallback={<p className="text-[15px] text-black/60">Getting your order ready…</p>}>
        <CheckoutLoader />
      </Suspense>
    </PageFrame>
  )
}
