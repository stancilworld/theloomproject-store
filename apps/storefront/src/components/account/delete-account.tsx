"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useState, useTransition } from "react"
import { deleteAccount } from "@/lib/auth"
import { notifyCartChanged } from "@/lib/cart-events"

// Deleting your account, from the account page. Two steps: what goes and what's kept, then
// typing DELETE.
export function DeleteAccount() {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [text, setText] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [busy, start] = useTransition()
  const go = () =>
    start(async () => {
      setError(null)
      const r = await deleteAccount(text.trim().toUpperCase())
      if (!r.ok) return setError(r.error)
      notifyCartChanged()
      router.push("/account/deleted")
      router.refresh()
    })
  return (
    <div id="delete" className="scroll-mt-24 text-[15px] leading-relaxed">
      {!open ? (
        <>
          <p className="text-black/70">Delete your account and the data that goes with it. This can&apos;t be undone.</p>
          <button type="button" onClick={() => setOpen(true)} className="btn mt-4 h-10 border border-love text-love hover:bg-love hover:text-white">
            Delete my account
          </button>
        </>
      ) : (
        <div className="border border-love p-4">
          <p className="font-medium">This deletes for good:</p>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-black/80">
            <li>your sign-in, details and saved addresses</li>
            <li>your reviews, invite code, stock alerts and newsletter subscription</li>
          </ul>
          <p className="mt-3 text-black/70">
            Order records are kept for 8 years, as tax law requires, without an account. More on{" "}
            <Link href="/help/delete-account" className="underline underline-offset-2">
              deleting your account
            </Link>
            .
          </p>
          <label className="caps mt-4 block" htmlFor="delete-confirm">
            Type DELETE to confirm
          </label>
          <input
            id="delete-confirm"
            value={text}
            onChange={(e) => setText(e.target.value)}
            autoComplete="off"
            className="lp-input mt-2 max-w-[280px]"
          />
          {error && <p className="mt-2 text-[13px] font-medium text-love">{error}</p>}
          <div className="mt-4 flex flex-wrap gap-3">
            <button type="button" disabled={busy || text.trim().toUpperCase() !== "DELETE"} onClick={go} className="btn h-10 bg-love text-white disabled:opacity-40">
              {busy ? "Deleting…" : "Delete my account"}
            </button>
            <button type="button" onClick={() => (setOpen(false), setText(""))} className="btn btn-outline h-10">
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
