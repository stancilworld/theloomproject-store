import Link from "next/link"
import type { AccountOrder } from "@/lib/auth"
import { formatPrice } from "@/lib/format"

const STEPS = [
  { key: "placed", label: "Order placed" },
  { key: "packed", label: "Made and packed" },
  { key: "shipped", label: "Shipped" },
  { key: "delivered", label: "Delivered" },
] as const

export const orderDate = (iso: string) =>
  new Date(iso).toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Kolkata" })

export const stepLabel = (step: AccountOrder["step"]) => (step === "canceled" ? "Cancelled" : STEPS.find((s) => s.key === step)?.label ?? "Order placed")

const countryNames = new Intl.DisplayNames(["en"], { type: "region" })

// Order number, progress, pieces, address and totals (order page and account pages).
export function OrderDetails({ order }: { order: AccountOrder }) {
  const at = STEPS.findIndex((s) => s.key === order.step)
  const a = order.shipping_address
  const currency = order.currency_code ?? "inr"
  const india = currency === "inr"
  const abroad = a?.country_code && a.country_code !== "in" ? countryNames.of(a.country_code.toUpperCase()) : null
  return (
    <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_380px] lg:gap-12">
      <div>
        {order.step === "canceled" ? (
          <p className="border border-black p-4 text-[14px]">This order was cancelled.</p>
        ) : (
          <ol className="grid grid-cols-4 border border-black" aria-label="Order progress">
            {STEPS.map((s, i) => (
              <li
                key={s.key}
                aria-current={i === at ? "step" : undefined}
                className={`caps flex min-h-[54px] items-center justify-center px-2 text-center leading-tight ${i > 0 ? "border-l border-black" : ""} ${i <= at ? "bg-black text-white" : "text-black/45"}`}
              >
                {s.label}
              </li>
            ))}
          </ol>
        )}
        {order.tracking.length > 0 && (
          <div className="mt-4 text-[13px]">
            {order.tracking.map((t, i) => (
              <p key={i}>
                Tracking: <strong>{t.number}</strong>{" "}
                {t.url && (
                  <a href={t.url} target="_blank" rel="noreferrer" className="underline underline-offset-4">
                    Track the parcel
                  </a>
                )}
              </p>
            ))}
          </div>
        )}
        <ul className="mt-8 border-t border-black">
          {order.items.map((i) => (
            <li key={i.id} className="flex gap-4 border-b border-black py-4">
              <span className="relative h-[92px] w-[92px] shrink-0 border border-black bg-white">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                {i.thumbnail && <img src={i.thumbnail} alt="" className="absolute inset-[6%] h-[88%] w-[88%] object-contain" />}
              </span>
              <div className="min-w-0 flex-1">
                {i.handle ? (
                  <Link href={`/products/${i.handle}`} className="text-[20px] font-bold uppercase leading-[0.95] tracking-[-0.02em]">
                    {i.title}
                  </Link>
                ) : (
                  <p className="text-[20px] font-bold uppercase leading-[0.95] tracking-[-0.02em]">{i.title}</p>
                )}
                {i.variant_title && i.variant_title !== "Default" && <p className="caps mt-1.5 text-black/60">{i.variant_title}</p>}
                <p className="mt-1 text-[12px] text-black/60">× {i.quantity}</p>
              </div>
              <p className="text-[14px] font-bold">{formatPrice(i.total, currency)}</p>
            </li>
          ))}
        </ul>
      </div>
      <aside className="mt-10 h-fit border border-black lg:mt-0">
        <div className="border-b border-black p-4">
          <h2 className="caps">{abroad ? "Shipping to" : "Delivering to"}</h2>
          <p className="mt-2 text-[13px] leading-[1.5]">
            {[a?.first_name, a?.last_name].filter(Boolean).join(" ")}
            <br />
            {[a?.address_1, a?.address_2].filter(Boolean).join(", ")}
            <br />
            {[a?.city, a?.province, a?.postal_code, abroad].filter(Boolean).join(", ")}
            {a?.phone && (
              <>
                <br />
                {a.phone}
              </>
            )}
          </p>
        </div>
        <div className="p-4">
          <h2 className="caps">Payment</h2>
          <p className="mt-2 text-[13px]">
            {order.payment_method === "Cash on Delivery"
              ? order.paid
                ? "Cash on Delivery (paid)"
                : `Cash on Delivery: please keep ${formatPrice(order.total, currency)} ready`
              : "Paid online"}
          </p>
          <dl className="mt-4 space-y-2.5 text-[13px]">
            <div className="flex justify-between">
              <dt>Pieces</dt>
              <dd>{formatPrice(order.item_total, currency)}</dd>
            </div>
            {order.discount_total > 0 && (
              <div className="flex justify-between">
                <dt>Discount</dt>
                <dd>− {formatPrice(order.discount_total, currency)}</dd>
              </div>
            )}
            {(india || order.tax_total > 0) && (
              <div className="flex justify-between">
                <dt>{india ? "GST (included)" : "Tax"}</dt>
                <dd>{formatPrice(order.tax_total, currency)}</dd>
              </div>
            )}
            <div className="flex justify-between">
              <dt>Delivery</dt>
              <dd>{order.shipping_total ? formatPrice(order.shipping_total, currency) : "Free"}</dd>
            </div>
          </dl>
        </div>
        <div className="flex items-baseline justify-between border-t border-black p-4">
          <span className="caps">Total</span>
          <span className="text-[22px] font-bold">{formatPrice(order.total, currency)}</span>
        </div>
        {order.invoice_url && (
          <a href={order.invoice_url} target="_blank" rel="noreferrer" className="btn btn-outline -mt-px w-full border-x-0 border-b-0">
            Download {india ? "GST invoice" : "invoice"}
          </a>
        )}
        <p className="border-t border-black p-4 text-[12px]">
          <Link href="/contact" className="underline underline-offset-4">
            Need help with this order? Write to us
          </Link>
        </p>
      </aside>
    </div>
  )
}
