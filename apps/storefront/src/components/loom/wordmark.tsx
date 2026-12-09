import { BRAND } from "@/lib/site"

// The store's name set as a wordmark in the serif, "Loom" in italic with a saffron thread
// under it. Used when no logo has been uploaded (admin → Website → Pictures & icons → Logo).
export function Wordmark({ className = "", style }: { className?: string; style?: React.CSSProperties }) {
  return (
    <span className={`lp-wordmark ${className}`} style={style} aria-label={BRAND}>
      <span aria-hidden="true">The </span>
      <em aria-hidden="true" className="lp-wordmark-loom">Loom</em>
      <span aria-hidden="true"> Project</span>
    </span>
  )
}

// The uploaded logo, or the wordmark.
export function Logo({ src, className = "", wordmarkClass = "" }: { src?: string | null; className?: string; wordmarkClass?: string }) {
  if (src) {
    // eslint-disable-next-line @next/next/no-img-element -- uploaded logos may be SVG
    return <img src={src} alt={BRAND} className={className} />
  }
  return <Wordmark className={wordmarkClass} />
}
