"use client"

import type { HttpTypes } from "@medusajs/types"
import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { notifyCartChanged } from "@/lib/cart-events"
import { type Address, type CheckoutConfig, type PincodeInfo, checkPincode, placeOrder, prepareCheckout, saveAddress, startPayment } from "@/lib/checkout"
import { formatPrice } from "@/lib/format"
import { track } from "@/lib/tracking/engine"
import { cartItems } from "@/lib/tracking/items"
import { CouponBox } from "./coupon-box"
import { Field, PrimaryButton, STATES, SelectField, matchState } from "./fields"

type Cart = HttpTypes.StoreCart
type Customer = HttpTypes.StoreCustomer | null
export type Country = { code: string; name: string }
type Method = "online" | "payu" | "cod"

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => { open: () => void; on: (e: string, cb: (r: unknown) => void) => void }
  }
}

const loadRazorpay = () =>
  new Promise<boolean>((resolve) => {
    if (window.Razorpay) return resolve(true)
    const s = document.createElement("script")
    s.src = "https://checkout.razorpay.com/v1/checkout.js"
    s.onload = () => resolve(!!window.Razorpay)
    s.onerror = () => resolve(false)
    document.body.appendChild(s)
  })

const EMPTY: Address = {
  email: "",
  first_name: "",
  last_name: "",
  phone: "",
  address_1: "",
  address_2: "",
  landmark: "",
  city: "",
  state: "",
  pincode: "",
  country: "in",
  save: true,
}

const fromCustomer = (c: Customer, cart: Cart | null, abroad: boolean, countries: Country[]): Address => {
  const ship = cart?.shipping_address
  const saved = c?.addresses?.find((a) => a.is_default_shipping) ?? c?.addresses?.[0]
  // Only an address in the same part of the world as this order (India, or abroad).
  const fits = (code?: string | null) => (abroad ? countries.some((x) => x.code === code) : !code || code === "in")
  const a = ship?.address_1 && fits(ship.country_code) ? ship : saved && fits(saved.country_code) ? saved : null
  const phone = a?.phone || c?.phone || ""
  return {
    ...EMPTY,
    email: cart?.email || c?.email || "",
    first_name: a?.first_name || c?.first_name || "",
    last_name: a?.last_name || c?.last_name || "",
    phone: abroad ? phone : phone.replace(/\D/g, "").slice(-10),
    address_1: a?.address_1 || "",
    address_2: a?.address_2 || "",
    city: a?.city || "",
    state: abroad ? a?.province || "" : matchState(a?.province) || a?.province || "",
    pincode: a?.postal_code || "",
    country: abroad ? (a?.country_code ?? "") : "in",
  }
}

type Errors = Partial<Record<keyof Address, string>>

const validate = (a: Address, pin: PincodeInfo | null, abroad: boolean): Errors => {
  const e: Errors = {}
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(a.email.trim())) e.email = "Please enter a valid email."
  if (!a.first_name.trim()) e.first_name = "Please enter your first name."
  if (abroad) {
    if (!a.country) e.country = "Please choose your country."
    if (a.phone.replace(/\D/g, "").length < 7) e.phone = "Please enter your phone number with the country code."
    if (a.pincode.trim() && !/^[A-Za-z0-9][A-Za-z0-9 -]{1,11}$/.test(a.pincode.trim())) e.pincode = "Please check the postal code."
  } else {
    if (!/^[6-9]\d{9}$/.test(a.phone.replace(/\D/g, "").slice(-10))) e.phone = "Please enter a 10-digit mobile number."
    if (!/^[1-9]\d{5}$/.test(a.pincode.trim())) e.pincode = "Please enter a 6-digit pincode."
    else if (pin && pin.pincode === a.pincode.trim() && !pin.valid) e.pincode = "This pincode doesn't exist. Please check it."
    else if (pin && pin.pincode === a.pincode.trim() && !pin.deliverable) e.pincode = "Sorry, we don't deliver to this pincode yet."
    if (!a.state) e.state = "Please choose your state."
  }
  if (a.address_1.trim().length < 3) e.address_1 = abroad ? "Please enter your street and house number." : "Please enter your house number and building."
  if (!a.city.trim()) e.city = "Please enter your city."
  return e
}

