import Link from "next/link"
import type { SiteNavigation } from "@/lib/data"
import { FacebookIcon, InstagramIcon, LinkedinIcon, WhatsappIcon, YoutubeIcon } from "./icons"
import { Wordmark } from "./wordmark"
import { Year } from "./year"

const SOCIAL = [
  { key: "instagram", label: "Instagram", Icon: InstagramIcon },
  { key: "facebook", label: "Facebook", Icon: FacebookIcon },
  { key: "linkedin", label: "LinkedIn", Icon: LinkedinIcon },
  { key: "youtube", label: "YouTube", Icon: YoutubeIcon },
  { key: "whatsapp", label: "WhatsApp", Icon: WhatsappIcon },
] as const

// The footer at the end of long pages (the Grid, Shop, Designers, News, Help): the links set
// in the admin (Website → Menu & footer) and the social accounts.
export function Footer({ nav }: { nav: SiteNavigation }) {
  const f = nav.footer
  const socials = SOCIAL.filter((s) => f.socials[s.key])
  // A column title may be empty (the Careers column): its links still line up with the others.
  const col = (title: string, links: { label: string; href: string }[]) => (
    <div>
      <p className="caps text-black/45" aria-hidden={title ? undefined : "true"}>
        {title || "\u00a0"}
      </p>
      <ul className="mt-3 space-y-1.5">
        {links.map((l) => (
          <li key={l.href + l.label}>
            <Link href={l.href} className="text-[13px] font-medium uppercase tracking-[0.03em] hover:underline hover:underline-offset-4">
              {l.label}
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
  return (
    <footer className="border-b border-black">
      <div className="grid grid-cols-2 gap-x-6 gap-y-10 px-[var(--edge)] py-12 md:grid-cols-5">
        <div className="col-span-2 md:col-span-1">
          <Wordmark className="text-[26px]" />
          <p className="mt-3 max-w-[260px] text-[14px] text-black/60">{f.tagline}</p>
        </div>
        {col(f.col1_title, f.col1_links)}
        {col(f.col2_title, f.col2_links)}
        {f.col3_links?.length ? col(f.col3_title ?? "", f.col3_links) : <div className="max-md:hidden" />}
        <div>
          <p className="caps text-black/45">Follow</p>
          {socials.length ? (
            <ul className="mt-3 flex gap-2">
              {socials.map(({ key, label, Icon }) => (
                <li key={key}>
                  <a href={f.socials[key]} target="_blank" rel="noopener noreferrer" aria-label={label} className="lp-square h-10 w-10">
                    <Icon />
                  </a>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-3 text-[12px] text-black/60">Add your social accounts in the admin under Website → Menu &amp; footer.</p>
          )}
        </div>
      </div>
      <p className="border-t border-black px-[var(--edge)] py-3 text-[12px] font-medium uppercase tracking-[0.04em]">
        © <Year /> The Loom Project
      </p>
    </footer>
  )
}
