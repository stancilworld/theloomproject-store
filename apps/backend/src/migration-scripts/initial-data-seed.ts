import { MedusaContainer } from "@medusajs/framework"
import { ContainerRegistrationKeys, ModuleRegistrationName, Modules } from "@medusajs/framework/utils"
import {
  createApiKeysWorkflow,
  createCollectionsWorkflow,
  createProductCategoriesWorkflow,
  createRegionsWorkflow,
  createSalesChannelsWorkflow,
  createShippingOptionsWorkflow,
  createStockLocationsWorkflow,
  createStoresWorkflow,
  createTaxRegionsWorkflow,
  linkSalesChannelsToApiKeyWorkflow,
  linkSalesChannelsToStockLocationWorkflow,
  updateStoresWorkflow,
} from "@medusajs/medusa/core-flows"
import fs from "node:fs"
import path from "node:path"
import { CATEGORIES, CHAPTERS, COLLECTIONS, COLOURS, DESIGNERS, EXHIBITIONS, NEWS, PRODUCTS, productImages, slugOf } from "../data/sample-catalog"
import { type FormVariant, type ProductForm, saveForm } from "../lib/product-form"
import { SITE_NAVIGATION_KEY, DEFAULT_SITE_NAVIGATION } from "../lib/site-navigation"
import { CONTENT_MODULE } from "../modules/content"
import type ContentModuleService from "../modules/content/service"
import { NEWS_MODULE } from "../modules/news"
import type NewsModuleService from "../modules/news/service"
import { STUDIO_MODULE } from "../modules/studio"
import type StudioModuleService from "../modules/studio/service"
import { setProductStudioWorkflow } from "../workflows/studio"

/**
 * First-run setup for The Loom Project store:
 * - India (rupees, prices include 18% GST; Razorpay, PayU and Cash on Delivery) and
 *   International (US dollars, prices without Indian tax; online payment only).
 * - A workshop stock location, free delivery in India and a flat international rate.
 * - Furniture categories and collections, and a SAMPLE catalogue with rendered pictures,
 *   designers, exhibitions, History chapters, News, homepage words and help pages.
 *
 * Every sample is placeholder content: edit or delete it in the admin.
 */

const SUPPORT_EMAIL = process.env.SUPPORT_EMAIL || "hello@theloomproject.in"
const BACKEND_URL = (process.env.MEDUSA_BACKEND_URL || "http://localhost:9000").replace(/\/$/, "")

// Countries served by the International region (each country can only be in one region).
export const INTERNATIONAL_COUNTRIES = ["us", "ca", "gb", "ie", "fr", "de", "nl", "be", "it", "es", "pt", "ch", "at", "se", "no", "dk", "fi", "au", "nz", "sg", "ae", "sa", "qa", "jp", "hk"]

// Placeholder flat rate for shipping abroad, in US dollars. Change it in the admin
// (Settings → Locations & Shipping) to your real rates.
const INTERNATIONAL_SHIPPING_USD = 120

// The rendered sample pictures live in apps/backend/samples. They are copied into the
// uploads folder (static/samples) so they are served like any uploaded picture.
const copySamples = (logger: { warn: (m: string) => void }) => {
  const from = [path.resolve(process.cwd(), "samples"), path.resolve(process.cwd(), "../../samples")].find((p) => fs.existsSync(p))
  if (!from) {
    logger.warn("Sample pictures not found; products are created without pictures.")
    return false
  }
  const to = path.resolve(process.cwd(), "static", "samples")
  fs.mkdirSync(to, { recursive: true })
  for (const f of fs.readdirSync(from)) {
    if (!f.endsWith(".webp")) continue
    const target = path.join(to, f)
    if (!fs.existsSync(target)) fs.copyFileSync(path.join(from, f), target)
  }
  return true
}
const sample = (file: string) => `${BACKEND_URL}/static/samples/${file}`

