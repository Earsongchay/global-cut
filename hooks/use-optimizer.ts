"use client"

import { useCallback, useEffect, useRef, useState } from "react"
import type { Project, Solution, WorkerResponse } from "@/lib/cut/types"

export type OptimizerState = {
  solution: Solution | null
  /** true when inputs changed after the shown result was calculated */
  stale: boolean
  running: boolean
  progress: number
  error: string | null
  calculate: () => void
  cancel: () => void
}

/** Everything the solver reads; prices are left out so editing them doesn't mark the result stale. */
const layoutKey = (p: Project) =>
  JSON.stringify({ stock: p.stock.map((s) => ({ ...s, price: undefined })), pieces: p.pieces, groups: p.groups, settings: p.settings })

export function useOptimizer(project: Project, timeBudgetMs = 2000): OptimizerState {
  const [solution, setSolution] = useState<Solution | null>(null)
  const [calcKey, setCalcKey] = useState<string | null>(null)
  const [running, setRunning] = useState(false)
  const [progress, setProgress] = useState(0)
  const [error, setError] = useState<string | null>(null)
  const worker = useRef<Worker | null>(null)

  const key = layoutKey(project)

  const cancel = useCallback(() => {
    worker.current?.terminate()
    worker.current = null
    setRunning(false)
  }, [])

  useEffect(() => () => worker.current?.terminate(), [])

  const calculate = useCallback(() => {
    worker.current?.terminate()
    const w = new Worker(new URL("../lib/cut/solver.worker.ts", import.meta.url), {
      type: "module",
    })
    worker.current = w
    setRunning(true)
    setProgress(0)
    setError(null)
    const forKey = key
    w.onmessage = (e: MessageEvent<WorkerResponse>) => {
      const msg = e.data
      if (msg.type === "progress") setProgress(msg.fraction)
      else if (msg.type === "result") {
        setSolution(msg.solution)
        setCalcKey(forKey)
        setRunning(false)
        w.terminate()
        worker.current = null
      } else {
        setError(msg.message)
        setRunning(false)
      }
    }
    w.onerror = () => {
      setError("errWorkerStart")
      setRunning(false)
    }
    w.postMessage({ project, options: { timeBudgetMs, seed: Date.now() % 100000 } })
  }, [key, project, timeBudgetMs])

  return {
    solution,
    stale: solution !== null && calcKey !== key,
    running,
    progress,
    error,
    calculate,
    cancel,
  }
}
