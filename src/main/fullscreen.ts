import { ipcMain, type BrowserWindow, type IpcMainEvent, type Rectangle } from 'electron'
import { FULLSCREEN_CHANGED, FULLSCREEN_SET } from '../shared/bridge'

/** ms to wait for the WM to grant fullscreen before giving the small window back */
const REFUSED_MS = 1500

/**
 * Fullscreen for the lyrics screen (preload's `setFullScreen`). The pod window is fixed-size and
 * always on top: macOS and some Linux WMs refuse fullscreen on a non-resizable window, and an
 * always-on-top fullscreen window would cover everything after an alt-tab. So it's made resizable
 * and normal just before, and gets its size, place and always-on-top back after.
 */
export function manageFullScreen(win: BrowserWindow): void {
  /** the small window's place while fullscreen */
  let restore: Rectangle | undefined
  let refused: NodeJS.Timeout | undefined

  const send = (on: boolean): void => {
    if (!win.isDestroyed()) win.webContents.send(FULLSCREEN_CHANGED, on)
  }

  const backToSmall = (): void => {
    clearTimeout(refused)
    if (!restore) return
    win.setBounds(restore)
    win.setResizable(false)
    win.setAlwaysOnTop(true)
    restore = undefined
  }

  /** the window becomes a normal, resizable one, ready for fullscreen */
  const unpin = (): void => {
    restore ??= win.getBounds()
    win.setAlwaysOnTop(false)
    win.setResizable(true)
  }

  /** gives up on a fullscreen request that hasn't landed (cancelled, so a late grant can't follow) */
  const cancel = (): void => {
    win.setFullScreen(false)
    backToSmall()
    send(false)
  }

  const enter = (): void => {
    if (win.isFullScreen()) return send(true)
    unpin()
    win.setFullScreen(true)
    clearTimeout(refused)
    refused = setTimeout(() => {
      if (win.isDestroyed()) return
      // granted without an event: still tell the page
      if (win.isFullScreen()) return send(true)
      console.warn('[pod] fullscreen refused by the window manager')
      cancel()
    }, REFUSED_MS)
  }

  const leave = (): void => {
    if (win.isFullScreen()) win.setFullScreen(false)
    else if (restore) cancel() // asked to leave before the WM granted it
  }

  const onSet = (e: IpcMainEvent, on: unknown): void => {
    if (e.sender !== win.webContents) return // e.g. the sign-in popup (inherits the preload)
    if (on === true) enter()
    else leave()
  }

  ipcMain.on(FULLSCREEN_SET, onSet)
  win.on('enter-full-screen', () => {
    clearTimeout(refused)
    // the OS / WM fullscreened the window on its own: it managed without resizable, just drop always-on-top
    if (!restore) {
      restore = win.getNormalBounds()
      win.setAlwaysOnTop(false)
    }
    send(true)
  })
  win.on('leave-full-screen', () => {
    backToSmall()
    send(false)
  })
  // a reload (sign-in, re-park) starts the UI over in the small window
  win.webContents.on('did-start-navigation', (details) => {
    if (details.isMainFrame && !details.isSameDocument && (win.isFullScreen() || restore)) leave()
  })
  win.on('closed', () => {
    clearTimeout(refused)
    ipcMain.off(FULLSCREEN_SET, onSet)
  })
}
