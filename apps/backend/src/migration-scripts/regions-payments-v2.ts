import { MedusaContainer } from "@medusajs/framework"
import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { updateRegionsWorkflow } from "@medusajs/medusa/core-flows"

/**
 * PayU charges in rupees only, so regions priced in another currency (International, in US
 * dollars) stop offering it: they pay through Razorpay. Runs once; India is left as it is.
 */
export default async function regions_payments_v2({ container }: { container: MedusaContainer }) {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
  const query = container.resolve(ContainerRegistrationKeys.QUERY)
  // Payment providers are linked to regions (a module link), so they come through Query.
  const { data: regions } = await query.graph({ entity: "region", fields: ["id", "name", "currency_code", "payment_providers.id"] })
  for (const region of regions) {
    if (region.currency_code === "inr") continue
    const current = ((region.payment_providers ?? []) as ({ id: string } | null)[]).flatMap((p) => (p ? [p.id] : []))
    if (!current.includes("pp_payu_payu")) continue
    const next = current.filter((id) => id !== "pp_payu_payu")
    await updateRegionsWorkflow(container).run({ input: { selector: { id: region.id }, update: { payment_providers: next } } })
    logger.info(`Payments: ${region.name} takes ${next.join(", ") || "nothing yet"}`)
  }
}
