import { type NextRequest, NextResponse } from "next/server"

// Google sign-in from the Android app, step 1 (in the secure browser tab the app opened): note
// that this sign-in is for the app, then go on to Google. Google comes back to /account/google,
// which sends the result to the app (components/account/google-return.tsx).
export function GET(request: NextRequest) {
  const to = request.nextUrl.searchParams.get("to") ?? ""
  let ok = false
  try {
    const u = new URL(to)
    ok = u.protocol === "https:" && u.hostname === "accounts.google.com"
  } catch {}
  if (!ok) return NextResponse.redirect(new URL("/account", request.nextUrl.origin))
  const res = NextResponse.redirect(to)
  res.cookies.set("loom_google_app", "1", { path: "/account/google", maxAge: 600, sameSite: "lax", secure: request.nextUrl.protocol === "https:", httpOnly: false })
  return res
}
