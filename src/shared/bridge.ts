// The one API preload exposes to the page (`window.pod`): fullscreen for the lyrics screen.

export const FULLSCREEN_SET = 'pod:fullscreen-set'
export const FULLSCREEN_CHANGED = 'pod:fullscreen-changed'

export interface PodBridge {
  /** asks main to enter / leave fullscreen; the change arrives through `onFullScreen` */
  setFullScreen(on: boolean): void
  /** every enter / leave, ours or the OS's / WM's; returns an unsubscribe */
  onFullScreen(listener: (on: boolean) => void): () => void
}
