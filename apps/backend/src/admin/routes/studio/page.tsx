import { defineRouteConfig } from "@medusajs/admin-sdk"
import { ArrowDownMini, ArrowUpMini, ArrowUpRightOnBox, Plus, Trash, Users } from "@medusajs/icons"
import { Badge, Button, Container, Drawer, Heading, Input, Label, Switch, Table, Tabs, Text, Textarea, toast, usePrompt } from "@medusajs/ui"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { type ReactNode, useRef, useState } from "react"
import { ImageField } from "../../lib/image-field"
import { sdk } from "../../lib/sdk"
import { useStoreUrl } from "../../lib/site"
import { isConvertedPicture, PICTURE_ACCEPT, uploadImage } from "../../lib/upload"

// Studio: the Designers and Exhibitions pages and the History chapters. Which products belong
// to a designer or exhibition is set on each product's page (the "Designer & exhibitions" box).

type Img = { url: string; caption?: string | null }
type Designer = {
  id: string
  name: string
  handle: string
  role: string | null
  location: string | null
  since: string | null
  portrait_url: string | null
  bio: string
  website_url: string | null
  instagram_url: string | null
  rank: number
  is_published: boolean
  product_count?: number
}
type Exhibition = {
  id: string
  title: string
  handle: string
  venue: string | null
  city: string | null
  country: string | null
  year: number | null
  starts_on: string | null
  ends_on: string | null
  cover_url: string | null
  images: Img[] | null
  body: string
  rank: number
  is_published: boolean
  product_count?: number
}
type Chapter = { id: string; title: string; handle: string; eyebrow: string | null; body: string; images: Img[] | null; rank: number; is_published: boolean }

type Kind = "designers" | "exhibitions" | "chapters"

const FORMAT_HINT = "Blank line: new paragraph. ## Heading, - list item, **bold**, *italic*, [link text](https://…)."

const slug = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^\w\s-]/g, "")
    .trim()
    .replace(/[\s_]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "")

const Field = ({ label, hint, children, htmlFor }: { label: string; hint?: string; children: ReactNode; htmlFor?: string }) => (
  <div className="flex flex-col gap-y-1.5">
    <Label htmlFor={htmlFor} size="small" weight="plus">
      {label}
    </Label>
    {hint && (
      <Text size="xsmall" className="-mt-1 text-ui-fg-subtle">
        {hint}
      </Text>
    )}
    {children}
  </div>
)

const useList = <T,>(kind: Kind) =>
  useQuery({ queryKey: ["studio", kind], queryFn: () => sdk.client.fetch<Record<string, T[]>>(`/admin/${kind}`).then((r) => r[kind] as T[]) })

// Pictures with captions: upload several, reorder, caption, remove.
function Gallery({ value, onChange }: { value: Img[]; onChange: (v: Img[]) => void }) {
  const input = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)
  const add = async (files: FileList | null) => {
    if (!files?.length) return
    setBusy(true)
    const added: Img[] = []
    for (const f of [...files].filter((x) => x.type.startsWith("image/") || isConvertedPicture(x))) {
      try {
        added.push({ url: await uploadImage(f), caption: "" })
      } catch (e) {
        toast.error(`Couldn't upload ${f.name}`, { description: (e as Error).message })
      }
    }
    onChange([...value, ...added])
    setBusy(false)
    if (input.current) input.current.value = ""
  }
  const move = (i: number, d: number) => {
    const next = [...value]
    const j = i + d
    if (j < 0 || j >= next.length) return
    ;[next[i], next[j]] = [next[j], next[i]]
    onChange(next)
  }
  return (
    <div className="flex flex-col gap-y-2">
      {value.length === 0 && (
        <Text size="small" className="text-ui-fg-subtle">
          No pictures yet. Landscape pictures about 1600 × 1000 px work best.
        </Text>
      )}
      {value.map((img, i) => (
        <div key={`${img.url}-${i}`} className="flex items-center gap-x-3 rounded-lg border border-ui-border-base p-2">
          <img src={img.url} alt="" className="h-14 w-20 shrink-0 rounded object-cover bg-ui-bg-subtle" />
          <Input
            size="small"
            placeholder="Caption (optional), e.g. Open Studio Days, 2026"
            value={img.caption ?? ""}
            onChange={(e) => onChange(value.map((x, k) => (k === i ? { ...x, caption: e.target.value } : x)))}
          />
          <div className="flex shrink-0 items-center">
            <Button type="button" size="small" variant="transparent" aria-label="Move up" disabled={i === 0} onClick={() => move(i, -1)}>
              <ArrowUpMini />
            </Button>
            <Button type="button" size="small" variant="transparent" aria-label="Move down" disabled={i === value.length - 1} onClick={() => move(i, 1)}>
              <ArrowDownMini />
            </Button>
            <Button type="button" size="small" variant="transparent" aria-label="Remove picture" onClick={() => onChange(value.filter((_, k) => k !== i))}>
              <Trash />
            </Button>
          </div>
        </div>
      ))}
      <div>
        <Button type="button" size="small" variant="secondary" isLoading={busy} onClick={() => input.current?.click()}>
          Add pictures
        </Button>
        <input ref={input} type="file" multiple accept={PICTURE_ACCEPT} className="hidden" onChange={(e) => add(e.target.files)} />
      </div>
    </div>
  )
}

