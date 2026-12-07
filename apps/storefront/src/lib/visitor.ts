import { headers } from "next/headers"

// The visitor's address (X-Real-IP, set by nginx), passed on when this website's server calls
// the store for them, so the store's per-address limits count each visitor separately rather
// than everyone as this server. Only for per-request code (actions, route handlers).
export const visitorHeaders = async (): Promise<Record<string, string>> => {
  try {
    const h = await headers()
    const ip = h.get("x-real-ip") || h.get("x-forwarded-for")?.split(",")[0]?.trim()
    return ip ? { "x-real-ip": ip } : {}
  } catch {
    return {}
  }
}