export default async function initial_data_seed({ container }: { container: MedusaContainer }) {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
  const link = container.resolve(ContainerRegistrationKeys.LINK)
  const query = container.resolve(ContainerRegistrationKeys.QUERY)
  const fulfillment = container.resolve(ModuleRegistrationName.FULFILLMENT)
  const content: ContentModuleService = container.resolve(CONTENT_MODULE)
  const studio: StudioModuleService = container.resolve(STUDIO_MODULE)
  const news: NewsModuleService = container.resolve(NEWS_MODULE)

  logger.info("Setting up The Loom Project store...")
  const pictures = copySamples(logger)

  const {
    result: [salesChannel],
  } = await createSalesChannelsWorkflow(container).run({
    input: { salesChannelsData: [{ name: "The Loom Project Website", description: "The online store" }] },
  })

  const {
    result: [publishableApiKey],
  } = await createApiKeysWorkflow(container).run({
    input: { api_keys: [{ title: "The Loom Project Storefront", type: "publishable", created_by: "" }] },
  })
  await linkSalesChannelsToApiKeyWorkflow(container).run({ input: { id: publishableApiKey.id, add: [salesChannel.id] } })

  const {
    result: [store],
  } = await createStoresWorkflow(container).run({
    input: {
      stores: [
        {
          name: "The Loom Project",
          supported_currencies: [
            { currency_code: "inr", is_default: true, is_tax_inclusive: true },
            { currency_code: "usd", is_tax_inclusive: false },
          ],
          default_sales_channel_id: salesChannel.id,
        },
      ],
    },
  })

  // Payment: Cash on Delivery is Medusa's system provider (India only). Razorpay and PayU
  // only show at checkout once their keys are saved in the admin. PayU takes rupees only, so
  // orders paid in dollars go through Razorpay (international payments switched on there).
  const providers = await container.resolve(Modules.PAYMENT).listPaymentProviders({}, { select: ["id"] })
  const has = (id: string) => providers.some((p) => p.id === id)
  const online = ["pp_razorpay_razorpay", "pp_payu_payu"].filter(has)
  const { result: regions } = await createRegionsWorkflow(container).run({
    input: {
      regions: [
        {
          name: "India",
          currency_code: "inr",
          countries: ["in"],
          payment_providers: [...["pp_system_default"].filter(has), ...online],
          is_tax_inclusive: true,
        },
        {
          name: "International",
          currency_code: "usd",
          countries: INTERNATIONAL_COUNTRIES,
          payment_providers: ["pp_razorpay_razorpay"].filter(has),
          is_tax_inclusive: false,
        },
      ],
    },
  })
  const india = regions.find((r) => r.currency_code === "inr")!
  const world = regions.find((r) => r.currency_code === "usd")!

  // Wooden furniture is set to 18% GST here; confirm the rates for your products (HSN 9401 /
  // 9403) with your accountant and change them in the admin if needed. Exports carry no GST.
  await createTaxRegionsWorkflow(container).run({
    input: [{ country_code: "in", provider_id: "tp_system", default_tax_rate: { rate: 18, name: "GST", code: "GST18" } }],
  })

  const {
    result: [workshop],
  } = await createStockLocationsWorkflow(container).run({
    input: { locations: [{ name: "The Loom Project Workshop", address: { address_1: "Pickup address to be confirmed", city: "", country_code: "IN" } }] },
  })
  await updateStoresWorkflow(container).run({ input: { selector: { id: store.id }, update: { default_location_id: workshop.id } } })
  await link.create({
    [Modules.STOCK_LOCATION]: { stock_location_id: workshop.id },
    [Modules.FULFILLMENT]: { fulfillment_provider_id: "manual_manual" },
  })

  const { data: shippingProfiles } = await query.graph({ entity: "shipping_profile", fields: ["id"] })
  const shippingProfile = shippingProfiles[0]

  const fulfillmentSet = await fulfillment.createFulfillmentSets({
    name: "Delivery",
    type: "shipping",
    service_zones: [
      { name: "India", geo_zones: [{ country_code: "in", type: "country" }] },
      { name: "International", geo_zones: INTERNATIONAL_COUNTRIES.map((c) => ({ country_code: c, type: "country" as const })) },
    ],
  })
  await link.create({
    [Modules.STOCK_LOCATION]: { stock_location_id: workshop.id },
    [Modules.FULFILLMENT]: { fulfillment_set_id: fulfillmentSet.id },
  })
  const zone = (name: string) => fulfillmentSet.service_zones.find((z) => z.name === name)!.id
  const rules = [
    { attribute: "enabled_in_store", value: "true", operator: "eq" as const },
    { attribute: "is_return", value: "false", operator: "eq" as const },
  ]
  await createShippingOptionsWorkflow(container).run({
    input: [
      {
        name: "Standard delivery",
        price_type: "flat",
        provider_id: "manual_manual",
        service_zone_id: zone("India"),
        shipping_profile_id: shippingProfile.id,
        type: { label: "Standard", description: "Free delivery across India, with tracking.", code: "standard" },
        prices: [
          { currency_code: "inr", amount: 0 },
          { region_id: india.id, amount: 0 },
        ],
        rules,
      },
      {
        name: "International shipping",
        price_type: "flat",
        provider_id: "manual_manual",
        service_zone_id: zone("International"),
        shipping_profile_id: shippingProfile.id,
        type: { label: "International", description: "Door to door with tracking. Import duties are paid on delivery.", code: "international" },
        prices: [
          { currency_code: "usd", amount: INTERNATIONAL_SHIPPING_USD },
          { region_id: world.id, amount: INTERNATIONAL_SHIPPING_USD },
        ],
        rules,
      },
    ],
  })
  await linkSalesChannelsToStockLocationWorkflow(container).run({ input: { id: workshop.id, add: [salesChannel.id] } })

  logger.info("Adding the sample catalogue...")

  const { result: categories } = await createProductCategoriesWorkflow(container).run({
    input: { product_categories: CATEGORIES.map((name, i) => ({ name, handle: slugOf(name), is_active: true, rank: i })) },
  })
  const { result: collections } = await createCollectionsWorkflow(container).run({
    input: { collections: COLLECTIONS.map((c) => ({ title: c.title, handle: c.handle })) },
  })

  // Designers first, so products can be linked to them.
  const designerIds = new Map<string, string>()
  for (const [i, d] of DESIGNERS.entries()) {
    const made = await studio.createDesigners({
      name: d.name,
      handle: d.handle,
      role: d.role,
      location: d.location,
      since: d.since,
      portrait_url: pictures ? sample(d.portrait) : null,
      bio: d.bio,
      rank: i * 10,
      is_published: true,
    })
    designerIds.set(d.handle, made.id)
  }

  const hexOf = new Map(COLOURS.map((c) => [c.name, c.hex]))
  const productIds = new Map<string, string>()
  for (const p of PRODUCTS) {
    const variants: FormVariant[] = []
    const mats = p.materials.length ? p.materials : [null]
    mats.forEach((material, mi) => {
      for (const colour of p.colours) {
        variants.push({
          colour,
          material,
          price: p.rupees + (mi > 0 ? p.premium_rupees ?? 0 : 0),
          usd: p.dollars + (mi > 0 ? p.premium_dollars ?? 0 : 0),
          stock: 8,
        })
      }
    })
    const colourImages: Record<string, string[]> = {}
    p.colours.forEach((c, i) => {
      colourImages[c] = pictures ? productImages(p.handle, c, i === 0).map(sample) : []
    })
    const form: ProductForm = {
      title: p.title,
      subtitle: p.subtitle,
      year: p.year,
      handle: p.handle,
      description: p.description,
      status: "published",
      material_text: p.material_text,
      assembly: p.assembly,
      care: p.care,
      lead_time: p.lead_time,
      make_days: p.make_days,
      faq: p.faq,
      seo_description: `${p.title} ${p.subtitle.toLowerCase()} by The Loom Project: ${p.material_text}`.slice(0, 300),
      length: p.length,
      width: p.width,
      height: p.height,
      weight: p.weight,
      collection_id: collections.find((c) => c.handle === p.collection)?.id ?? null,
      category_ids: [categories.find((c) => c.name === p.category)!.id],
      materials: p.materials,
      colours: p.colours.map((name) => ({ name, hex: hexOf.get(name) ?? "#cccccc" })),
      variants,
      images: [],
      colour_images: colourImages,
    }
    const id = await saveForm(container, null, form, { canChangePrices: true, canDelete: true })
    productIds.set(p.handle, id)
    await setProductStudioWorkflow(container).run({ input: { product_id: id, designer_id: designerIds.get(p.designer) ?? null } })
  }
  // Mark the samples so they are easy to find and remove later (Products → filter by tag).
  const productModule = container.resolve(Modules.PRODUCT)
  const [tag] = await productModule.createProductTags([{ value: "sample" }])
  await productModule.updateProducts({ id: [...productIds.values()] }, { tag_ids: [tag.id] })

  for (const [i, e] of EXHIBITIONS.entries()) {
    const made = await studio.createExhibitions({
      title: e.title,
      handle: e.handle,
      venue: e.venue,
      city: e.city || null,
      year: e.year,
      cover_url: pictures ? sample(e.cover) : null,
      images: (pictures ? e.images.map((f) => ({ url: sample(f), caption: `${e.title}, ${e.year}` })) : []) as never,
      body: e.body,
      rank: i * 10,
      is_published: true,
    })
    for (const handle of e.products) {
      const productId = productIds.get(handle)
      if (!productId) continue
      const { data } = await query.graph({ entity: "product", fields: ["exhibitions.id"], filters: { id: productId } })
      const current = (((data[0] as { exhibitions?: ({ id: string } | null)[] })?.exhibitions ?? []).filter(Boolean) as { id: string }[]).map((x) => x.id)
      await setProductStudioWorkflow(container).run({ input: { product_id: productId, exhibition_ids: [...current, made.id] } })
    }
  }

  await studio.createChapters(
    CHAPTERS.map((c, i) => ({
      title: c.title,
      handle: c.handle,
      eyebrow: c.eyebrow,
      body: c.body,
      images: (pictures ? c.images.map((im) => ({ url: sample(im.file), caption: im.caption })) : []) as never,
      rank: i * 10,
      is_published: true,
    }))
  )

  const day = 86_400_000
  await news.createNewsArticles(
    NEWS.map((n) => ({
      title: n.title,
      handle: n.handle,
      excerpt: n.excerpt,
      body_html: n.body_html,
      cover_url: pictures ? sample(n.cover) : null,
      topic: n.topic,
      author: "The Loom Project",
      featured: n.days_ago === Math.min(...NEWS.map((x) => x.days_ago)),
      status: "published" as const,
      published_at: new Date(Date.now() - n.days_ago * day),
    }))
  )

  logger.info("Adding site content...")

  await content.createContentBlocks([
    { section: "intro", title: "Woven furniture, made by hand.", body: "Chairs, daybeds, lamps and rugs wound in cotton cord over solid wood frames, one piece at a time." },
    {
      section: "newsletter",
      title: "News from the workshop",
      body: "New pieces, exhibitions and stories from the makers, a few times a year. No spam.",
      link_label: "Subscribe",
    },
  ])

  await content.createSettings([{ key: SITE_NAVIGATION_KEY, value: DEFAULT_SITE_NAVIGATION as unknown as Record<string, unknown> }])

  await content.createPages([
    {
      handle: "delivery",
      title: "Delivery",
      rank: 0,
      body: `## In India

Delivery is free on every order, anywhere we deliver in India. Pieces made to order leave the workshop when they are ready (the time is shown on each product), and you get a tracking link by email as soon as your order is on its way.

## Abroad

We ship to many countries around the world at a flat rate shown at checkout. Import duties and taxes of your country are paid on delivery.

*This page is a draft. Edit it in the admin under Website → Help pages.*`,
    },
    {
      handle: "returns-and-warranty",
      title: "Returns & warranty",
      rank: 1,
      body: `## Returns

Write your returns policy here: how many days customers have, what condition items must be in, which pieces (such as made-to-order ones) can't be returned, and how to start a return.

## Warranty

Write your warranty here: how long the frames and the weaving are covered, and the re-weaving service.

*This page is a draft. Edit it in the admin under Website → Help pages.*`,
    },
    {
      handle: "care",
      title: "Care",
      rank: 2,
      body: `## Cord and rope

Brush off dust with a soft brush or vacuum on low. Blot spills straight away with a damp cloth; don't rub. Keep woven pieces out of strong, direct sun so the colour stays deep. Indoors only.

## Wood

Wipe with a dry, soft cloth. Once or twice a year, a little furniture wax keeps solid wood from drying out.

## Cane

Dust with a soft, dry brush. Cane likes a little humidity: keep it away from heaters.

*This page is a draft. Edit it in the admin under Website → Help pages.*`,
    },
    {
      handle: "faqs",
      title: "FAQs",
      rank: 3,
      body: `## Is delivery free?

Yes, delivery is free on every order in India.

## Can I pay cash on delivery?

Yes, in India, wherever our delivery partner offers it. You will see it at checkout.

## Do you ship abroad?

Yes. Switch "Ship to" in the menu to your country to see prices in US dollars.

## Can a worn seat be re-woven?

Yes. Write to us and we will re-weave it at the workshop.

*Add more questions in the admin under Website → Help pages.*`,
    },
    {
      handle: "privacy",
      title: "Privacy",
      rank: 4,
      body: `Write your privacy policy here. It should explain what personal information you collect (name, address, phone, email), why, who you share it with (payment and delivery partners) and how customers can contact you about it.

*This page is a draft. Have it reviewed before launch.*`,
    },
    {
      handle: "terms",
      title: "Terms",
      rank: 5,
      body: `Write your terms and conditions here.

*This page is a draft. Have it reviewed before launch.*`,
    },
    {
      handle: "contact",
      title: "Contact",
      rank: 6,
      body: `We would love to hear from you.

**Email:** [${SUPPORT_EMAIL}](mailto:${SUPPORT_EMAIL})

*Update the contact details in the admin under Website → Contact page.*`,
    },
  ])

  logger.info("Finished setting up The Loom Project store.")
}
