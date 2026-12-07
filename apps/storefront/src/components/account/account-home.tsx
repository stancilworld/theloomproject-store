"use client"

import { DeleteAccount } from "./delete-account"
import type { HttpTypes } from "@medusajs/types"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { useState, useTransition } from "react"
import { type AccountOrder, deleteAddress, type Invite, setPassword, signOut, updateDetails } from "@/lib/auth"
import { notifyCartChanged } from "@/lib/cart-events"
import { formatPrice } from "@/lib/format"
import { Field, PrimaryButton } from "../checkout/fields"
import { orderDate, stepLabel } from "../order-details"
import { InviteFriends } from "./invite-friends"

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="grid gap-x-10 gap-y-4 border-t border-black pt-4 lg:grid-cols-[260px_minmax(0,1fr)]">
      <h2 className="text-[20px] font-bold uppercase leading-none tracking-[-0.02em]">{title}</h2>
      <div>{children}</div>
    </section>
  )
}

function Details({ customer }: { customer: HttpTypes.StoreCustomer }) {
  const router = useRouter()
  const [first, setFirst] = useState(customer.first_name ?? "")
  const [last, setLast] = useState(customer.last_name ?? "")
  const [phone, setPhone] = useState(customer.phone ?? "")
  const [msg, setMsg] = useState<string | null>(null)
  const [pending, start] = useTransition()
  return (
    <form
      className="grid max-w-[640px] grid-cols-1 gap-5 sm:grid-cols-2"
      onSubmit={(e) => {
        e.preventDefault()
        start(async () => {
          const res = await updateDetails({ first_name: first, last_name: last, phone })
          setMsg(res.ok ? "Saved." : res.error)
          router.refresh()
        })
      }}
    >
      <Field label="First name" value={first} onChange={(e) => setFirst(e.target.value)} />
      <Field label="Last name" value={last} onChange={(e) => setLast(e.target.value)} />
      <Field label="Phone" type="tel" value={phone} onChange={(e) => setPhone(e.target.value.replace(/[^\d+ ]/g, "").slice(0, 20))} hint="Indian mobile (10 digits) or with your country code." />
      <Field label="Email" value={customer.email} disabled hint="Your sign-in email." />
      <div className="flex items-center gap-4 sm:col-span-2">
        <PrimaryButton type="submit" disabled={pending} className="max-w-[220px]">
          {pending ? "Saving…" : "Save"}
        </PrimaryButton>
        {msg && <span className="text-[13px]">{msg}</span>}
      </div>
    </form>
  )
}

function Password() {
  const [value, setValue] = useState("")
  const [msg, setMsg] = useState<string | null>(null)
  const [pending, start] = useTransition()
  return (
    <form
      className="flex max-w-[640px] flex-col gap-4 sm:flex-row sm:items-start"
      onSubmit={(e) => {
        e.preventDefault()
        start(async () => {
          const res = await setPassword(value)
          setMsg(res.ok ? "Password saved. You can now sign in with it." : res.error)
          if (res.ok) setValue("")
        })
      }}
    >
      <Field
        className="flex-1"
        label="New password"
        type="password"
        autoComplete="new-password"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        hint={msg ?? "At least 8 characters. You can always sign in with an email code too."}
      />
      <PrimaryButton type="submit" disabled={pending || value.length < 8} className="sm:mt-[26px] sm:max-w-[220px]">
        {pending ? "Saving…" : "Set password"}
      </PrimaryButton>
    </form>
  )
}

export function AccountHome({ customer, orders, invite = null }: { customer: HttpTypes.StoreCustomer; orders: AccountOrder[]; invite?: Invite | null }) {
  const router = useRouter()
  const [pending, start] = useTransition()
  const addresses = customer.addresses ?? []
  return (
    <div className={`space-y-10 ${pending ? "opacity-60" : ""}`}>
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-black pb-4">
        <div>
          <p className="caps mb-2">{customer.email}</p>
          <h1 className="text-[34px] font-bold uppercase leading-[0.92] tracking-[-0.03em] lg:text-[54px]">Hello{customer.first_name ? `, ${customer.first_name}` : ""}</h1>
        </div>
        <button
          type="button"
          onClick={() =>
            start(async () => {
              await signOut()
              notifyCartChanged()
              router.push("/")
              router.refresh()
            })
          }
          className="btn btn-outline h-10"
        >
          Sign out
        </button>
      </div>

      <Section title="Your orders">
        {orders.length ? (
          <ul className="border-t border-black">
            {orders.map((o) => (
              <li key={o.id}>
                <Link href={`/account/orders/${o.id}`} className="flex flex-wrap items-center gap-4 border-b border-black py-3 hover:bg-chalk">
                  <span className="flex">
                    {o.items.slice(0, 3).map((i) => (
                      <span key={i.id} className="relative -ml-px h-14 w-14 border border-black bg-white first:ml-0">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        {i.thumbnail && <img src={i.thumbnail} alt="" className="absolute inset-[6%] h-[88%] w-[88%] object-contain" />}
                      </span>
                    ))}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block text-[16px] font-bold uppercase leading-tight">Order #{o.display_id}</span>
                    <span className="block text-[12px] text-black/60">
                      {orderDate(o.created_at)} · {o.items.reduce((n, i) => n + i.quantity, 0)} {o.items.reduce((n, i) => n + i.quantity, 0) === 1 ? "piece" : "pieces"}
                    </span>
                  </span>
                  <span className="text-right">
                    <span className="block text-[14px] font-bold">{formatPrice(o.total, o.currency_code)}</span>
                    <span className={`caps block ${o.step === "canceled" ? "text-love" : "text-black/60"}`}>{stepLabel(o.step)}</span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <div>
            <p className="text-[15px]">No orders yet.</p>
            <Link href="/shop" className="btn btn-solid mt-4">
              See the collection
            </Link>
          </div>
        )}
      </Section>

      {invite && (
        <Section title="Invite friends">
          <InviteFriends invite={invite} />
        </Section>
      )}

      <Section title="Your details">
        <Details customer={customer} />
      </Section>

      <Section title="Saved addresses">
        {addresses.length ? (
          <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {addresses.map((a) => (
              <li key={a.id} className="border border-black p-4 text-[13px] leading-[1.5]">
                <p className="caps">{[a.first_name, a.last_name].filter(Boolean).join(" ")}</p>
                <p>{[a.address_1, a.address_2].filter(Boolean).join(", ")}</p>
                <p>{[a.city, a.province, a.postal_code, a.country_code && a.country_code !== "in" ? a.country_code.toUpperCase() : null].filter(Boolean).join(", ")}</p>
                {a.phone && <p>{a.phone}</p>}
                <button
                  type="button"
                  className="caps mt-2 underline underline-offset-4"
                  onClick={() =>
                    start(async () => {
                      await deleteAddress(a.id)
                      router.refresh()
                    })
                  }
                >
                  Remove
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="text-[14px] text-black/70">Addresses you use at checkout are saved here.</p>
        )}
      </Section>

      <Section title="Password">
        <Password />
      </Section>

      <Section title="Delete account">
        <DeleteAccount />
      </Section>
    </div>
  )
}
