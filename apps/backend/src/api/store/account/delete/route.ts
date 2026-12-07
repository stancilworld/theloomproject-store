import type { AuthenticatedMedusaRequest, MedusaResponse } from "@medusajs/framework/http"
import { ContainerRegistrationKeys, Modules } from "@medusajs/framework/utils"
import { removeCustomerAccountWorkflow } from "@medusajs/core-flows"
import { eraseAccountDataWorkflow } from "../../../../workflows/account-delete"

// POST /store/account/delete { confirm: "DELETE" }: deletes the signed-in customer's account.
// Gone: the sign-in, the customer record and addresses, reviews, newsletter and saved stock
// alerts. Orders stay with the order itself (tax law: invoices are kept for 8 years) but are no
// longer tied to an account. Described on /help/delete-account.
export const POST = async (req: AuthenticatedMedusaRequest<{ confirm?: unknown }>, res: MedusaResponse) => {
  if (req.body?.confirm !== "DELETE") return res.status(400).json({ ok: false, error: "confirm" })
  const id = req.auth_context.actor_id
  const logger = req.scope.resolve(ContainerRegistrationKeys.LOGGER)
  const customer = await req.scope.resolve(Modules.CUSTOMER).retrieveCustomer(id).catch(() => null)
  if (!customer) return res.status(404).json({ ok: false, error: "not-found" })
  const email = customer.email

  // Each part on its own: one failing doesn't stop the rest (logged for staff).
  const step = async (name: string, fn: () => Promise<unknown>) => {
    try {
      await fn()
    } catch (e) {
      logger.error(`account delete ${id}: ${name}: ${(e as Error).message}`)
    }
  }

  // The shop's data: reviews, referral, stock alerts, newsletter.
  await step("shop data", () => eraseAccountDataWorkflow(req.scope).run({ input: { customer_id: id, email: email ?? null } }))

  // Last: the customer and their sign-in (Medusa removes the customer, addresses and the login).
  try {
    await removeCustomerAccountWorkflow(req.scope).run({ input: { customerId: id } })
  } catch (e) {
    logger.error(`account delete ${id}: customer: ${(e as Error).message}`)
    return res.status(500).json({ ok: false, error: "failed" })
  }
  logger.info(`account deleted: ${id}`)
  res.json({ ok: true })
}
