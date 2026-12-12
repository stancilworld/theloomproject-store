import type { Metadata } from "next"
import Link from "next/link"
import { Footer } from "@/components/loom/footer"
import { PageFrame } from "@/components/loom/page-frame"
import { getSiteNavigation } from "@/lib/data"
import { seoMetadata } from "@/lib/seo"

export const generateMetadata = (): Promise<Metadata> =>
  seoMetadata({ path: "/careers", title: "Careers", description: "Work with The Loom Project: weavers, carpenters, finishers and the people who look after our customers." })

const ROLES = [
  { title: "Weavers", body: "You wind cord over frames by hand, with an eye for even tension and clean ends. Experience with charpai, cane or macramé helps; we teach the rest." },
  { title: "Carpenters and finishers", body: "You build and finish the solid wood frames every piece starts from: joinery, sanding, oils and waxes." },
  { title: "Studio and customer care", body: "You keep orders moving, answer customers, pack pieces carefully and work with our delivery partners." },
]

// Careers: who the workshop looks for and how to get in touch (the contact form, marked Careers).
export default async function CareersPage() {
  const nav = await getSiteNavigation()
  return (
    <>
      <PageFrame title="Careers" width="text">
        <p className="max-w-[640px] text-[16px] leading-[1.6]">
          Every piece we make passes through a few pairs of hands. If you would like yours to be one of them, we would be glad to hear from you, whether or not a role below fits exactly.
        </p>
        <ul className="mt-10 border-t border-black/15">
          {ROLES.map((r) => (
            <li key={r.title} className="grid gap-2 border-b border-black/15 py-6 md:grid-cols-[260px_1fr] md:gap-8">
              <h2 className="text-[20px] font-medium">{r.title}</h2>
              <p className="text-[15px] text-black/70">{r.body}</p>
            </li>
          ))}
        </ul>
        <Link href="/contact?about=Careers" className="btn btn-solid mt-10">
          Write to us
        </Link>
      </PageFrame>
      <Footer nav={nav} />
    </>
  )
}
