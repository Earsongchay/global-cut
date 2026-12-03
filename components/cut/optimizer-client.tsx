"use client"

import dynamic from "next/dynamic"

// Project data lives in localStorage, so the app renders on the client only.
const OptimizerApp = dynamic(
  () => import("./optimizer-app").then((m) => m.OptimizerApp),
  { ssr: false }
)

export function OptimizerClient() {
  return <OptimizerApp />
}
