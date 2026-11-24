// Runs in music.apple.com before the page bundle: a minimal typed API for the injected UI.
import { contextBridge, ipcRenderer, type IpcRendererEvent } from 'electron'
import { FULLSCREEN_CHANGED, FULLSCREEN_SET, type PodBridge } from '../shared/bridge'

const bridge: PodBridge = {
  setFullScreen: (on) => ipcRenderer.send(FULLSCREEN_SET, on === true),
  onFullScreen: (listener) => {
    const handler = (_e: IpcRendererEvent, on: unknown): void => listener(on === true)
    ipcRenderer.on(FULLSCREEN_CHANGED, handler)
    return () => void ipcRenderer.off(FULLSCREEN_CHANGED, handler)
  }
}

contextBridge.exposeInMainWorld('pod', bridge)
