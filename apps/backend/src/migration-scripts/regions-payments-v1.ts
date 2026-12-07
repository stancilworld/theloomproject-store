import { MedusaContainer } from "@medusajs/framework"
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils"
import { updateRegionsWorkflow } from "@medusajs/medusa/core-flows"

/**
 * Ways to pay per region, once the payment providers are registered (on a fresh install they
 * appear a moment after the first setup, so the setup script can't always link them):
 * - India (rupees): Cash on Delivery (Medusa's system provider), Razorpay and PayU.
 * - Any other region: Razorpay only (no Cash on Delivery abroad, and PayU takes rupees only).
 * Online methods only show at checkout once their keys are saved in the admin. Runs once and
 * only adds what's missing.
 */
export default async function regions_payments_v1({ container }: { container: MedusaContainer }) {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
  const query = container.resolve(ContainerRegistrationKeys.QUERY)
  const payments = container.resolve(Modules.PAYMENT)
  const known = new Set((await payments.listPaymentProviders({}, { select: ["id"] })).map((p) => p.id))
  // On a brand-new database the providers may not be registered yet: link them anyway (they
  // are registered when the server starts).
  const want = (ids: string[]) => ids.filter((id) => !known.size || known.has(id))
  // Payment providers are linked to regions (a module link), so they come through Query.
  const { data: regions } = await query.graph({ entity: "region", fields: ["id", "name", "currency_code", "payment_providers.id"] })
  for (const region of regions) {
    const current = ((region.payment_providers ?? []) as ({ id: string } | null)[]).flatMap((p) => (p ? [p.id] : []))
    const wanted =
      region.currency_code === "inr"
        ? want(["pp_system_default", "pp_razorpay_razorpay", "pp_payu_payu"])
        : want(["pp_razorpay_razorpay"])
    const keep = (id: string) => region.currency_code === "inr" || (id !== "pp_system_default" && id !== "pp_payu_payu")
    const next = [...new Set([...current.filter(keep), ...wanted])]
    if (next.length !== current.length || next.some((id) => !current.includes(id))) {
      await updateRegionsWorkflow(container).run({ input: { selector: { id: region.id }, update: { payment_providers: next } } })
      logger.info(`Payments: ${region.name} takes ${next.join(", ")}`)
    }
  }
}
