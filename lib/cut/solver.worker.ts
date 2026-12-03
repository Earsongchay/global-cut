import { solve } from "./solver"
import type { WorkerRequest, WorkerResponse } from "./types"

const post = (msg: WorkerResponse) => self.postMessage(msg)

self.onmessage = (e: MessageEvent<WorkerRequest>) => {
  try {
    const solution = solve(e.data.project, {
      ...e.data.options,
      onProgress: (fraction) => post({ type: "progress", fraction }),
    })
    post({ type: "result", solution })
  } catch (err) {
    post({ type: "error", message: err instanceof Error ? err.message : String(err) })
  }
}
