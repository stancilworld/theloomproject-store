"use client"

import Link from "next/link"
import { useRouter, useSearchParams } from "next/navigation"
import { useEffect, useRef, useState } from "react"
import { googleFinish } from "@/lib/auth"
import { notifyCartChanged } from "@/lib/cart-events"
import { APP_SCHEME, isNativeApp } from "@/lib/native-app"

export function GoogleReturn() {
  const params = useSearchParams()
  const router = useRouter()
  const [error, setError] = useState<string | null>(null)
  const [toApp, setToApp] = useState<string | null>(null)
  const ran = useRef(false)

  useEffect(() => {
    if (ran.current) return
    ran.current = true
    // Started in the Android app (account/google/app): this is the browser tab, so the sign-in
    // goes back to the app and finishes there, where it's needed.
    if (!isNativeApp() && document.cookie.includes("loom_google_app=1")) {
      document.cookie = "loom_google_app=; path=/account/google; max-age=0"
      const url = `${APP_SCHEME}://google-return?${params.toString()}`
      void Promise.resolve().then(() => setToApp(url))
      // The app's own address (in.theloomproject.app://), not a page of this site.
      // eslint-disable-next-line @next/next/no-location-assign-relative-destination
      location.assign(url)
      return
    }
    const query = Object.fromEntries(params.entries())
    googleFinish(query).then((res) => {
      if (!res.ok) {
        setError(res.error)
        return
      }
      let next = "/account"
      try {
        next = sessionStorage.getItem("loom_next") || "/account"
        sessionStorage.removeItem("loom_next")
      } catch {}
      notifyCartChanged()
      router.replace(next.startsWith("/") && !next.startsWith("//") ? next : "/account")
      router.refresh()
    })
  }, [params, router])

  if (toApp)
    return (
      <div>
        <p className="text-[18px] text-black/60">Going back to the app…</p>
        <a href={toApp} className="mt-6 btn btn-solid">
          Open The Loom Project
        </a>
      </div>
    )
  return error ? (
    <div>
      <p className="text-[18px] text-red-700">{error}</p>
      <Link href="/account" className="mt-6 btn btn-solid">
        Back to sign in
      </Link>
    </div>
  ) : (
    <p className="text-[18px] text-black/60">Signing you in…</p>
  )
}