function Published({ value, onChange }: { value: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="flex items-center gap-x-2">
      <Switch id="st-pub" checked={value} onCheckedChange={onChange} />
      <Label htmlFor="st-pub" size="small">
        {value ? "Shown on the website" : "Hidden from the website"}
      </Label>
    </div>
  )
}

// One editor drawer for all three kinds; `draft` is the item being edited (no id: new).
function Editor({ kind, draft, onClose }: { kind: Kind; draft: Record<string, any>; onClose: () => void }) {
  const qc = useQueryClient()
  const [f, setF] = useState<Record<string, any>>(draft)
  const [handleTouched, setHandleTouched] = useState(!!draft.id)
  const set = (k: string, v: unknown) => setF((x) => ({ ...x, [k]: v }))
  const nameKey = kind === "designers" ? "name" : "title"
  const save = useMutation({
    mutationFn: () => {
      const body: Record<string, any> = { ...f }
      for (const k of ["id", "created_at", "updated_at", "deleted_at", "product_count"]) delete body[k]
      for (const k of Object.keys(body)) if (body[k] === "") body[k] = k === "body" || k === "bio" || k === "handle" ? "" : null
      if (kind === "exhibitions") {
        for (const k of ["starts_on", "ends_on"]) body[k] = body[k] ? new Date(`${String(body[k]).slice(0, 10)}T00:00:00Z`).toISOString() : null
        body.year = body.year ? Number(body.year) : null
      }
      body.rank = Number(body.rank) || 0
      return sdk.client.fetch(`/admin/${kind}${draft.id ? `/${draft.id}` : ""}`, { method: "POST", body })
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["studio"] })
      toast.success("Saved. It shows on the website within a minute.")
      onClose()
    },
    onError: (e: Error) => toast.error("Couldn't save", { description: e.message }),
  })
  const label = kind === "designers" ? "designer" : kind === "exhibitions" ? "exhibition" : "chapter"
  return (
    <Drawer open onOpenChange={(o) => !o && onClose()}>
      <Drawer.Content className="max-w-[640px]">
        <Drawer.Header>
          <Drawer.Title>{draft.id ? `Edit ${label}` : `New ${label}`}</Drawer.Title>
        </Drawer.Header>
        <Drawer.Body className="flex flex-col gap-y-5 overflow-y-auto">
          <Field label={kind === "designers" ? "Name" : "Title"} htmlFor="st-name">
            <Input
              id="st-name"
              value={f[nameKey] ?? ""}
              onChange={(e) => {
                set(nameKey, e.target.value)
                if (!handleTouched) set("handle", slug(e.target.value))
              }}
            />
          </Field>
          <Field label="Web address" hint={`theloomproject.in/${kind === "chapters" ? "history" : kind}/${f.handle || "…"}`} htmlFor="st-handle">
            <Input
              id="st-handle"
              value={f.handle ?? ""}
              onChange={(e) => {
                setHandleTouched(true)
                set("handle", slug(e.target.value))
              }}
            />
          </Field>

          {kind === "designers" && (
            <>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                <Field label="Role" htmlFor="st-role" hint="e.g. Designer, Weaver">
                  <Input id="st-role" value={f.role ?? ""} onChange={(e) => set("role", e.target.value)} />
                </Field>
                <Field label="Based in" htmlFor="st-loc" hint="e.g. Jaipur, India">
                  <Input id="st-loc" value={f.location ?? ""} onChange={(e) => set("location", e.target.value)} />
                </Field>
                <Field label="Since" htmlFor="st-since" hint="e.g. 2019">
                  <Input id="st-since" value={f.since ?? ""} onChange={(e) => set("since", e.target.value)} />
                </Field>
              </div>
              <ImageField
                label="Portrait"
                value={f.portrait_url ?? null}
                onChange={(u) => set("portrait_url", u)}
                allowVideo={false}
                recommended={{ width: 1000, height: 1000, note: "Square; shown in black and white on the Designers page" }}
              />
              <Field label="Biography" hint={FORMAT_HINT} htmlFor="st-bio">
                <Textarea id="st-bio" rows={8} value={f.bio ?? ""} onChange={(e) => set("bio", e.target.value)} />
              </Field>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <Field label="Website" htmlFor="st-web">
                  <Input id="st-web" placeholder="https://" value={f.website_url ?? ""} onChange={(e) => set("website_url", e.target.value)} />
                </Field>
                <Field label="Instagram" htmlFor="st-ig">
                  <Input id="st-ig" placeholder="https://instagram.com/…" value={f.instagram_url ?? ""} onChange={(e) => set("instagram_url", e.target.value)} />
                </Field>
              </div>
            </>
          )}

          {kind === "exhibitions" && (
            <>
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                <Field label="Venue" htmlFor="st-venue">
                  <Input id="st-venue" value={f.venue ?? ""} onChange={(e) => set("venue", e.target.value)} />
                </Field>
                <Field label="City" htmlFor="st-city">
                  <Input id="st-city" value={f.city ?? ""} onChange={(e) => set("city", e.target.value)} />
                </Field>
                <Field label="Country" htmlFor="st-country">
                  <Input id="st-country" value={f.country ?? ""} onChange={(e) => set("country", e.target.value)} />
                </Field>
                <Field label="Year" htmlFor="st-year">
                  <Input id="st-year" inputMode="numeric" value={f.year ?? ""} onChange={(e) => set("year", e.target.value.replace(/\D/g, "").slice(0, 4))} />
                </Field>
                <Field label="Opens" htmlFor="st-start">
                  <Input id="st-start" type="date" value={(f.starts_on ?? "").slice(0, 10)} onChange={(e) => set("starts_on", e.target.value)} />
                </Field>
                <Field label="Closes" htmlFor="st-end">
                  <Input id="st-end" type="date" value={(f.ends_on ?? "").slice(0, 10)} onChange={(e) => set("ends_on", e.target.value)} />
                </Field>
              </div>
              <ImageField
                label="Cover picture"
                value={f.cover_url ?? null}
                onChange={(u) => set("cover_url", u)}
                allowVideo={false}
                recommended={{ width: 1000, height: 1000, note: "Square crop on the Exhibitions grid" }}
              />
              <Field label="More pictures" hint="Shown in the slideshow on the exhibition's page.">
                <Gallery value={f.images ?? []} onChange={(v) => set("images", v)} />
              </Field>
              <Field label="About the exhibition" hint={FORMAT_HINT} htmlFor="st-body">
                <Textarea id="st-body" rows={7} value={f.body ?? ""} onChange={(e) => set("body", e.target.value)} />
              </Field>
            </>
          )}

          {kind === "chapters" && (
            <>
              <Field label="Small label" hint="Above the title, e.g. a year or “The makers”." htmlFor="st-eyebrow">
                <Input id="st-eyebrow" value={f.eyebrow ?? ""} onChange={(e) => set("eyebrow", e.target.value)} />
              </Field>
              <Field label="Text" hint={FORMAT_HINT} htmlFor="st-body">
                <Textarea id="st-body" rows={9} value={f.body ?? ""} onChange={(e) => set("body", e.target.value)} />
              </Field>
              <Field label="Pictures" hint="Shown large beside the text, one after another.">
                <Gallery value={f.images ?? []} onChange={(v) => set("images", v)} />
              </Field>
            </>
          )}

          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <Field label="Order" hint="Lower numbers come first." htmlFor="st-rank">
              <Input id="st-rank" inputMode="numeric" value={String(f.rank ?? 0)} onChange={(e) => set("rank", e.target.value.replace(/[^\d-]/g, ""))} />
            </Field>
            <Field label="Visibility">
              <Published value={f.is_published !== false} onChange={(v) => set("is_published", v)} />
            </Field>
          </div>
        </Drawer.Body>
        <Drawer.Footer>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button isLoading={save.isPending} disabled={!String(f[nameKey] ?? "").trim()} onClick={() => save.mutate()}>
            Save
          </Button>
        </Drawer.Footer>
      </Drawer.Content>
    </Drawer>
  )
}

