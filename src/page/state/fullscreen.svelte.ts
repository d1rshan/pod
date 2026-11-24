import type { PodBridge } from '../../shared/bridge'

/** ms a request may stay unanswered before toggles work again (main always answers, this is a backstop) */
const PENDING_MS = 3000

/**
 * Whether the window is fullscreen (lyrics screen only). Follows main's events, so an exit from the
 * OS / WM shows up too; without the preload bridge (a plain browser) it stays off.
 */
class FullScreen {
  on = $state(false)
  readonly available = bridge() !== undefined
  /** a request main hasn't answered yet: further toggles are dropped, not queued against a stale `on` */
  #pending: number | undefined

  /** subscribes to main's changes; returns the cleanup */
  start(): () => void {
    return (
      bridge()?.onFullScreen((on) => {
        this.on = on
        this.#pending = undefined
      }) ?? (() => {})
    )
  }

  set(on: boolean): void {
    if (on === this.on) return
    if (this.#pending !== undefined && performance.now() - this.#pending < PENDING_MS) return
    const api = bridge()
    if (!api) return
    this.#pending = performance.now()
    api.setFullScreen(on)
  }

  toggle(): void {
    this.set(!this.on)
  }
}

function bridge(): PodBridge | undefined {
  return window.pod
}

export const fullscreen = new FullScreen()
