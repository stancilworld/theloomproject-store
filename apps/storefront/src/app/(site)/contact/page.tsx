import type { Metadata } from "next"
import type { ReactNode } from "react"
import { Suspense } from "react"
import { ContactForm } from "@/components/contact-form"
import { ArrowUpRight } from "@/components/loom/icons"
import { getContactPage, getSiteIcons } from "@/lib/data"
import { seoMetadata } from "@/lib/seo"
import type { ContactPanelItem } from "@/lib/types"

export const generateMetadata = (): Promise<Metadata> =>
  seoMetadata({ path: "/contact", title: "Contact", description: "Write to The Loom Project: questions about a piece, custom sizes and colours, delivery, trade and press." })

const digits = (v: string) => {
  const d = v.replace(/\D/g, "")
  return d.length === 10 ? `91${d}` : d
}

const instagram = (v: string) => {
  const t = v.trim()
  if (/^https?:\/\//i.test(t)) {
    const handle = t.replace(/^https?:\/\/(www\.)?instagram\.com\//i, "").replace(/[/?#].*$/, "")
    return { href: t, text: handle ? `@${handle}` : t }
  }
  const handle = t.replace(/^@/, "")
  return { href: `https://www.instagram.com/${handle}`, text: `@${handle}` }
}

// One line of the contact details: a label in small capitals, then the address, number or
// link (a row with an arrow for the ones that open something).
function PanelItem({ item }: { item: ContactPanelItem }) {
  const v = item.value.trim()
  const row = (href: string, text: ReactNode, external = false) => (
    <a href={href} {...(external ? { target: "_blank", rel: "noopener noreferrer" } : {})} className="flex items-center justify-between gap-4 py-3 hover:underline">
      <span className="min-w-0 break-words text-[17px] font-semibold">{text}</span>
      <ArrowUpRight />
    </a>
  )
  let body: ReactNode
  if (item.type === "email") body = row(`mailto:${v}`, v)
  else if (item.type === "phone") body = row(`tel:+${digits(v)}`, v)
  else if (item.type === "whatsapp") body = row(`https://wa.me/${digits(v)}${item.message.trim() ? `?text=${encodeURIComponent(item.message.trim())}` : ""}`, item.button_label || "Chat on WhatsApp", true)
  else if (item.type === "instagram") {
    const ig = instagram(v)
    body = row(ig.href, ig.text, true)
  } else if (item.type === "link") body = row(v, item.button_label || "Open", /^https?:\/\//i.test(v))
  else body = <p className="whitespace-pre-line py-3 text-[14px] leading-[1.5]">{v}</p>
  return (
    <li className="border-b border-black">
      {item.label && <span className="caps block pt-3 text-black/50">{item.label}</span>}
      {body}
    </li>
  )
}

async function Contact({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const [page, icons, sp] = await Promise.all([getContactPage(), getSiteIcons(), searchParams])
  const about = typeof sp.about === "string" ? sp.about.slice(0, 120) : null
  const picture = icons["contact.picture"] || "/samples/contact-studio.webp"
  return (
    <div className="lp-split">
      <section className="lp-split-media overflow-hidden bg-chalk" aria-hidden="true">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={picture} alt="" fetchPriority="high" className="absolute inset-0 h-full w-full object-cover" />
      </section>
      <aside className="lp-split-side">
        <h1 className="text-[44px] font-bold uppercase leading-[0.9] tracking-[-0.035em] lg:text-[64px]">{page?.title || "Contact"}</h1>
        {page?.intro && <p className="mt-4 text-[15px] leading-[1.45]">{page.intro}</p>}
        {page && page.panel.length > 0 && (
          <section aria-labelledby="contact-panel" className="mt-8">
            <h2 id="contact-panel" className="caps border-b border-black pb-2">
              {page.panel_title}
            </h2>
            <ul>
              {page.panel.map((i) => (
                <PanelItem key={i.id} item={i} />
              ))}
            </ul>
          </section>
        )}
        <section aria-label="Send us a message" className="mt-10">
          {page ? <ContactForm page={page} about={about} /> : <p className="text-[14px]">Our contact details are on their way.</p>}
        </section>
      </aside>
    </div>
  )
}

export default function ContactPage(props: PageProps<"/contact">) {
  return (
    <Suspense fallback={<div className="h-svh" />}>
      <Contact searchParams={props.searchParams} />
    </Suspense>
  )
}
