import type { Metadata } from "next"
import Link from "next/link"
import { Suspense } from "react"
import { HelpShell } from "@/components/help/help-shell"
import { helpGroups } from "@/components/help/help-topics"
import { getHelpPages } from "@/lib/data"
import { seoMetadata } from "@/lib/seo"

// How to delete an account and what happens to the data: the page app stores link to
// ("Delete account URL" in Google Play). The deletion itself: components/account/delete-account.tsx.
export const generateMetadata = (): Promise<Metadata> =>
  seoMetadata({
  path: "/help/delete-account",
  title: "Delete your account",
  description: "How to delete your The Loom Project account, on the website or in the Android app, and what happens to your data.",
})

const CONTENTS = [
  { id: "on-the-website", title: "On the website", html: "" },
  { id: "in-the-android-app", title: "In the Android app", html: "" },
  { id: "what-is-deleted", title: "What is deleted", html: "" },
  { id: "what-is-kept-and-why", title: "What is kept, and why", html: "" },
]

async function DeleteAccount() {
  const groups = helpGroups(await getHelpPages())
  return (
    <HelpShell title="Delete your account" current="delete-account" groups={groups} contents={CONTENTS}>
      <div className="help-body">
        <p>You can delete your The Loom Project account yourself, at any time. It takes effect straight away.</p>

        <h2 id="on-the-website">On the website</h2>
        <ol>
          <li>
            Sign in and open <Link href="/account#delete">your account</Link>.
          </li>
          <li>Scroll to <b>Delete account</b> and tap <b>Delete my account</b>.</li>
          <li>Type DELETE to confirm.</li>
        </ol>

        <h2 id="in-the-android-app">In the Android app</h2>
        <ol>
          <li>Open <b>Profile</b>, then <b>Edit profile</b>.</li>
          <li>At the bottom, tap <b>Delete account</b>, then <b>Delete my account</b>.</li>
          <li>Type DELETE to confirm.</li>
        </ol>
        <p>
          Can&apos;t sign in any more? Write to us from the <Link href="/contact">contact page</Link> with the email address of the account, and we&apos;ll delete it within 7 days.
        </p>

        <h2 id="what-is-deleted">What is deleted</h2>
        <ul>
          <li>Your sign-in (email, password, Google link), name, phone number and saved addresses</li>
          <li>Your player profile and photo, ratings, puzzle history, missions and level</li>
          <li>Your friends, blocked players, club memberships and messages, and reports you sent</li>
          <li>Phone notification settings for the app</li>
          <li>Your product reviews, Tournament Passes, newsletter subscription and stock alerts</li>
        </ul>

        <h2 id="what-is-kept-and-why">What is kept, and why</h2>
        <ul>
          <li>
            <b>Past games and tournament results</b> stay, with your name replaced by &quot;Deleted player&quot;, because other players&apos; ratings and results depend on them.
          </li>
          <li>
            <b>Order records and invoices</b> are kept for 8 years, as Indian tax law requires, no longer linked to an account.
          </li>
          <li>
            <b>Fair-play decisions</b> (a ban for cheating, for example) are kept so they can&apos;t be avoided with a new account.
          </li>
        </ul>
        <p>
          Questions? See our <Link href="/help/privacy">privacy policy</Link> or <Link href="/contact">contact us</Link>.
        </p>
      </div>
    </HelpShell>
  )
}

export default function DeleteAccountHelp() {
  return (
    <Suspense fallback={<div className="h-[900px]" />}>
      <DeleteAccount />
    </Suspense>
  )
}
