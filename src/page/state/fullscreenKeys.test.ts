import { describe, expect, test } from 'bun:test'
import { fullScreenKey, type KeyLike } from './fullscreenKeys'

const key = (k: string, more: Partial<KeyLike> = {}): KeyLike => ({
  key: k,
  ctrlKey: false,
  metaKey: false,
  altKey: false,
  inField: false,
  ...more
})

describe('fullScreenKey', () => {
  test('f toggles either way', () => {
    expect(fullScreenKey(key('f'), false)).toBe('toggle')
    expect(fullScreenKey(key('F'), true)).toBe('toggle')
  })

  test('escape only leaves', () => {
    expect(fullScreenKey(key('Escape'), true)).toBe('exit')
    expect(fullScreenKey(key('Escape'), false)).toBeUndefined()
  })

  test('modified keys and typing are ignored', () => {
    expect(fullScreenKey(key('f', { ctrlKey: true }), false)).toBeUndefined()
    expect(fullScreenKey(key('f', { metaKey: true }), false)).toBeUndefined()
    expect(fullScreenKey(key('f', { altKey: true }), false)).toBeUndefined()
    expect(fullScreenKey(key('f', { inField: true }), false)).toBeUndefined()
    expect(fullScreenKey(key('Escape', { inField: true }), true)).toBe('exit')
  })

  test('other keys do nothing', () => {
    expect(fullScreenKey(key('g'), false)).toBeUndefined()
    expect(fullScreenKey(key(' '), true)).toBeUndefined()
  })
})
