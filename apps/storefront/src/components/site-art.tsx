"use client"

import { createContext, useContext } from "react"

// Pictures staff can replace in the admin (Website → Pictures & icons): the logos and the big
// pictures on the Contact and Page not found pages. Spots with nothing uploaded use the default.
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
