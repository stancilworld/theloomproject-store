import type { Metadata } from "next"
import Link from "next/link"

export const metadata: Metadata = { title: "Account deleted", robots: { index: false } }

export default function AccountDeletedPage() {
  return (
    <div className="mx-auto max-w-[1440px] px-5 pb-[120px] pt-10 lg:px-[128px] lg:pt-[60px]">
      <h1 className="font-display h-page">Your account is deleted</h1>
      <p className="mt-4 max-w-[560px] text-[16px] leading-relaxed text-black/70">
        Your sign-in, profile and the data that went with it are gone. Thank you for playing with us. You&apos;re welcome back any time with a new account.
      </p>
      <Link href="/" className="btn btn-solid mt-8">
        Back to the home page
      </Link>
    </div>
  )
}
