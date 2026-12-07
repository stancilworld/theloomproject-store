"use server"

import { cookies } from "next/headers"
import { getRegion } from "./data"
import { sdk } from "./medusa"
import { SHIP_COOKIE, type ShipTo, currencyOf } from "./region"

// "Ship to" in the menu: remembers the choice and moves the bag (and a checkout in progress)
// to that region, so its prices change to the region's currency.
export async function setShipTo(to: ShipTo) {
  const jar = await cookies()
  jar.set(SHIP_COOKIE, to, { sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 60 * 60 * 24 * 365 })
  const region = await getRegion(currencyOf(to))
  if (!region) return { ok: false }
  for (const name of ["loom_cart", "loom_checkout"]) {
    const id = jar.get(name)?.value
    if (!id) continue
    try {
      await sdk.store.cart.update(id, { region_id: region.id })
    } catch {
      // A cart that can't move (e.g. already ordered) is simply left; a new one is made later.
      jar.delete(name)
    }
  }
  return { ok: true }
}
