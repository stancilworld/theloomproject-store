import { defineRouteConfig } from "@medusajs/admin-sdk"
import { Badge, Button, Container, Heading, Text, toast } from "@medusajs/ui"
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query"
import { useRef, useState } from "react"
import { sdk } from "../../../lib/sdk"
import { useStoreUrl } from "../../../lib/site"
import { uploadImage } from "../../../lib/upload"

// Website → Pictures & icons: swap the pictures and small icons around the site for your own
// picture, GIF, animated WebP, SVG or short video. Each spot keeps its size on the website, so
// any file fits (it's scaled to fit, never cropped). "Use default" puts the built-in one back.

type Slot = { key: string; group: string; label: string; default: string | null; kind: "art" | "icon" }
type Data = { slots: Slot[]; icons: Record<string, string> }

const ACCEPT = "image/png,image/jpeg,image/webp,image/svg+xml,image/avif,image/gif,video/mp4,video/webm"
const isVideo = (url: string) => /\.(mp4|webm|mov|m4v)(\?|#|$)/i.test(url)

const Preview = ({ url, size }: { url: string; size: number }) =>
  isVideo(url) ? (
    <video src={url} autoPlay muted loop playsInline style={{ width: size, height: size }} className="object-contain" />
  ) : (
    <img src={url} alt="" style={{ width: size, height: size }} className="object-contain" />
  )

function SlotCard({
  slot,
  current,
  storeUrl,
  saving,
  onSet,
}: {
  slot: Slot
  current: string | undefined
  storeUrl: string | null
  saving: boolean
  onSet: (url: string | null) => void
}) {
  const input = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)
  const icon = slot.kind === "icon"
  const site = (u: string | null | undefined) => (u && u.startsWith("/") ? (storeUrl ? `${storeUrl}${u}` : null) : (u ?? null))
  const shown = site(current) ?? site(slot.default)

  const pick = async (file?: File) => {
    if (!file) return
    setBusy(true)
    try {
      onSet(await uploadImage(file))
    } catch (e) {
      toast.error("Upload failed", { description: (e as Error).message })
    } finally {
      setBusy(false)
      if (input.current) input.current.value = ""
    }
  }

  return (
    <div className="flex items-center gap-3 rounded-lg border border-ui-border-base p-3">
      <div
        className={`grid shrink-0 place-items-center rounded-md ${icon ? "h-14 w-14 bg-[#1f2328] text-white" : "h-24 w-24 bg-ui-bg-subtle"}`}
        style={icon ? undefined : { backgroundImage: "repeating-conic-gradient(#0000000d 0 25%, transparent 0 50%)", backgroundSize: "16px 16px" }}
      >
        {shown ? <Preview url={shown} size={icon ? 26 : 88} /> : <Text size="xsmall" className="text-center text-white/70">Line icon</Text>}
      </div>
      <div className="flex min-w-0 flex-1 flex-col gap-1.5">
        <Text size="small" weight="plus" className="truncate">
          {slot.label}
        </Text>
        <div>{current ? <Badge size="2xsmall" color="green">Your own</Badge> : <Badge size="2xsmall">Default</Badge>}</div>
        <div className="flex flex-wrap gap-1.5">
          <Button size="small" variant="secondary" isLoading={busy || saving} onClick={() => input.current?.click()}>
            {current ? "Replace" : "Upload"}
          </Button>
          {current && (
            <Button size="small" variant="transparent" disabled={saving} onClick={() => onSet(null)}>
              Use default
            </Button>
          )}
        </div>
        <input ref={input} type="file" accept={ACCEPT} className="hidden" onChange={(e) => pick(e.target.files?.[0])} />
      </div>
    </div>
  )
}

const IconsPage = () => {
  const qc = useQueryClient()
  const storeUrl = useStoreUrl()
  const q = useQuery({ queryKey: ["site-icons"], queryFn: () => sdk.client.fetch<Data>("/admin/site-icons") })
  const [pending, setPending] = useState<string | null>(null)
  const save = useMutation({
    mutationFn: (v: { key: string; url: string | null }) => sdk.client.fetch<{ icons: Record<string, string> }>("/admin/site-icons", { method: "POST", body: { icons: { [v.key]: v.url } } }),
    onMutate: (v) => setPending(v.key),
    onSuccess: (r, v) => {
      qc.setQueryData<Data>(["site-icons"], (d) => (d ? { ...d, icons: r.icons } : d))
      toast.success(v.url ? "Saved. It shows on the website within a minute." : "Back to the default.")
    },
    onError: (e: Error) => toast.error("Couldn't save", { description: e.message }),
    onSettled: () => setPending(null),
  })

  const d = q.data
  const all = d?.slots ?? []
  const groups = [...new Set(all.map((s) => s.group))]
  const notes: Record<string, string> = {
    Logo: "Without a logo the website writes the store's name in its own bold type, like a wordmark. An SVG stays sharp at every size.",
    Pages: "Big pictures on these pages; landscape pictures about 1600 × 1000 px work best.",
  }

  return (
    <div className="flex flex-col gap-3">
      <Container className="flex flex-col gap-1 px-6 py-4">
        <Heading level="h1">Pictures & icons</Heading>
        <Text size="small" className="text-ui-fg-subtle">
          Replace the pictures and icons around the website with your own: a picture (PNG, JPG, WebP, SVG), an animation (GIF or animated WebP) or a short silent
          video (MP4, WebM). Each spot keeps its size, so any file fits.
          Anything you don&apos;t replace keeps the built-in picture.
        </Text>
      </Container>
      {q.isError && (
        <Container>
          <Text size="small">{(q.error as Error).message}</Text>
        </Container>
      )}
      {groups.map((g) => (
        <Container key={g} className="flex flex-col gap-3 px-6 py-4">
          <div>
            <Heading level="h2">{g}</Heading>
            {notes[g] && (
              <Text size="small" className="text-ui-fg-subtle">
                {notes[g]}
              </Text>
            )}
          </div>
          <div className="grid grid-cols-1 gap-2 md:grid-cols-2 xl:grid-cols-3">
            {all
              .filter((s) => s.group === g)
              .map((s) => (
                <SlotCard key={s.key} slot={s} current={d?.icons[s.key]} storeUrl={storeUrl} saving={pending === s.key} onSet={(url) => save.mutate({ key: s.key, url })} />
              ))}
          </div>
        </Container>
      ))}
    </div>
  )
}

export const config = defineRouteConfig({ label: "Pictures & icons", rank: 2 })

export default IconsPage
