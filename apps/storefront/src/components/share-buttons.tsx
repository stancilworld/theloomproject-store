"use client"

import { useState } from "react"
import { SITE_URL } from "@/lib/site"
import { FacebookIcon, WhatsappIcon } from "./loom/icons"

const XIcon = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">
    <path d="M17.8 3h3.1l-6.8 7.7L22 21h-6.2l-4.9-6.3L5.3 21H2.2l7.3-8.3L1.8 3h6.4l4.4 5.8L17.8 3zm-1.1 16.2h1.7L7.4 4.7H5.6l11.1 14.5z" />
  </svg>
)
const LinkIcon = () => (
  <svg width="17" height="17" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.4">
    <path d="M10 14a4 4 0 005.7 0l3-3a4 4 0 00-5.7-5.7l-1 1M14 10a4 4 0 00-5.7 0l-3 3a4 4 0 005.7 5.7l1-1" />
  </svg>
)

// Share this page (Website → Site features → Share buttons).
export function ShareButtons({ path, title, className = "" }: { path: string; title: string; className?: string }) {
  const [copied, setCopied] = useState(false)
  const url = `${SITE_URL}${path}`
  const tagged = (source: string) => `${url}${url.includes("?") ? "&" : "?"}utm_source=${source}&utm_medium=share`
  return (
    <div className={`flex items-center ${className}`}>
      <span className="caps mr-3">Share</span>
      <a href={`https://wa.me/?text=${encodeURIComponent(`${title} ${tagged("whatsapp")}`)}`} target="_blank" rel="noopener noreferrer" aria-label="Share on WhatsApp" className="lp-square h-10 w-10">
        <WhatsappIcon size={17} />
      </a>
      <a href={`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(tagged("facebook"))}`} target="_blank" rel="noopener noreferrer" aria-label="Share on Facebook" className="lp-square -ml-px h-10 w-10">
        <FacebookIcon size={17} />
      </a>
      <a href={`https://x.com/intent/post?text=${encodeURIComponent(title)}&url=${encodeURIComponent(tagged("x"))}`} target="_blank" rel="noopener noreferrer" aria-label="Share on X" className="lp-square -ml-px h-10 w-10">
        <XIcon />
      </a>
      <button
        type="button"
        aria-label={copied ? "Link copied" : "Copy link"}
        onClick={() =>
          navigator.clipboard?.writeText(url).then(
            () => setCopied(true),
            () => {}
          )
        }
        className="lp-square -ml-px h-10 w-10"
      >
        <LinkIcon />
      </button>
      {copied && (
        <span className="caps ml-3" role="status">
          Copied
        </span>
      )}
    </div>
  )
}