function ListTab<T extends { id: string; handle: string; rank: number; is_published: boolean }>({
  kind,
  empty,
  blank,
  columns,
  path,
}: {
  kind: Kind
  empty: string
  blank: Record<string, any>
  columns: { title: string; cell: (row: T) => ReactNode }[]
  path: string
}) {
  const qc = useQueryClient()
  const prompt = usePrompt()
  const storeUrl = useStoreUrl()
  const { data, isLoading, error } = useList<T>(kind)
  const [editing, setEditing] = useState<Record<string, any> | null>(null)
  const remove = useMutation({
    mutationFn: (id: string) => sdk.client.fetch(`/admin/${kind}/${id}`, { method: "DELETE" }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["studio"] })
      toast.success("Deleted.")
    },
    onError: (e: Error) => toast.error("Couldn't delete", { description: e.message }),
  })
  return (
    <div className="flex flex-col gap-y-3 px-6 py-4">
      <div className="flex justify-end">
        <Button size="small" variant="secondary" onClick={() => setEditing({ ...blank, rank: (data?.length ?? 0) * 10 })}>
          <Plus />
          Add
        </Button>
      </div>
      {isLoading ? (
        <Text size="small">Loading…</Text>
      ) : error ? (
        <Text size="small">{(error as Error).message}</Text>
      ) : !data?.length ? (
        <Text size="small" className="text-ui-fg-subtle">
          {empty}
        </Text>
      ) : (
        <Table>
          <Table.Header>
            <Table.Row>
              {columns.map((c) => (
                <Table.HeaderCell key={c.title}>{c.title}</Table.HeaderCell>
              ))}
              <Table.HeaderCell>On website</Table.HeaderCell>
              <Table.HeaderCell />
            </Table.Row>
          </Table.Header>
          <Table.Body>
            {data.map((row) => (
              <Table.Row key={row.id} className="cursor-pointer" onClick={() => setEditing(row as Record<string, any>)}>
                {columns.map((c) => (
                  <Table.Cell key={c.title}>{c.cell(row)}</Table.Cell>
                ))}
                <Table.Cell>
                  <Badge size="2xsmall" color={row.is_published ? "green" : "grey"}>
                    {row.is_published ? "Shown" : "Hidden"}
                  </Badge>
                </Table.Cell>
                <Table.Cell onClick={(e) => e.stopPropagation()}>
                  <div className="flex justify-end gap-x-1">
                    {storeUrl && row.is_published && (
                      <Button size="small" variant="transparent" asChild>
                        <a href={`${storeUrl}${path}/${row.handle}`} target="_blank" rel="noreferrer" aria-label="View on website">
                          <ArrowUpRightOnBox />
                        </a>
                      </Button>
                    )}
                    <Button
                      size="small"
                      variant="transparent"
                      aria-label="Delete"
                      onClick={async () => {
                        const ok = await prompt({ title: "Delete?", description: "It disappears from the website. Products stay as they are.", confirmText: "Delete", cancelText: "Cancel" })
                        if (ok) remove.mutate(row.id)
                      }}
                    >
                      <Trash />
                    </Button>
                  </div>
                </Table.Cell>
              </Table.Row>
            ))}
          </Table.Body>
        </Table>
      )}
      {editing && <Editor kind={kind} draft={editing} onClose={() => setEditing(null)} />}
    </div>
  )
}

