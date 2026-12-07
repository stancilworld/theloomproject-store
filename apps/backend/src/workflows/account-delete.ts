import { ContainerRegistrationKeys } from "@medusajs/framework/utils"
import { createStep, createWorkflow, StepResponse, WorkflowResponse } from "@medusajs/framework/workflows-sdk"
import { AUTOMATION_MODULE } from "../modules/automation"
import type AutomationModuleService from "../modules/automation/service"
import { NEWSLETTER_MODULE } from "../modules/newsletter"
import type NewsletterModuleService from "../modules/newsletter/service"
import { REVIEW_MODULE } from "../modules/review"
import type ReviewModuleService from "../modules/review/service"

// Deleting an account (api/store/account/delete): the shop's own data about the customer.
// Each part on its own, so one failing doesn't stop the rest (logged for staff). Not undoable:
// the customer asked for it to be gone.

export type EraseAccountInput = { customer_id: string; email: string | null }

export const eraseAccountDataStep = createStep("erase-account-data", async ({ customer_id: id, email }: EraseAccountInput, { container: c }) => {
  const logger = c.resolve(ContainerRegistrationKeys.LOGGER)
  const failed: string[] = []
  const step = async (name: string, fn: () => Promise<unknown>) => {
    try {
      await fn()
    } catch (e) {
      failed.push(name)
      logger.error(`account delete ${id}: ${name}: ${(e as Error).message}`)
    }
  }
  const req = { scope: c }
  await step("reviews", async () => {
    const reviews: ReviewModuleService = req.scope.resolve(REVIEW_MODULE)
    const mine = await reviews.listReviews({ customer_id: id }, { select: ["id"], take: 10_000 })
    if (mine.length) await reviews.deleteReviews(mine.map((r) => r.id))
  })


  await step("referral", async () => {
    const auto: AutomationModuleService = req.scope.resolve(AUTOMATION_MODULE)
    const refs = await auto.listReferrals({ customer_id: id }, { select: ["id"] })
    if (refs.length) await auto.deleteReferrals(refs.map((r) => r.id))
  })
  await step("stock alerts", async () => {
    if (!email) return
    const auto: AutomationModuleService = req.scope.resolve(AUTOMATION_MODULE)
    const alerts = await auto.listStockAlerts({ email }, { select: ["id"], take: 10_000 })
    if (alerts.length) await auto.deleteStockAlerts(alerts.map((r) => r.id))
  })


  await step("newsletter", async () => {
    if (!email) return
    const n: NewsletterModuleService = req.scope.resolve(NEWSLETTER_MODULE)
    const subs = await n.listSubscribers({ email }, { select: ["id"] })
    if (subs.length) await n.deleteSubscribers(subs.map((r) => r.id))
  })

  return new StepResponse({ failed })
})

export const eraseAccountDataWorkflow = createWorkflow("erase-account-data", (input: EraseAccountInput) => {
  const result = eraseAccountDataStep(input)
  return new WorkflowResponse(result)
})
