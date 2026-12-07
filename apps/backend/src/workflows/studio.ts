import { ContainerRegistrationKeys, MedusaError, Modules } from "@medusajs/framework/utils"
import {
  createStep,
  createWorkflow,
  StepResponse,
  WorkflowResponse,
} from "@medusajs/framework/workflows-sdk"
import { STUDIO_MODULE } from "../modules/studio"
import type StudioModuleService from "../modules/studio/service"

// Designers, exhibitions and History chapters: create, update and delete with automatic
// rollback, plus which designer and exhibitions a product belongs to.

export type StudioImage = { url: string; caption?: string | null }

export type DesignerInput = {
  name?: string
  handle?: string
  role?: string | null
  location?: string | null
  since?: string | null
  portrait_url?: string | null
  bio?: string
  website_url?: string | null
  instagram_url?: string | null
  rank?: number
  is_published?: boolean
}

export type ExhibitionInput = {
  title?: string
  handle?: string
  venue?: string | null
  city?: string | null
  country?: string | null
  year?: number | null
  starts_on?: string | Date | null
  ends_on?: string | Date | null
  cover_url?: string | null
  images?: StudioImage[] | null
  body?: string
  rank?: number
  is_published?: boolean
}

export type ChapterInput = {
  title?: string
  handle?: string
  eyebrow?: string | null
  body?: string
  images?: StudioImage[] | null
  rank?: number
  is_published?: boolean
}

export const slugify = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^\w\s-]/g, "")
    .trim()
    .replace(/[\s_]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 120)

// A handle from the given one, or from the name/title when it is empty.
const withHandle = <T extends { handle?: string }>(data: T, from: string | undefined): T => {
  const handle = slugify(data.handle?.trim() || from || "")
  return handle ? { ...data, handle } : data
}

// Pictures: only real addresses, captions trimmed, at most 40.
const cleanImages = (images: StudioImage[] | null | undefined) =>
  images === undefined
    ? undefined
    : (images ?? [])
        .filter((i) => i && typeof i.url === "string" && i.url.trim())
        .slice(0, 40)
        .map((i) => ({ url: i.url.trim(), caption: i.caption?.trim() || null }))

type Kind = "designer" | "exhibition" | "chapter"
type Service = StudioModuleService & Record<string, (...args: any[]) => Promise<any>>

const NAMES: Record<Kind, { create: string; update: string; softDelete: string; restore: string; retrieve: string; list: string }> = {
  designer: {
    create: "createDesigners",
    update: "updateDesigners",
    softDelete: "softDeleteDesigners",
    restore: "restoreDesigners",
    retrieve: "retrieveDesigner",
    list: "listDesigners",
  },
  exhibition: {
    create: "createExhibitions",
    update: "updateExhibitions",
    softDelete: "softDeleteExhibitions",
    restore: "restoreExhibitions",
    retrieve: "retrieveExhibition",
    list: "listExhibitions",
  },
  chapter: {
    create: "createChapters",
    update: "updateChapters",
    softDelete: "softDeleteChapters",
    restore: "restoreChapters",
    retrieve: "retrieveChapter",
    list: "listChapters",
  },
}

const prepare = (kind: Kind, data: Record<string, any>): Record<string, any> => {
  const label = kind === "designer" ? data.name : data.title
  const out: Record<string, any> = typeof label === "string" || typeof data.handle === "string" ? withHandle(data, label) : { ...data }
  if ("images" in out) out.images = cleanImages(out.images)
  for (const k of ["starts_on", "ends_on"]) {
    if (typeof out[k] === "string") out[k] = out[k] ? new Date(out[k]) : null
  }
  return out
}

// Two items of the same kind can't share an address on the website.
const assertFreeHandle = async (service: Service, kind: Kind, handle: string | undefined, id?: string) => {
  if (!handle) return
  const [other] = await service[NAMES[kind].list]({ handle }, { select: ["id"] })
  if (other && other.id !== id) {
    throw new MedusaError(MedusaError.Types.DUPLICATE_ERROR, `Another ${kind} already uses the address "${handle}". Change the name or the address.`)
  }
}

const createStudioItemStep = createStep(
  "create-studio-item",
  async (input: { kind: Kind; data: Record<string, any> }, { container }) => {
    const service = container.resolve<Service>(STUDIO_MODULE)
    const data = prepare(input.kind, input.data)
    await assertFreeHandle(service, input.kind, data.handle)
    const item = await service[NAMES[input.kind].create](data)
    return new StepResponse(item, { kind: input.kind, id: item.id as string })
  },
  async (comp, { container }) => {
    if (!comp) return
    const service = container.resolve<Service>(STUDIO_MODULE)
    await service[NAMES[comp.kind].softDelete](comp.id)
  }
)