function Steps({ current }: { current: 1 | 2 }) {
  const steps = ["Bag", "Address", "Payment"]
  return (
    <ol className="flex items-center gap-3" aria-label="Checkout steps">
      {steps.map((s, i) => (
        <li key={s} className={`caps flex items-center gap-3 ${i <= current ? "" : "text-black/35"}`} aria-current={i === current ? "step" : undefined}>
          {i > 0 && <span aria-hidden="true" className="h-px w-6 bg-current" />}
          {i === 0 ? (
            <Link href="/cart" className="underline underline-offset-4">
              {s}
            </Link>
          ) : (
            s
          )}
        </li>
      ))}
    </ol>
  )
}

function Summary({ cart, config, coupons, onCart }: { cart: Cart; config: CheckoutConfig; coupons: boolean; onCart: (c: Cart) => void }) {
  const items = [...(cart.items ?? [])]
  const currency = cart.currency_code ?? "inr"
  const india = currency === "inr"
  const count = items.reduce((n, i) => n + i.quantity, 0)
  const full = items.reduce((n, l) => n + (l.compare_at_unit_price ?? l.unit_price) * l.quantity, 0)
  const saving = Math.max(0, full - (cart.item_total ?? 0)) + (cart.discount_total ?? 0)
  const shipped = (cart.shipping_methods ?? []).length > 0
  return (
    <aside className="h-fit border border-line lg:sticky lg:top-[calc(var(--header-h)+var(--edge)*2)]" aria-labelledby="order-summary">
      <h2 id="order-summary" className="caps border-b border-line px-4 py-3">
        Your order · {count} {count === 1 ? "piece" : "pieces"}
      </h2>
      <ul>
        {items.map((l) => (
          <li key={l.id} className="flex items-center gap-3 border-b border-line px-4 py-3">
            <span className="relative h-16 w-16 shrink-0 border border-line bg-white">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              {l.thumbnail && <img src={l.thumbnail} alt="" className="absolute inset-[6%] h-[88%] w-[88%] object-contain" />}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate font-serif text-[17px] font-normal leading-tight">{l.product_title}</span>
              <span className="block text-[12px] text-black/60">
                {l.variant_title && l.variant_title !== "Default" ? `${l.variant_title} · ` : ""}× {l.quantity}
              </span>
            </span>
            <span className="text-[13px] font-semibold">{formatPrice(l.total ?? l.unit_price * l.quantity, currency)}</span>
          </li>
        ))}
      </ul>
      <dl className="space-y-2.5 px-4 py-4 text-[13px]">
        <div className="flex justify-between">
          <dt>Pieces</dt>
          <dd>{formatPrice(full, currency)}</dd>
        </div>
        {saving > 0 && (
          <div className="flex justify-between">
            <dt>You save</dt>
            <dd>− {formatPrice(saving, currency)}</dd>
          </div>
        )}
        {india ? (
          <div className="flex justify-between">
            <dt>GST (included)</dt>
            <dd>{formatPrice(cart.tax_total ?? 0, currency)}</dd>
          </div>
        ) : (
          (cart.tax_total ?? 0) > 0 && (
            <div className="flex justify-between">
              <dt>Tax</dt>
              <dd>{formatPrice(cart.tax_total ?? 0, currency)}</dd>
            </div>
          )
        )}
        <div className="flex justify-between">
          <dt>Delivery</dt>
          <dd>{cart.shipping_total ? formatPrice(cart.shipping_total, currency) : india ? "Free" : shipped ? "Free" : "After the address"}</dd>
        </div>
      </dl>
      {coupons && <CouponBox cart={cart} onCart={onCart} />}
      <div className="flex items-baseline justify-between border-t border-line px-4 py-4">
        <span className="caps">Total</span>
        <span className="text-[24px] font-bold tracking-[-0.02em]">{formatPrice(cart.total ?? 0, currency)}</span>
      </div>
      <p className="border-t border-line px-4 py-3 text-[12px] leading-snug text-black/60">
        {india
          ? config.delivery_text || "Made to order and delivered to your door."
          : "Shipped door to door with tracking. Import duties and taxes of your country are paid to the courier on delivery."}{" "}
        <Link href="/contact" className="underline underline-offset-2">
          Questions?
        </Link>
      </p>
    </aside>
  )
}

