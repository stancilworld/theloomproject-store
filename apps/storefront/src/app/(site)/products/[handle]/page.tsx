import type { HttpTypes } from "@medusajs/types"
import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { Suspense } from "react"
import { breadcrumbJsonLd } from "@/components/breadcrumbs"
import { type PVPanel, type PVVariant, ProductView } from "@/components/loom/product-view"
import { ProductReviews } from "@/components/product-reviews"
import { RichText } from "@/components/rich-text"
import { badgeOf } from "@/lib/badges"
import { swatchFrom } from "@/lib/colours"
import {
  getColourPalette,
  getDeliveryInfo,
  getDesigners,
  getExhibitions,
  getProduct,
  getProductExtras,
  getProductReviews,
  getSiteFeatures,
  getStudioMap,
  isOnSale,
  salePriceListOf,
} from "@/lib/data"
import { plainText } from "@/lib/page-body"
import { currencyOf, getShipTo } from "@/lib/region"
import { jsonLd } from "@/lib/seo"
import { BRAND, SITE_URL } from "@/lib/site"

export async function generateMetadata({ params }: PageProps<"/products/[handle]">): Promise<Metadata> {
  const { handle } = await params
  const product = await getProduct(handle)
  if (!product) return { title: "Product not found", robots: { index: false } }
  const meta = (product.metadata ?? {}) as Record<string, unknown>
  const name = [product.title, product.subtitle].filter(Boolean).join(" ")
  const title = (typeof meta.seo_title === "string" && meta.seo_title.trim()) || name
  const plain = plainText(product.description ?? "")
  const description =
    (typeof meta.seo_description === "string" && meta.seo_description.trim()) || (plain.length > 160 ? `${plain.slice(0, 157)}…` : plain) || undefined
  const image = (typeof meta.seo_image === "string" && meta.seo_image) || product.thumbnail || product.images?.[0]?.url
  return {
    ...(meta.seo_noindex === true ? { robots: { index: false, follow: true } } : {}),
    title: { absolute: typeof meta.seo_title === "string" && meta.seo_title.trim() ? title : `${title} | ${BRAND}` },
    description,
    alternates: { canonical: `/products/${product.handle}` },
    openGraph: { siteName: BRAND, locale: "en_IN", title, description, type: "website", url: `/products/${product.handle}`, images: image ? [{ url: image }] : undefined },
    twitter: { card: "summary_large_image", title, description, images: image ? [image] : undefined },
  }
}

const optionValue = (v: HttpTypes.StoreProductVariant, title: string) => v.options?.find((o) => o.option?.title === title)?.value ?? null
const inStock = (v: HttpTypes.StoreProductVariant) => !v.manage_inventory || !!v.allow_backorder || (v.inventory_quantity ?? 0) > 0
const qtyLimit = (v: HttpTypes.StoreProductVariant) => (!v.manage_inventory || v.allow_backorder ? 10 : Math.max(1, Math.min(10, v.inventory_quantity ?? 1)))

function Details({ rows }: { rows: [string, string][] }) {
  return (
    <dl>
      {rows.map(([k, v]) => (
        <div key={k} className="flex justify-between gap-6 border-b border-line py-2.5">
          <dt className="caps">{k}</dt>
          <dd className="text-right text-[13px]">{v}</dd>
        </div>
      ))}
    </dl>
  )
}

