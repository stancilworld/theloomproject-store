import type { MedusaNextFunction, MedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ipOf } from "./activity"
import { overLimit } from "./marketing/limit"

// Per-address limits for public forms and sign-in, so nobody can script thousands of fake
// sign-ups, stock alerts or counter hits, or try password after password.
const LOOPBACK = /^(127\.|::1$|::ffff:127\.)/

export const floodLimit = (name: string, max: number, windowMs: number) => (req: MedusaRequest, res: MedusaResponse, next: MedusaNextFunction) => {
  // The website's own server calling without a visitor's address (nginx always sets one for
  // visitors): don't count it, or every visitor would share one limit.
  const ip = ipOf(req)
  if (!req.headers["x-real-ip"] && !req.headers["x-forwarded-for"] && (!ip || LOOPBACK.test(ip))) return next()
  if (overLimit(`fl:${name}:${ip ?? "?"}`, max, windowMs)) {
    res.setHeader("Retry-After", String(Math.ceil(windowMs / 1000)))
    return res.status(429).json({ message: "Too many tries. Please wait a little and try again." })
  }
  next()
}

const MIN = 60_000
const HOUR = 60 * MIN

// [path, max, window]: generous for real people, tight for scripts.
export const FLOOD_LIMITS: [string, number, number][] = [
  // Sign-in and password reset (customers and staff).
  ["/auth/customer/emailpass", 20, 10 * MIN],
  ["/auth/user/emailpass", 20, 10 * MIN],
  ["/auth/customer/emailpass/reset-password", 5, HOUR],
  ["/auth/user/emailpass/reset-password", 5, HOUR],
  ["/auth/customer/emailpass/register", 10, HOUR],
  ["/store/account/register", 10, HOUR],
  ["/store/account/password", 10, HOUR],
  // Sign-ups that feed lists and email tools.
  ["/store/newsletter", 10, HOUR],
  ["/store/stock-alerts", 20, HOUR],
  ["/store/push/subscribe", 20, HOUR],
  ["/store/push/unsubscribe", 30, HOUR],
  ["/store/unsubscribe", 20, HOUR],
  // Counters and logs.
  ["/store/showcase/:id/count", 120, MIN],
  ["/store/showcase/:id/claim", 20, HOUR],
  ["/store/seo/not-found", 60, MIN],
  ["/store/seo/redirects", 120, MIN],
  ["/store/marketing/check", 60, MIN],
  // Signed-in forms (still worth a ceiling).
  ["/store/account/reviews", 20, HOUR],
  ["/store/account/reviews/photos", 40, HOUR],
  ["/store/account/referred-by", 10, HOUR],
  ["/store/account/link", 20, HOUR],
  ["/store/carts/:id/personalised-items", 60, MIN],
]
