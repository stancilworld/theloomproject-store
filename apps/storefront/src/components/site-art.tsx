"use client"

import { createContext, useContext } from "react"
import { GIcon } from "@/components/play-shell/icons"

// Pictures and icons staff can replace in the admin (Website → Pictures & icons). Every spot
// has a built-in default; a replacement takes the same fixed square box (scaled to fit, never
// cropped), so any picture, GIF, SVG or short video works without changing the layout.
const Icons = createContext<Record<string, string>>({})

export function SiteArtProvider({ icons, children }: { icons: Record<string, string>; children: React.ReactNode }) {
  return <Icons.Provider value={icons}>{children}</Icons.Provider>
}

const isVideo = (url: string) => /\.(mp4|webm|mov|m4v)(\?|#|$)/i.test(url)

export const useSiteArt = (slot: string, fallback: string) => useContext(Icons)[slot] ?? fallback

// A picture spot: the default (src) or the admin's replacement for `slot`.
export function SiteArt({ slot, src, className = "", loading }: { slot: string; src: string; className?: string; loading?: "lazy" | "eager" }) {
  const custom = useContext(Icons)[slot]
  if (!custom) {
    // eslint-disable-next-line @next/next/no-img-element
    return <img src={src} alt="" loading={loading} className={className} />
  }
  const cls = `${className} aspect-square object-contain object-bottom`
  return isVideo(custom) ? (
    <video src={custom} autoPlay muted loop playsInline aria-hidden="true" className={cls} />
  ) : (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={custom} alt="" loading={loading} className={cls} />
  )
}

// A Play menu icon: the built-in line icon, or the admin's replacement at the same size.
export function SiteIcon({ name, size = 22, className = "" }: { name: string; size?: number; className?: string }) {
  const custom = useContext(Icons)[`icon:${name}`]
  if (!custom) return <GIcon name={name} size={size} className={className} />
  return isVideo(custom) ? (
    <video src={custom} autoPlay muted loop playsInline aria-hidden="true" width={size} height={size} className="shrink-0 object-contain" style={{ width: size, height: size }} />
  ) : (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={custom} alt="" width={size} height={size} className="shrink-0 object-contain" style={{ width: size, height: size }} />
  )
}
