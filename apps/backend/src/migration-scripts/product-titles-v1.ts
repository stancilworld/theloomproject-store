import { MedusaContainer } from "@medusajs/framework"
import type { IProductModuleService } from "@medusajs/framework/types"
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils"

/**
 * Product names written all in capitals ("KURSI") become "Kursi": the pages set names in their
 * own style and expect them in ordinary case. Only names that are entirely capitals change,
 * so a name typed in the admin since ("Kursi", "Tala XL") stays as it is. Runs once.
 */
export default async function product_titles_v1({ container }: { container: MedusaContainer }) {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
  const products: IProductModuleService = container.resolve(Modules.PRODUCT)
  const all = await products.listProducts({}, { select: ["id", "title"], take: 5000 })
  const caps = all.filter((p) => p.title && /[A-Z]/.test(p.title) && p.title === p.title.toUpperCase())
  for (const p of caps) {
    const title = p.title.toLowerCase().replace(/(^|[\s\-'’(])(\p{L})/gu, (_, a: string, b: string) => a + b.toUpperCase())
    await products.updateProducts(p.id, { title })
  }
  if (caps.length) logger.info(`Product names: ${caps.length} changed from capitals to ordinary case`)
}