async function Product({ params }: { params: Promise<{ handle: string }> }) {
  const { handle } = await params
  const currency = currencyOf(await getShipTo())
  const [product, delivery, features, studio, exhibitions, designers, palette] = await Promise.all([
    getProduct(handle, currency),
    getDeliveryInfo(),
    getSiteFeatures(),
    getStudioMap(),
    getExhibitions(),
    getDesigners(),
    getColourPalette(),
  ])
  if (!product) notFound()
  const [{ summary, reviews }, extras] = await Promise.all([getProductReviews(product.id), getProductExtras(product.id, salePriceListOf(product))])

  const meta = (product.metadata ?? {}) as Record<string, unknown>
  const str = (k: string) => (typeof meta[k] === "string" && (meta[k] as string).trim() ? (meta[k] as string).trim() : null)
  const variants: PVVariant[] = (product.variants ?? []).map((v) => {
    const images = ((v as { images?: { url: string; rank?: number }[] }).images ?? []).slice().sort((a, b) => (a.rank ?? 0) - (b.rank ?? 0)).map((i) => i.url)
    return {
      id: v.id,
      title: v.title ?? null,
      sku: v.sku ?? null,
      colour: optionValue(v, "Colour"),
      material: optionValue(v, "Material"),
      price: v.calculated_price?.calculated_amount ?? null,
      was: v.calculated_price?.original_amount ?? null,
      inStock: inStock(v),
      maxQty: qtyLimit(v),
      images,
    }
  })
  const colourNames = [...new Set(variants.map((v) => v.colour).filter((c): c is string => !!c))]
  const materials = [...new Set(variants.map((v) => v.material).filter((m): m is string => !!m))]
  const linked = new Set(variants.flatMap((v) => v.images))
  const general = (product.images ?? []).slice().sort((a, b) => (a.rank ?? 0) - (b.rank ?? 0)).map((i) => i.url)
  const images = general.filter((u) => !linked.has(u)).length ? general.filter((u) => !linked.has(u)) : general
  const credit = studio[product.id]
  const designer = credit?.designer ?? null
  const designerFull = designer ? designers.find((d) => d.handle === designer.handle) : null
  const shownIn = exhibitions.filter((e) => e.product_ids.includes(product.id))
  const year = typeof meta.year === "number" ? meta.year : null
  const abroad = currency !== "inr"

  const size = [product.length, product.width, product.height].every(Boolean) ? `${product.length} × ${product.width} × ${product.height} cm` : null
  const detailRows = [
    ["Size (L × W × H)", size],
    ["Weight", product.weight ? `${Math.round(product.weight / 100) / 10} kg` : null],
    ["Materials", product.material ?? null],
    ["Frame options", materials.length ? materials.join(", ") : null],
    ["Colours", colourNames.length ? colourNames.join(", ") : null],
    ["Assembly", str("assembly")],
    ["Made in", "India"],
  ].filter((r): r is [string, string] => !!r[1])

  const panels: PVPanel[] = [
    { key: "details", label: "Dimensions & materials", title: "Dimensions & materials", content: <Details rows={detailRows} /> },
  ]
  const care = str("care")
  if (care) panels.push({ key: "care", label: "Care", title: "Care", content: <p className="whitespace-pre-line text-[14px] leading-[1.55]">{care}</p> })
  panels.push({
    key: "delivery",
    label: "Delivery & returns",
    title: "Delivery & returns",
    content: (
      <div className="lp-prose text-[14px]">
        {abroad ? (
          <p>We ship this piece to you door to door, with tracking. The shipping charge is shown at checkout; import duties and taxes of your country are paid on delivery.</p>
        ) : (
          <p>{delivery.delivery_text}</p>
        )}
        {str("lead_time") && <p>{str("lead_time")}.</p>}
        {delivery.returns_text && <p>{delivery.returns_text}</p>}
        <p>
          More in <Link href="/help/delivery">Delivery</Link> and <Link href="/help/returns-and-warranty">Returns &amp; warranty</Link>.
        </p>
      </div>
    ),
  })
  if (designer) {
    panels.push({
      key: "designer",
      label: `Designer: ${designer.name}`,
      title: designer.name,
      slides: designerFull?.portrait_url ? [{ url: designerFull.portrait_url, caption: designerFull.role ?? null }] : undefined,
      content: (
        <div>
          {designerFull?.role && <p className="caps">{[designerFull.role, designerFull.location].filter(Boolean).join(" · ")}</p>}
          {designerFull?.bio && <RichText text={designerFull.bio} className="lp-prose mt-4" />}
          <Link href={`/designers/${designer.handle}`} className="btn btn-outline mt-6">
            All pieces by {designer.name}
          </Link>
        </div>
      ),
    })
  }
  if (shownIn.length) {
    panels.push({
      key: "exhibitions",
      label: "Exhibitions",
      title: "Exhibitions",
      slides: shownIn.filter((e) => e.cover_url).map((e) => ({ url: e.cover_url!, caption: [e.title, e.venue, e.year].filter(Boolean).join(", ") })),
      content: (
        <ul className="border-t border-line">
          {shownIn.map((e) => (
            <li key={e.handle} className="border-b border-line">
              <Link href={`/exhibitions/${e.handle}`} className="flex items-baseline justify-between gap-4 py-3 hover:underline">
                <span className="font-serif text-[19px] font-normal">{e.title}</span>
                <span className="caps shrink-0">{[e.city, e.year].filter(Boolean).join(", ")}</span>
              </Link>
            </li>
          ))}
        </ul>
      ),
    })
  }
  const faq = Array.isArray(meta.faq) ? (meta.faq as { q: string; a: string }[]).filter((x) => x?.q && x?.a) : []
  if (features.faq.enabled && faq.length) {
    panels.push({
      key: "faq",
      label: "Questions",
      title: "Questions",
      content: (
        <div className="border-t border-line">
          {faq.map((x) => (
            <details key={x.q} className="group border-b border-line py-3">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-4 font-serif text-[17px] font-normal">
                {x.q}
                <span aria-hidden="true" className="transition-transform group-open:rotate-45">
                  +
                </span>
              </summary>
              <p className="mt-2 whitespace-pre-line text-[14px] leading-[1.55]">{x.a}</p>
            </details>
          ))}
        </div>
      ),
    })
  }
  if (features.reviews.enabled) {
    panels.push({
      key: "reviews",
      label: summary.count ? `Reviews (${summary.count}) · ${summary.average.toFixed(1)}★` : "Reviews",
      title: "Reviews",
      content: <ProductReviews productId={product.id} summary={summary} reviews={reviews} photos={features.reviews.photos} />,
    })
  }

  const crumbs = [
    { name: "Shop", path: "/shop" },
    ...(product.categories?.[0] ? [{ name: product.categories[0].name, path: `/shop?category=${product.categories[0].handle}` }] : []),
    { name: product.title, path: `/products/${product.handle}` },
  ]
  const prices = variants.map((v) => v.price).filter((n): n is number => typeof n === "number")
  const schema = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: [product.title, product.subtitle].filter(Boolean).join(" "),
    description: product.description ? plainText(product.description) : undefined,
    image: general,
    sku: variants[0]?.sku ?? undefined,
    brand: { "@type": "Brand", name: BRAND },
    ...(product.material ? { material: product.material } : {}),
    ...(colourNames.length ? { color: colourNames.join(", ") } : {}),
    ...(product.categories?.[0] ? { category: product.categories[0].name } : {}),
    ...(designer ? { creator: { "@type": "Organization", name: designer.name, url: `${SITE_URL}/designers/${designer.handle}` } } : {}),
    url: `${SITE_URL}/products/${product.handle}`,
    ...(prices.length
      ? {
          offers: {
            "@type": "AggregateOffer",
            priceCurrency: currency.toUpperCase(),
            lowPrice: Math.min(...prices),
            highPrice: Math.max(...prices),
            offerCount: prices.length,
            availability: variants.some((v) => v.inStock) ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
            seller: { "@type": "Organization", name: BRAND },
          },
        }
      : {}),
    ...(features.reviews.enabled && summary.count
      ? {
          aggregateRating: { "@type": "AggregateRating", ratingValue: summary.average, reviewCount: summary.count, bestRating: 5, worstRating: 1 },
          review: reviews.slice(0, 10).map((rv) => ({
            "@type": "Review",
            reviewRating: { "@type": "Rating", ratingValue: rv.rating, bestRating: 5 },
            author: { "@type": "Person", name: rv.name },
            datePublished: rv.date.slice(0, 10),
            reviewBody: rv.body,
          })),
        }
      : {}),
  }

  return (
    <>
      <ProductView
        product={{ id: product.id, title: product.title, subtitle: product.subtitle ?? null, handle: product.handle, category: product.categories?.[0]?.name ?? null }}
        variants={variants}
        colours={colourNames.map((name) => ({ name, hex: swatchFrom(palette, name) }))}
        materials={materials}
        images={images}
        currency={currency}
        designer={designer}
        year={year}
        leadTime={str("lead_time")}
        makeDays={typeof meta.make_days === "number" ? meta.make_days : null}
        info={{
          dispatch_days: delivery.dispatch_days,
          transit_days: delivery.transit_days,
          dispatch_from: delivery.dispatch_from,
          in_carts: extras.in_carts,
          sale_ends_at: features.countdowns.enabled ? extras.sale_ends_at : null,
          back_in_stock: features.back_in_stock.enabled,
        }}
        taxNote={abroad ? "Price without Indian tax. Import duties are paid on delivery." : "Price includes GST."}
        description={product.description ? <RichText text={product.description} className="rich-html" /> : null}
        panels={panels}
      />
      {badgeOf(product.metadata, isOnSale(product)) && <span className="sr-only">{badgeOf(product.metadata, isOnSale(product))?.text}</span>}
      <script type="application/ld+json" dangerouslySetInnerHTML={jsonLd(schema)} />
      <script type="application/ld+json" dangerouslySetInnerHTML={breadcrumbJsonLd(crumbs)} />
      {features.faq.enabled && faq.length > 0 && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={jsonLd({
            "@context": "https://schema.org",
            "@type": "FAQPage",
            mainEntity: faq.map((x) => ({ "@type": "Question", name: x.q, acceptedAnswer: { "@type": "Answer", text: x.a } })),
          })}
        />
      )}
    </>
  )
}

export default function ProductPage(props: PageProps<"/products/[handle]">) {
  return (
    <Suspense fallback={<div className="h-svh" />}>
      <Product params={props.params} />
    </Suspense>
  )
}
