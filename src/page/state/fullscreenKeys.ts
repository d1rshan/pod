/** what a key press on the lyrics screen does to fullscreen */
export type FullScreenKey = 'toggle' | 'exit' | undefined

export interface KeyLike {
  key: string
  ctrlKey: boolean
  metaKey: boolean
  altKey: boolean
  /** typing into a field: letters are text, not shortcuts */
  inField: boolean
}

/** `f` toggles, `Esc` leaves (only while fullscreen); modified keys and typing are left alone */
export function fullScreenKey(e: KeyLike, fullscreen: boolean): FullScreenKey {
  if (e.ctrlKey || e.metaKey || e.altKey) return undefined
  if (e.key === 'Escape') return fullscreen ? 'exit' : undefined
  if (e.inField) return undefined
  return e.key === 'f' || e.key === 'F' ? 'toggle' : undefined
}
