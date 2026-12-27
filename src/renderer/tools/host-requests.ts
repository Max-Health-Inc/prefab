/**
 * Requests the host sends to the view (`tools/list`, `tools/call`), answered by
 * the handlers the view serves. A host `notifications/cancelled` aborts the
 * signal its handler received.
 */

export type HostRequestHandler = (params: Record<string, unknown>, signal: AbortSignal) => unknown

export type HostReply = { result: unknown } | { error: { code: number; message: string } }

const INTERNAL_ERROR = -32603

export class HostRequests {
  private handlers = new Map<string, HostRequestHandler>()
  private inflight = new Map<string | number, AbortController>()

  /** Answer `method` with `handler`, or stop answering it when `handler` is undefined. */
  serve(method: string, handler: HostRequestHandler | undefined): void {
    if (handler) this.handlers.set(method, handler)
    else this.handlers.delete(method)
  }

  serves(method: string): boolean {
    return this.handlers.has(method)
  }

  /** Run the handler for one request and pass its outcome to `reply`; a throwing handler answers a JSON-RPC error. */
  answer(id: string | number, method: string, params: Record<string, unknown>, reply: (outcome: HostReply) => void): void {
    const handler = this.handlers.get(method)
    if (!handler) return
    const controller = new AbortController()
    this.inflight.set(id, controller)
    Promise.resolve()
      .then(() => handler(params, controller.signal))
      .then(
        (result: unknown) => { reply({ result }) },
        (err: unknown) => { reply({ error: { code: INTERNAL_ERROR, message: err instanceof Error ? err.message : String(err) } }) },
      )
      .finally(() => { if (this.inflight.get(id) === controller) this.inflight.delete(id) })
  }

  cancel(id: unknown): void {
    if (typeof id === 'string' || typeof id === 'number') this.inflight.get(id)?.abort()
  }

  /** Abort every pending request and stop serving, as disconnecting does. */
  close(): void {
    for (const controller of this.inflight.values()) controller.abort()
    this.inflight.clear()
    this.handlers.clear()
  }
}
