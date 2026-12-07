// Line icons drawn on a 24 × 24 grid, in the style of the header box.
type P = { className?: string; size?: number }
const svg = (size: number, className: string | undefined, children: React.ReactNode) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden="true" className={className}>
    {children}
  </svg>
)
export const MenuIcon = ({ className, size = 22 }: P) => svg(size, className, <path d="M3 8.2h18M3 15.8h18" stroke="currentColor" strokeWidth="2.6" />)
export const CloseIcon = ({ className, size = 22 }: P) => svg(size, className, <path d="M5 5l14 14M19 5L5 19" stroke="currentColor" strokeWidth="2.6" />)
export const SearchIcon = ({ className, size = 20 }: P) =>
  svg(
    size,
    className,
    <>
      <circle cx="10.5" cy="10.5" r="6.2" stroke="currentColor" strokeWidth="2.4" />
      <path d="M15.2 15.2L21 21" stroke="currentColor" strokeWidth="2.6" />
    </>
  )
export const BagIcon = ({ className, size = 21 }: P) =>
  svg(
    size,
    className,
    <>
      <path d="M4.5 8.2h15l-1.2 12.3H5.7L4.5 8.2z" stroke="currentColor" strokeWidth="2.2" strokeLinejoin="miter" />
      <path d="M8.6 8.2V6.8a3.4 3.4 0 016.8 0v1.4" stroke="currentColor" strokeWidth="2.2" />
    </>
  )
export const ArrowLeft = ({ className, size = 20 }: P) => svg(size, className, <path d="M20 12H5m6-6.5L4.5 12 11 18.5" stroke="currentColor" strokeWidth="2.6" />)
export const ArrowRight = ({ className, size = 20 }: P) => svg(size, className, <path d="M4 12h15m-6-6.5l6.5 6.5-6.5 6.5" stroke="currentColor" strokeWidth="2.6" />)
export const ArrowUp = ({ className, size = 20 }: P) => svg(size, className, <path d="M12 20V5m-6.5 6L12 4.5 18.5 11" stroke="currentColor" strokeWidth="2.6" />)
export const ArrowDown = ({ className, size = 20 }: P) => svg(size, className, <path d="M12 4v15m-6.5-6L12 19.5 18.5 13" stroke="currentColor" strokeWidth="2.6" />)
export const ArrowUpRight = ({ className, size = 16 }: P) => svg(size, className, <path d="M7 17L17 7M8.5 6.5H17.5V15.5" stroke="currentColor" strokeWidth="2.6" />)
export const ChevronLeft = ({ className, size = 18 }: P) => svg(size, className, <path d="M15 4.5L7.5 12 15 19.5" stroke="currentColor" strokeWidth="2.6" />)
export const ChevronRight = ({ className, size = 18 }: P) => svg(size, className, <path d="M9 4.5l7.5 7.5L9 19.5" stroke="currentColor" strokeWidth="2.6" />)
export const GlobeIcon = ({ className, size = 18 }: P) =>
  svg(
    size,
    className,
    <>
      <circle cx="12" cy="12" r="8.6" stroke="currentColor" strokeWidth="2" />
      <path d="M3.6 12h16.8M12 3.4c2.4 2.5 3.6 5.4 3.6 8.6s-1.2 6.1-3.6 8.6c-2.4-2.5-3.6-5.4-3.6-8.6S9.6 5.9 12 3.4z" stroke="currentColor" strokeWidth="2" />
    </>
  )
export const MailIcon = ({ className, size = 18 }: P) =>
  svg(
    size,
    className,
    <>
      <rect x="3.5" y="5.5" width="17" height="13" stroke="currentColor" strokeWidth="2" />
      <path d="M4 6.5l8 6.3 8-6.3" stroke="currentColor" strokeWidth="2" />
    </>
  )
// Space: two crossing loops. Grid: a hash.
export const SpaceIcon = ({ className, size = 16 }: P) =>
  svg(
    size,
    className,
    <>
      <ellipse cx="12" cy="12" rx="9" ry="4.4" stroke="currentColor" strokeWidth="2.4" transform="rotate(-24 12 12)" />
      <ellipse cx="12" cy="12" rx="9" ry="4.4" stroke="currentColor" strokeWidth="2.4" transform="rotate(24 12 12)" />
    </>
  )
export const GridIcon = ({ className, size = 16 }: P) => svg(size, className, <path d="M8.5 3v18M15.5 3v18M3 8.5h18M3 15.5h18" stroke="currentColor" strokeWidth="2.6" />)
export const InstagramIcon = ({ className, size = 18 }: P) =>
  svg(
    size,
    className,
    <>
      <rect x="3.5" y="3.5" width="17" height="17" rx="4.5" stroke="currentColor" strokeWidth="2" />
      <circle cx="12" cy="12" r="4" stroke="currentColor" strokeWidth="2" />
      <circle cx="17.2" cy="6.8" r="1.2" fill="currentColor" />
    </>
  )
export const FacebookIcon = ({ className, size = 18 }: P) => svg(size, className, <path d="M14 21v-7.5h2.6l.4-3H14V8.6c0-.9.3-1.5 1.6-1.5H17V4.4c-.3 0-1.2-.1-2.3-.1-2.3 0-3.8 1.4-3.8 3.9v2.3H8.3v3h2.6V21H14z" fill="currentColor" />)
export const LinkedinIcon = ({ className, size = 18 }: P) =>
  svg(
    size,
    className,
    <>
      <path d="M4 9h3.4v11H4zM5.7 3.6a2 2 0 110 4 2 2 0 010-4zM9.6 9H13v1.5c.5-.9 1.7-1.8 3.4-1.8 3.6 0 4.2 2.3 4.2 5.4V20h-3.4v-5.2c0-1.2 0-2.8-1.7-2.8s-2 1.3-2 2.7V20H9.6V9z" fill="currentColor" />
    </>
  )
export const YoutubeIcon = ({ className, size = 18 }: P) =>
  svg(
    size,
    className,
    <>
      <rect x="2.5" y="5.5" width="19" height="13" rx="3.5" stroke="currentColor" strokeWidth="2" />
      <path d="M10 9.3v5.4l4.6-2.7L10 9.3z" fill="currentColor" />
    </>
  )
export const WhatsappIcon = ({ className, size = 18 }: P) =>
  svg(
    size,
    className,
    <path
      d="M12 3.2a8.8 8.8 0 00-7.6 13.2L3.2 20.8l4.5-1.2A8.8 8.8 0 1012 3.2zm4.4 12.1c-.2.5-1.1 1-1.6 1.1-.4 0-.9.1-2.9-.7-2.4-1-4-3.4-4.1-3.6-.1-.2-1-1.3-1-2.5s.6-1.8.9-2.1c.2-.2.5-.3.7-.3h.5c.2 0 .4 0 .6.5l.8 1.9c.1.2.1.4 0 .5l-.3.5-.4.4c-.1.1-.3.3-.1.6.2.3.8 1.3 1.7 2.1 1.2 1 2.1 1.3 2.4 1.5.3.1.5.1.6-.1l.9-1.1c.2-.3.4-.2.7-.1l1.8.9c.3.1.5.2.5.3.1.2.1.8-.2 1.2z"
      fill="currentColor"
    />
  )
