"use client"

import { useEffect, useSyncExternalStore } from "react"
import { liveCall } from "@/components/play-shell/live"

// Blocking and reporting players (game server: apps/game/src/safety.ts). The list of players
// I've blocked is kept here once per page, to hide their messages in clubs and lobbies.

export const REPORT_REASONS = [
  ["abuse", "Abuse, bullying or hate"],
  ["inappropriate-name-or-photo", "Inappropriate name or photo"],
  ["cheating", "Cheating"],
  ["spam", "Spam or advertising"],
  ["child-safety", "A child may be at risk"],
  ["other", "Something else"],
] as const
export type ReportReason = (typeof REPORT_REASONS)[number][0]

export type Blocked = { player_id: string; display_name: string; username: string | null }

let blocked: Blocked[] = []
let loaded = false
const subs = new Set<() => void>()
const emit = () => subs.forEach((f) => f())
const subscribe = (f: () => void) => {
  subs.add(f)
  return () => subs.delete(f)
}

export const loadBlocked = async (force = false) => {
  if (loaded && !force) return blocked
  const r = await liveCall<{ ok: boolean; blocked?: Blocked[] }>("safety:blocks", {})
  if (r.ok) {
    blocked = r.blocked ?? []
    loaded = true
    emit()
  }
  return blocked
}

// The players I've blocked (empty until loaded, and for guests).
export const useBlocked = () => {
  useEffect(() => void loadBlocked().catch(() => {}), [])
  return useSyncExternalStore(subscribe, () => blocked, () => blocked)
}

export const setBlocked = async (id: string, on: boolean) => {
  const r = await liveCall<{ ok: boolean; error?: string }>("safety:block", { id, on })
  if (r.ok) await loadBlocked(true)
  return r
}

export const sendReport = (input: { id: string; reason: ReportReason; note?: string; context?: { game_id?: string; club_id?: string; tournament_id?: string; message?: string } }) =>
  liveCall<{ ok: boolean; error?: string }>("safety:report", input)
