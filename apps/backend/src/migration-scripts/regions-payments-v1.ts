import { MedusaContainer } from "@medusajs/framework"
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils"
import { updateRegionsWorkflow } from "@medusajs/medusa/core-flows"

/**
 * Ways to pay per region, once the payment providers are registered (on a fresh install they
 * appear a moment after the first setup, so the setup script can't always link them):
 * - India (rupees): Cash on Delivery (Medusa's system provider), Razorpay and PayU.
 * - Any other region: Razorpay and PayU only (no Cash on Delivery abroad).
 * Online methods only show at checkout once their keys are saved in the admin. Runs once and
 * only adds what's missing.
 */
export default async function regions_payments_v1({ container }: { container: MedusaContainer }) {
  const logger = container.resolve(ContainerRegistrationKeys.LOGGER)
  const regions = container.resolve(Modules.REGION)
  const payments = container.resolve(Modules.PAYMENT)
  const known = new Set((await payments.listPaymentProviders({}, { select: ["id"] })).map((p) => p.id))
  // On a brand-new database the providers may not be registered yet: link them anyway (they
  // are registered when the server starts).
  const want = (ids: string[]) => ids.filter((id) => !known.size || known.has(id))
  for (const region of await regions.listRegions({}, { relations: ["payment_providers"] } as never)) {
    const current = ((region as unknown as { payment_providers?: { id: string }[] }).payment_providers ?? []).map((p) => p.id)
    const wanted =
      region.currency_code === "inr"
        ? want(["pp_system_default", "pp_razorpay_razorpay", "pp_payu_payu"])
        : want(["pp_razorpay_razorpay", "pp_payu_payu"])
    const next = [...new Set([...current.filter((id) => region.currency_code === "inr" || id !== "pp_system_default"), ...wanted])]
    if (next.length !== current.length || next.some((id) => !current.includes(id))) {
      await updateRegionsWorkflow(container).run({ input: { selector: { id: region.id }, update: { payment_providers: next } } })
      logger.info(`Payments: ${region.name} takes ${next.join(", ")}`)
    }
  }
}
