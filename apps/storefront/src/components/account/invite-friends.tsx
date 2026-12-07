"use client"

import { useState } from "react"
import type { Invite } from "@/lib/auth"
import { formatPrice } from "@/lib/format"
import { WhatsappIcon } from "../loom/icons"

// "Invite friends" on the account page: a friend gets money off, you get a thank-you code.
export function InviteFriends({ invite }: { invite: Invite }) {
  const [copied, setCopied] = useState<string | null>(null)
  const copy = (what: string, text: string) =>
    navigator.clipboard?.writeText(text).then(
      () => setCopied(what),
      () => {}
    )
  const message = `I found my furniture at The Loom Project, woven by hand in India. Use my code ${invite.code} to get ${formatPrice(invite.give_amount)} off: ${invite.link}`
  return (
    <div className="max-w-[640px]">
      <p className="text-[14px]">
        Your friends get <strong>{formatPrice(invite.give_amount)} off</strong>
        {invite.min_order > 0 ? ` orders over ${formatPrice(invite.min_order)}` : ""}.
        {invite.get_amount > 0 && (
          <>
            {" "}
            When a friend places their first order, you get a <strong>{formatPrice(invite.get_amount)}</strong> code by email.
          </>
        )}
      </p>
      <div className="mt-5 flex flex-wrap items-center gap-3">
        <span className="border border-black px-4 py-2 text-[20px] font-bold tracking-[0.08em]">{invite.code}</span>
        <button type="button" onClick={() => copy("code", invite.code)} className="btn btn-outline h-10">
          {copied === "code" ? "Copied" : "Copy code"}
        </button>
        <button type="button" onClick={() => copy("link", invite.link)} className="btn btn-outline h-10">
          {copied === "link" ? "Copied" : "Copy link"}
        </button>
        <a
          href={`https://wa.me/?text=${encodeURIComponent(message)}`}
          target="_blank"
          rel="noopener noreferrer"
          className="btn btn-solid h-10"
        >
          <WhatsappIcon size={16} />
          Share on WhatsApp
        </a>
      </div>
      {(invite.uses > 0 || invite.rewards > 0) && (
        <p className="mt-4 text-[13px] text-black/70">
          {invite.uses} {invite.uses === 1 ? "friend has" : "friends have"} ordered with your code
          {invite.rewards > 0 ? ` · ${invite.rewards} thank-you ${invite.rewards === 1 ? "code" : "codes"} sent` : ""}.
        </p>
      )}
    </div>
  )
}