function PayOption({ checked, onSelect, title, text, disabled }: { checked: boolean; onSelect: () => void; title: string; text: string; disabled?: string | null }) {
  return (
    <label className={`-mt-px flex cursor-pointer items-start gap-4 border border-line p-4 ${checked ? "bg-black text-white" : "bg-white"} ${disabled ? "cursor-not-allowed opacity-45" : ""}`}>
      <input type="radio" name="payment" className="sr-only" checked={checked} disabled={!!disabled} onChange={onSelect} />
      <span className={`mt-[2px] flex h-[18px] w-[18px] shrink-0 items-center justify-center border ${checked ? "border-white" : "border-line"}`}>
        {checked && <span className="h-[10px] w-[10px] bg-white" />}
      </span>
      <span>
        <span className="block font-serif text-[19px] font-normal leading-tight">{title}</span>
        <span className={`mt-1 block text-[13px] ${checked ? "text-white/75" : "text-black/60"}`}>{disabled || text}</span>
      </span>
    </label>
  )
}

export function Checkout({ config, customer, coupons = true, countries }: { config: CheckoutConfig; customer: Customer; coupons?: boolean; countries: Country[] }) {
  const router = useRouter()
  const [phase, setPhase] = useState<"loading" | "empty" | "address" | "payment">("loading")
  const [cart, setCart] = useState<Cart | null>(null)
  const [form, setForm] = useState<Address>(EMPTY)
  const [errors, setErrors] = useState<Errors>({})
  const [pin, setPin] = useState<PincodeInfo | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [picked, setMethod] = useState<Method | null>(null)
  // Back from PayU without an order: say what happened.
  const back = useSearchParams().get("payment")
  const top = useRef<HTMLDivElement>(null)
  const currency = cart?.currency_code ?? "inr"
  const abroad = currency !== "inr"

  const lookUp = useCallback(async (pincode: string) => {
    const info = await checkPincode(pincode)
    if (!info) return
    setPin(info)
    if (info.valid) {
      setForm((f) => ({ ...f, city: f.city || info.city || "", state: f.state || matchState(info.state) || "" }))
      setErrors((e) => ({ ...e, pincode: undefined }))
    }
  }, [])

  useEffect(() => {
    prepareCheckout().then(({ cart, empty }) => {
      if (empty || !cart) {
        setPhase("empty")
        return
      }
      const away = (cart.currency_code ?? "inr") !== "inr"
      const start = fromCustomer(customer, cart, away, countries)
      setCart(cart)
      setForm(start)
      setPhase("address")
      track("InitiateCheckout", { value: cart.total ?? 0, currency: cart.currency_code, items: cartItems(cart), cart_id: cart.id })
      if (!away && /^[1-9]\d{5}$/.test(start.pincode)) lookUp(start.pincode)
    })
  }, [customer, countries, lookUp])

  const set = (key: keyof Address) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    const value = e.target.type === "checkbox" ? (e.target as HTMLInputElement).checked : e.target.value
    const digitsOnly = !abroad && (key === "pincode" || key === "phone")
    const clean = digitsOnly
      ? String(value)
          .replace(/\D/g, "")
          .slice(0, key === "pincode" ? 6 : 10)
      : key === "phone"
        ? String(value)
            .replace(/[^\d+ ()-]/g, "")
            .slice(0, 20)
        : value
    setForm((f) => ({ ...f, [key]: clean }))
    if (errors[key]) setErrors((x) => ({ ...x, [key]: undefined }))
    if (!abroad && key === "pincode" && /^[1-9]\d{5}$/.test(String(clean)) && pin?.pincode !== clean) lookUp(String(clean))
  }

  const total = cart?.total ?? 0
  const codBlocked = useMemo(() => {
    if (abroad) return "Only for orders delivered in India."
    if (!config.cod) return "Not available right now."
    if (config.cod_max && total > config.cod_max) return `Available for orders up to ${formatPrice(config.cod_max)}.`
    if (pin && pin.pincode === form.pincode && !pin.cod) return "Not available for this pincode."
    return null
  }, [abroad, config.cod, config.cod_max, total, pin, form.pincode])
  const onlineBlocked = config.online ? null : "Not available right now."
  // PayU charges in rupees only.
  const payuBlocked = !config.payu ? "Not available right now." : abroad ? "Only for payments in rupees." : null

  // Online payment is preselected when available; a blocked choice falls back to another.
  const allowed: Record<Method, boolean> = { online: !onlineBlocked, payu: !payuBlocked, cod: !codBlocked }
  const method: Method | null = picked && allowed[picked] ? picked : allowed.online ? "online" : allowed.payu ? "payu" : allowed.cod ? "cod" : null

  const scrollTop = () => top.current?.scrollIntoView({ behavior: "smooth", block: "start" })

  const continueToPayment = async (e: React.FormEvent) => {
    e.preventDefault()
    const found = validate(form, pin, abroad)
    setErrors(found)
    if (Object.keys(found).length) {
      document.querySelector<HTMLInputElement>("[aria-invalid=true]")?.focus()
      return
    }
    setBusy(true)
    setError(null)
    const res = await saveAddress({ ...form, country: abroad ? form.country : "in" })
    setBusy(false)
    if (!res.ok) {
      setError(res.error)
      return
    }
    setCart(res.cart)
    setPhase("payment")
    track("AddPaymentInfo", { value: res.cart.total ?? 0, currency: res.cart.currency_code, items: cartItems(res.cart), cart_id: res.cart.id })
    scrollTop()
  }

  const finish = async () => {
    const res = await placeOrder()
    if (!res.ok) {
      setBusy(false)
      setError(res.error)
      return
    }
    notifyCartChanged()
    router.push(`/order/${res.orderId}?new=1`)
  }

  const pay = async () => {
    if (!method) return
    setBusy(true)
    setError(null)
    const started = await startPayment(method)
    if (!started.ok) {
      setBusy(false)
      setError(started.error)
      return
    }
    if (started.method === "cod") {
      await finish()
      return
    }
    if (started.method === "payu") {
      // To PayU's secure page; it sends the shopper back to /checkout/payu/return.
      const f = document.createElement("form")
      f.method = "POST"
      f.action = started.action
      for (const [name, value] of Object.entries(started.form)) {
        const input = document.createElement("input")
        input.type = "hidden"
        input.name = name
        input.value = value
        f.appendChild(input)
      }
      document.body.appendChild(f)
      f.submit()
      return
    }
    if (!(await loadRazorpay()) || !window.Razorpay) {
      setBusy(false)
      setError("The payment window couldn't open. Please check your internet connection and try again.")
      return
    }
    const phone = abroad ? form.phone.replace(/[^\d+]/g, "") : `+91${form.phone}`
    const rzp = new window.Razorpay({
      key: started.key_id,
      order_id: started.razorpay_order_id,
      amount: started.amount,
      currency: started.currency,
      name: "The Loom Project",
      description: "Handwoven furniture",
      image: `${window.location.origin}/icon.png`,
      prefill: { name: `${form.first_name} ${form.last_name}`.trim(), email: form.email, contact: phone },
      notes: { postal_code: form.pincode, country: abroad ? (form.country ?? "") : "in" },
      theme: { color: "#000000" },
      handler: () => {
        finish()
      },
      modal: {
        ondismiss: () => {
          setBusy(false)
          setError(abroad ? "Payment was not completed. You can try again." : "Payment was not completed. You can try again, or choose Cash on Delivery.")
        },
      },
    })
    rzp.on("payment.failed", () => {
      setError("The payment didn't go through. No money was taken. Please try again or use another method.")
    })
    rzp.open()
  }

  if (phase === "loading") {
    return (
      <div ref={top}>
        <Steps current={1} />
        <p className="mt-10 text-[15px] text-black/60">Getting your order ready…</p>
      </div>
    )
  }

  if (phase === "empty" || !cart) {
    return (
      <div ref={top}>
        <Steps current={1} />
        <div className="mt-10 max-w-[560px]">
          <p className="font-serif text-[25px] font-normal leading-tight">Nothing to check out yet</p>
          <p className="mt-2 text-[15px]">Tick the pieces you want in your bag, then press Checkout.</p>
          <Link href="/cart" className="btn btn-solid mt-6">
            Go to your bag
          </Link>
        </div>
      </div>
    )
  }

  const a = cart.shipping_address
  const countryName = (code?: string | null) => (code === "in" ? "India" : (countries.find((c) => c.code === code)?.name ?? code?.toUpperCase() ?? ""))

  return (
    <div ref={top} className="scroll-mt-[calc(var(--header-h)+var(--edge)*2+16px)]">
      <Steps current={phase === "address" ? 1 : 2} />
      {back && (
        <p role="status" className={`mt-6 border px-4 py-3 text-[14px] ${back === "checking" ? "border-line" : "border-love text-love"}`}>
          {back === "checking"
            ? "PayU is still confirming your payment. If it went through, your order is placed automatically within a few minutes and you'll get an email. Please don't pay again."
            : "The payment wasn't completed, so no order was placed. If money was taken, PayU returns it automatically. You can try again below."}
        </p>
      )}
      <div className={`mt-8 lg:grid lg:grid-cols-[minmax(0,1fr)_400px] lg:gap-12 ${busy ? "opacity-80" : ""}`}>
        <div>
          {phase === "address" ? (
            <form onSubmit={continueToPayment} noValidate>
              <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-line pb-2">
                <h2 className="font-serif text-[25px] font-normal tracking-[-0.01em]">{abroad ? "Shipping address" : "Delivery address"}</h2>
                {!customer && (
                  <Link href="/account?next=/checkout" className="caps underline underline-offset-4">
                    Have an account? Sign in
                  </Link>
                )}
              </div>
              {abroad && (
                <p className="mt-4 text-[13px] text-black/65">
                  Shipping outside India. <span className="text-black">Delivering in India instead?</span> Switch to India in the menu (Ship to) for prices in rupees and Cash on Delivery.
                </p>
              )}
              <div className="mt-6 grid grid-cols-1 gap-x-4 gap-y-5 sm:grid-cols-2">
                <Field label="Email" type="email" autoComplete="email" value={form.email} onChange={set("email")} error={errors.email} hint="For your order confirmation." />
                {abroad ? (
                  <Field
                    label="Phone, with country code"
                    type="tel"
                    autoComplete="tel"
                    placeholder="+44 20 7946 0000"
                    value={form.phone}
                    onChange={set("phone")}
                    error={errors.phone}
                    hint="For the courier."
                  />
                ) : (
                  <Field
                    label="Mobile number"
                    type="tel"
                    inputMode="numeric"
                    autoComplete="tel-national"
                    placeholder="10 digits"
                    value={form.phone}
                    onChange={set("phone")}
                    error={errors.phone}
                    hint="For the delivery team."
                  />
                )}
                <Field label="First name" autoComplete="given-name" value={form.first_name} onChange={set("first_name")} error={errors.first_name} />
                <Field label="Last name" autoComplete="family-name" value={form.last_name} onChange={set("last_name")} error={errors.last_name} />
                {abroad ? (
                  <>
                    <SelectField
                      label="Country"
                      autoComplete="country"
                      className="sm:col-span-2"
                      options={countries.map((c) => ({ value: c.code, label: c.name }))}
                      value={form.country ?? ""}
                      onChange={set("country")}
                      error={errors.country}
                    />
                    <Field label="Street and house number" autoComplete="address-line1" className="sm:col-span-2" value={form.address_1} onChange={set("address_1")} error={errors.address_1} />
                    <Field label="Apartment, suite, floor (optional)" autoComplete="address-line2" className="sm:col-span-2" value={form.address_2} onChange={set("address_2")} />
                    <Field label="City" autoComplete="address-level2" value={form.city} onChange={set("city")} error={errors.city} />
                    <Field label="State, province or region" autoComplete="address-level1" value={form.state} onChange={set("state")} error={errors.state} />
                    <Field label="Postal code" autoComplete="postal-code" value={form.pincode} onChange={set("pincode")} error={errors.pincode} hint="If your address has one." />
                  </>
                ) : (
                  <>
                    <Field
                      label="Pincode"
                      inputMode="numeric"
                      autoComplete="postal-code"
                      placeholder="6 digits"
                      value={form.pincode}
                      onChange={set("pincode")}
                      error={errors.pincode}
                      hint={pin?.pincode === form.pincode && pin.valid && pin.deliverable ? `We deliver here${pin.city ? ` (${pin.city})` : ""}` : undefined}
                    />
                    <Field label="City" autoComplete="address-level2" value={form.city} onChange={set("city")} error={errors.city} />
                    <Field label="House no., building" autoComplete="address-line1" className="sm:col-span-2" value={form.address_1} onChange={set("address_1")} error={errors.address_1} />
                    <Field label="Area, street, locality" autoComplete="address-line2" className="sm:col-span-2" value={form.address_2} onChange={set("address_2")} />
                    <Field label="Landmark (optional)" placeholder="e.g. near City Mall" value={form.landmark} onChange={set("landmark")} />
                    <SelectField label="State" autoComplete="address-level1" options={STATES} value={form.state} onChange={set("state")} error={errors.state} />
                  </>
                )}
              </div>
              {customer && (
                <label className="mt-5 flex items-center gap-3 text-[13px]">
                  <input type="checkbox" checked={!!form.save} onChange={set("save")} className="h-4 w-4 accent-black" />
                  Save this address to my account
                </label>
              )}
              {(config.optins?.email || (config.optins?.whatsapp && !abroad)) && (
                <div className="mt-5 flex flex-col gap-3 text-[13px]">
                  {config.optins?.whatsapp && !abroad && (
                    <label className="flex items-start gap-3">
                      <input type="checkbox" checked={!!form.whatsapp_optin} onChange={set("whatsapp_optin")} className="mt-[2px] h-4 w-4 accent-black" />
                      <span>
                        Send me order updates on WhatsApp
                        <span className="block text-[12px] text-black/55">The order confirmation and delivery updates, and a reminder if I don&apos;t finish this order.</span>
                      </span>
                    </label>
                  )}
                  {config.optins?.email && (
                    <label className="flex items-start gap-3">
                      <input type="checkbox" checked={!!form.email_optin} onChange={set("email_optin")} className="mt-[2px] h-4 w-4 accent-black" />
                      <span>
                        Email me news from the workshop
                        <span className="block text-[12px] text-black/55">New pieces, exhibitions and the odd offer. Unsubscribe any time.</span>
                      </span>
                    </label>
                  )}
                </div>
              )}
              {error && (
                <p className="mt-5 text-[14px] font-medium text-love" role="alert">
                  {error}
                </p>
              )}
              <PrimaryButton type="submit" disabled={busy} className="mt-8 sm:max-w-[360px]">
                {busy ? "Saving…" : "Continue to payment"}
              </PrimaryButton>
            </form>
          ) : (
            <div>
              <h2 className="border-b border-line pb-2 font-serif text-[25px] font-normal tracking-[-0.01em]">Payment</h2>
              <div className="mt-5 flex items-start justify-between gap-4 border border-line p-4 text-[13px]">
                <div>
                  <p className="caps">
                    {abroad ? "Shipping" : "Delivering"} to {a?.first_name} {a?.last_name}
                  </p>
                  <p className="mt-1.5 text-black/70">{[a?.address_1, a?.address_2, a?.city, a?.province, a?.postal_code, abroad ? countryName(a?.country_code) : null].filter(Boolean).join(", ")}</p>
                  <p className="mt-1 text-black/70">
                    {a?.phone} · {cart.email}
                  </p>
                </div>
                <button type="button" onClick={() => setPhase("address")} className="caps shrink-0 underline underline-offset-4">
                  Change
                </button>
              </div>
              <fieldset className="mt-6 pt-px">
                <legend className="caps mb-3">How would you like to pay?</legend>
                {(config.online || !config.payu || abroad) && (
                  <PayOption
                    checked={method === "online"}
                    onSelect={() => setMethod("online")}
                    title={!abroad && config.payu ? "Pay with Razorpay" : "Pay online"}
                    text={abroad ? "International credit and debit cards, through Razorpay." : "UPI, cards, net banking and wallets, through Razorpay."}
                    disabled={onlineBlocked}
                  />
                )}
                {config.payu && !abroad && (
                  <PayOption
                    checked={method === "payu"}
                    onSelect={() => setMethod("payu")}
                    title={config.online ? "Pay with PayU" : "Pay online"}
                    text="UPI, cards, net banking and wallets, on PayU's secure page."
                    disabled={payuBlocked}
                  />
                )}
                {!abroad && (
                  <PayOption checked={method === "cod"} onSelect={() => setMethod("cod")} title="Cash on Delivery" text="Pay in cash or by UPI when your order arrives." disabled={codBlocked} />
                )}
              </fieldset>
              {error && (
                <p className="mt-5 text-[14px] font-medium text-love" role="alert">
                  {error}
                </p>
              )}
              <PrimaryButton type="button" disabled={busy || !method} onClick={pay} className="mt-8 sm:max-w-[360px]">
                {busy ? (method === "payu" ? "Opening PayU…" : "Placing your order…") : method === "online" || method === "payu" ? `Pay ${formatPrice(total, currency)}` : "Place order"}
              </PrimaryButton>
              <p className="mt-3 text-[12px] text-black/60">
                By placing the order you agree to our{" "}
                <Link href="/help/terms" className="underline">
                  Terms
                </Link>{" "}
                and{" "}
                <Link href="/help/returns-and-warranty" className="underline">
                  Returns policy
                </Link>
                .
              </p>
            </div>
          )}
        </div>
        <div className="mt-10 lg:mt-0">
          <Summary cart={cart} config={config} coupons={coupons} onCart={setCart} />
        </div>
      </div>
    </div>
  )
}
