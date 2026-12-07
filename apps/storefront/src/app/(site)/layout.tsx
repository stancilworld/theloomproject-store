import { Suspense } from "react"
import { ChatWidget } from "@/components/chat-widget"
import { CursorLabel } from "@/components/loom/cursor"
import { SiteShell } from "@/components/loom/site-shell"
import { PreviewBar } from "@/components/preview-bar"
import { PushPrompt } from "@/components/push-prompt"
import { SitePopup } from "@/components/site-popup"
import { getChatbot, getSiteFeatures } from "@/lib/data"

export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const [chatbot, features] = await Promise.all([getChatbot(), getSiteFeatures()])
  return (
    <>
      <PreviewBar />
      <SiteShell />
      <main id="main">{children}</main>
      <CursorLabel />
      <Suspense fallback={null}>
        {features.popup.enabled && <SitePopup popup={features.popup} />}
        {features.push.enabled && <PushPrompt afterSeconds={features.push.prompt_after_seconds} />}
      </Suspense>
      {chatbot && (
        <Suspense fallback={null}>
          <ChatWidget config={chatbot} />
        </Suspense>
      )}
    </>
  )
}
