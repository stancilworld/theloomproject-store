import { defineWidgetConfig } from "@medusajs/admin-sdk"
import type { AdminProduct, DetailWidgetProps } from "@medusajs/framework/types"
import { Checkbox, Container, Heading, Label, Select, Text, toast } from "@medusajs/ui"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { Link } from "react-router-dom"
import { sdk } from "../lib/sdk"

const NONE = "none"

type Item = { id: string; name?: string; title?: string; year?: number | null }

// On a product's page: who designed it and which exhibitions showed it (website: the
// designer line on the product page, the Designers and Exhibitions pages).
const ProductStudioWidget = ({ data: product }: DetailWidgetProps<AdminProduct>) => {
  const qc = useQueryClient()
  const designers = useQuery({ queryKey: ["studio", "designers"], queryFn: () => sdk.client.fetch<{ designers: Item[] }>("/admin/designers") })
  const exhibitions = useQuery({ queryKey: ["studio", "exhibitions"], queryFn: () => sdk.client.fetch<{ exhibitions: Item[] }>("/admin/exhibitions") })
  const current = useQuery({
    queryKey: ["product-studio", product.id],
    queryFn: () => sdk.client.fetch<{ designer_id: string | null; exhibition_ids: string[] }>(`/admin/product-studio/${product.id}`),
  })
  const save = useMutation({
    mutationFn: (body: { designer_id?: string | null; exhibition_ids?: string[] }) =>
      sdk.client.fetch(`/admin/product-studio/${product.id}`, { method: "POST", body }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["product-studio", product.id] })
      qc.invalidateQueries({ queryKey: ["studio"] })
      toast.success("Saved")
    },
    onError: (e: Error) => toast.error("Couldn't save", { description: e.message }),
  })
  const chosen = new Set(current.data?.exhibition_ids ?? [])

  return (
    <Container className="flex flex-col gap-y-4 px-6 py-4">
      <div>
        <Heading level="h2">Designer &amp; exhibitions</Heading>
        <Text size="small" className="text-ui-fg-subtle">
          Shown on the product page and on the Designers and Exhibitions pages. Add new ones under{" "}
          <Link to="/studio" className="text-ui-fg-interactive hover:underline">
            Studio
          </Link>
          .
        </Text>
      </div>
      <div className="flex flex-col gap-y-1.5">
        <Label size="small" weight="plus">
          Designer
        </Label>
        <Select
          value={current.data?.designer_id ?? NONE}
          onValueChange={(v) => save.mutate({ designer_id: v === NONE ? null : v })}
          disabled={save.isPending || current.isLoading}
        >
          <Select.Trigger>
            <Select.Value placeholder="No designer" />
          </Select.Trigger>
          <Select.Content>
            <Select.Item value={NONE}>No designer</Select.Item>
            {(designers.data?.designers ?? []).map((d) => (
              <Select.Item key={d.id} value={d.id}>
                {d.name}
              </Select.Item>
            ))}
          </Select.Content>
        </Select>
      </div>
      <div className="flex flex-col gap-y-2">
        <Label size="small" weight="plus">
          Exhibitions
        </Label>
        {(exhibitions.data?.exhibitions ?? []).length === 0 && (
          <Text size="small" className="text-ui-fg-subtle">
            No exhibitions yet.
          </Text>
        )}
        {(exhibitions.data?.exhibitions ?? []).map((e) => (
          <div key={e.id} className="flex items-center gap-x-2">
            <Checkbox
              id={`ex-${e.id}`}
              checked={chosen.has(e.id)}
              disabled={save.isPending || current.isLoading}
              onCheckedChange={(on) => {
                const next = new Set(chosen)
                if (on) next.add(e.id)
                else next.delete(e.id)
                save.mutate({ exhibition_ids: [...next] })
              }}
            />
            <Label htmlFor={`ex-${e.id}`} size="small">
              {e.title}
              {e.year ? <span className="text-ui-fg-subtle"> · {e.year}</span> : null}
            </Label>
          </div>
        ))}
      </div>
    </Container>
  )
}

export const config = defineWidgetConfig({
  zone: "product.details.side.after",
})

export default ProductStudioWidget
