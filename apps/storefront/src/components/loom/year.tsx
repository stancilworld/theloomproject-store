"use client"

import { useSyncExternalStore } from "react"

const noSubscribe = () => () => {}

// This year, read on the visitor's device: pages are prerendered without a clock, so the
// server leaves it out and the browser fills it in.
export function Year() {
  return <>{useSyncExternalStore(noSubscribe, () => new Date().getFullYear(), () => null)}</>
}
