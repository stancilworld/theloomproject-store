"use client"

import Link from "next/link"
import { useRouter } from "next/navigation"
import { useState, useTransition } from "react"
import { deleteAccount } from "@/lib/auth"
import { notifyCartChanged } from "@/lib/cart-events"

// Deleting your account, from the account page (and the app's Edit profile). Two steps: what
// goes and what's kept, then typing DELETE.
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
          <button type="button" onClick={() => setOpen(true)} className="mt-4 h-[40px] rounded-md border border-red-700 px-6 text-[15px] text-red-700 hover:bg-red-50">
            Delete my account
          </button>
        </>
      ) : (
        <div className="rounded-md border border-red-700/40 p-5">
          <p className="font-medium">This deletes for good:</p>
          <ul className="mt-2 list-disc space-y-1 pl-5 text-black/80">
            <li>your sign-in, details and saved addresses</li>
            <li>your player profile, photo, ratings, puzzles, friends, clubs and messages</li>
            <li>your reviews, Tournament Passes and newsletter subscription</li>
          </ul>
          <p className="mt-3 text-black/70">
            Past games and tournament results stay, showing &quot;Deleted player&quot;, because other players&apos; results depend on them. Order records are kept for 8 years, as tax law requires, without an account. More on{" "}
            <Link href="/help/delete-account" className="underline underline-offset-2">
              deleting your account
            </Link>
            .
          </p>
          <label className="mt-4 block font-medium" htmlFor="delete-confirm">
            Type DELETE to confirm
          </label>
          <input
            id="delete-confirm"
            value={text}
            onChange={(e) => setText(e.target.value)}
            autoComplete="off"
            className="mt-2 h-[44px] w-full max-w-[280px] rounded-md border border-black/30 bg-white px-3 outline-none focus:border-black"
          />
          {error && <p className="mt-2 text-[14px] text-red-700">{error}</p>}
          <div className="mt-4 flex flex-wrap gap-3">
            <button type="button" disabled={busy || text.trim().toUpperCase() !== "DELETE"} onClick={go} className="h-[40px] rounded-md bg-red-700 px-6 text-[15px] font-medium text-white disabled:opacity-40">
              {busy ? "Deleting…" : "Delete my account"}
            </button>
            <button type="button" onClick={() => (setOpen(false), setText(""))} className="h-[40px] rounded-md border border-black/30 px-6 text-[15px]">
              Cancel
            </button>
          </div>
        </div>
      )}
    </div>
  )
}
