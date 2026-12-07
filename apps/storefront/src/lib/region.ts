import { cookies } from "next/headers"

// Where the shopper is buying for: India (rupees, GST included, Cash on Delivery) or abroad
// (US dollars, the International region). Chosen with "Ship to" in the menu and kept in a
// cookie, so prices, the bag and checkout all use the same region.
export type ShipTo = "in" | "intl"
export const SHIP_COOKIE = "loom_ship"

export const currencyOf = (s: ShipTo) => (s === "intl" ? "usd" : "inr")

export async function getShipTo(): Promise<ShipTo> {
  return (await cookies()).get(SHIP_COOKIE)?.value === "intl" ? "intl" : "in"
}