const muted = (s: string | null | undefined) => <span className="text-ui-fg-subtle">{s || "—"}</span>

const StudioPage = () => {
  const [tab, setTab] = useState("designers")
  return (
    <Container className="p-0">
      <div className="px-6 py-4">
        <Heading level="h1">Designers, exhibitions &amp; history</Heading>
        <Text size="small" className="text-ui-fg-subtle">
          The Designers, Exhibitions and History pages of the website. To link a product to a designer or an exhibition, open the product and use the
          “Designer &amp; exhibitions” box on the right.
        </Text>
      </div>
      <Tabs value={tab} onValueChange={setTab}>
        <Tabs.List className="border-b px-6">
          <Tabs.Trigger value="designers">Designers</Tabs.Trigger>
          <Tabs.Trigger value="exhibitions">Exhibitions</Tabs.Trigger>
          <Tabs.Trigger value="chapters">History</Tabs.Trigger>
        </Tabs.List>
        <Tabs.Content value="designers">
          <ListTab<Designer>
            kind="designers"
            path="/designers"
            empty="No designers yet. Add the people and studios behind your products."
            blank={{ name: "", handle: "", role: "", location: "", since: "", portrait_url: null, bio: "", website_url: "", instagram_url: "", is_published: true }}
            columns={[
              {
                title: "Designer",
                cell: (d) => (
                  <span className="flex items-center gap-x-3">
                    {d.portrait_url ? <img src={d.portrait_url} alt="" className="size-8 rounded object-cover grayscale" /> : <span className="size-8 rounded bg-ui-bg-subtle" />}
                    {d.name}
                  </span>
                ),
              },
              { title: "Role", cell: (d) => muted(d.role) },
              { title: "Products", cell: (d) => d.product_count ?? 0 },
            ]}
          />
        </Tabs.Content>
        <Tabs.Content value="exhibitions">
          <ListTab<Exhibition>
            kind="exhibitions"
            path="/exhibitions"
            empty="No exhibitions yet. Add shows, fairs and pop-ups your products took part in."
            blank={{ title: "", handle: "", venue: "", city: "", country: "", year: String(new Date().getFullYear()), starts_on: "", ends_on: "", cover_url: null, images: [], body: "", is_published: true }}
            columns={[
              {
                title: "Exhibition",
                cell: (e) => (
                  <span className="flex items-center gap-x-3">
                    {e.cover_url ? <img src={e.cover_url} alt="" className="size-8 rounded object-cover" /> : <span className="size-8 rounded bg-ui-bg-subtle" />}
                    {e.title}
                  </span>
                ),
              },
              { title: "Where", cell: (e) => muted([e.venue, e.city].filter(Boolean).join(", ")) },
              { title: "Year", cell: (e) => muted(e.year ? String(e.year) : null) },
              { title: "Products", cell: (e) => e.product_count ?? 0 },
            ]}
          />
        </Tabs.Content>
        <Tabs.Content value="chapters">
          <ListTab<Chapter>
            kind="chapters"
            path="/history"
            empty="No chapters yet. The History page tells your story one chapter at a time, each with its pictures."
            blank={{ title: "", handle: "", eyebrow: "", body: "", images: [], is_published: true }}
            columns={[
              { title: "Chapter", cell: (c) => c.title },
              { title: "Label", cell: (c) => muted(c.eyebrow) },
              { title: "Pictures", cell: (c) => c.images?.length ?? 0 },
            ]}
          />
        </Tabs.Content>
      </Tabs>
    </Container>
  )
}

export const config = defineRouteConfig({
  label: "Studio",
  icon: Users,
  rank: 3,
})

export default StudioPage