const updateStudioItemStep = createStep(
  "update-studio-item",
  async (input: { kind: Kind; id: string; data: Record<string, any> }, { container }) => {
    const service = container.resolve<Service>(STUDIO_MODULE)
    const previous = await service[NAMES[input.kind].retrieve](input.id)
    const data = prepare(input.kind, input.data)
    await assertFreeHandle(service, input.kind, data.handle, input.id)
    const item = await service[NAMES[input.kind].update]({ id: input.id, ...data })
    return new StepResponse(item, { kind: input.kind, previous })
  },
  async (comp, { container }) => {
    if (!comp) return
    const service = container.resolve<Service>(STUDIO_MODULE)
    const { created_at, updated_at, deleted_at, ...data } = comp.previous
    await service[NAMES[comp.kind].update](data)
  }
)

const deleteStudioItemStep = createStep(
  "delete-studio-item",
  async (input: { kind: Kind; id: string }, { container }) => {
    const service = container.resolve<Service>(STUDIO_MODULE)
    await service[NAMES[input.kind].softDelete](input.id)
    return new StepResponse({ id: input.id }, input)
  },
  async (comp, { container }) => {
    if (!comp) return
    const service = container.resolve<Service>(STUDIO_MODULE)
    await service[NAMES[comp.kind].restore](comp.id)
  }
)

export const createStudioItemWorkflow = createWorkflow("create-studio-item", (input: { kind: Kind; data: Record<string, any> }) => {
  return new WorkflowResponse(createStudioItemStep(input))
})

export const updateStudioItemWorkflow = createWorkflow("update-studio-item", (input: { kind: Kind; id: string; data: Record<string, any> }) => {
  return new WorkflowResponse(updateStudioItemStep(input))
})

export const deleteStudioItemWorkflow = createWorkflow("delete-studio-item", (input: { kind: Kind; id: string }) => {
  return new WorkflowResponse(deleteStudioItemStep(input))
})

// ---------------------------------------------------------------- a product's designer and exhibitions

export type ProductStudioInput = {
  product_id: string
  // undefined: leave as it is; null: no designer.
  designer_id?: string | null
  exhibition_ids?: string[]
}

type ProductStudioState = { designer_id: string | null; exhibition_ids: string[] }

const readProductStudio = async (container: any, productId: string): Promise<ProductStudioState> => {
  const query = container.resolve(ContainerRegistrationKeys.QUERY)
  const { data } = await query.graph({
    entity: "product",
    fields: ["id", "designer.id", "exhibitions.id"],
    filters: { id: productId },
  })
  const row = (data[0] ?? {}) as { designer?: { id: string } | null; exhibitions?: ({ id: string } | null)[] | null }
  return {
    designer_id: row.designer?.id ?? null,
    exhibition_ids: (row.exhibitions ?? []).filter((e): e is { id: string } => !!e).map((e) => e.id),
  }
}

const applyProductStudio = async (container: any, productId: string, from: ProductStudioState, to: ProductStudioState) => {
  const link = container.resolve(ContainerRegistrationKeys.LINK)
  const product = { [Modules.PRODUCT]: { product_id: productId } }
  if (from.designer_id !== to.designer_id) {
    if (from.designer_id) await link.dismiss({ ...product, [STUDIO_MODULE]: { designer_id: from.designer_id } })
    if (to.designer_id) await link.create({ ...product, [STUDIO_MODULE]: { designer_id: to.designer_id } })
  }
  const gone = from.exhibition_ids.filter((id) => !to.exhibition_ids.includes(id))
  const added = to.exhibition_ids.filter((id) => !from.exhibition_ids.includes(id))
  if (gone.length) await link.dismiss(gone.map((id) => ({ ...product, [STUDIO_MODULE]: { exhibition_id: id } })))
  if (added.length) await link.create(added.map((id) => ({ ...product, [STUDIO_MODULE]: { exhibition_id: id } })))
}

const setProductStudioStep = createStep(
  "set-product-studio",
  async (input: ProductStudioInput, { container }) => {
    const before = await readProductStudio(container, input.product_id)
    const after: ProductStudioState = {
      designer_id: input.designer_id === undefined ? before.designer_id : input.designer_id,
      exhibition_ids: input.exhibition_ids === undefined ? before.exhibition_ids : [...new Set(input.exhibition_ids)],
    }
    await applyProductStudio(container, input.product_id, before, after)
    return new StepResponse(after, { product_id: input.product_id, before, after })
  },
  async (comp, { container }) => {
    if (!comp) return
    await applyProductStudio(container, comp.product_id, comp.after, comp.before)
  }
)

export const setProductStudioWorkflow = createWorkflow("set-product-studio", (input: ProductStudioInput) => {
  return new WorkflowResponse(setProductStudioStep(input))
})
