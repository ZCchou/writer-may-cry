import { contextBridge, ipcRenderer } from 'electron'
import type { AppSnapshot, WriterApi } from '../shared/types'

const api: WriterApi = {
  snapshot: () => ipcRenderer.invoke('wmc:snapshot'),
  subscribe: callback => {
    const listener = (_event: Electron.IpcRendererEvent, state: AppSnapshot) => callback(state)
    ipcRenderer.on('wmc:state', listener)
    return () => { ipcRenderer.removeListener('wmc:state', listener) }
  },
  saveSettings: (settings, base) => ipcRenderer.invoke('wmc:save', settings, base),
  setRunning: value => ipcRenderer.invoke('wmc:running', value),
  reset: () => ipcRenderer.invoke('wmc:reset'),
  retryListener: () => ipcRenderer.invoke('wmc:retry'),
  previewStorm: () => ipcRenderer.invoke('wmc:storm-preview'),
  updateAction: action => ipcRenderer.invoke('wmc:update', action),
  action: action => ipcRenderer.invoke('wmc:action', action),
  permissionSettings: kind => ipcRenderer.invoke('wmc:permission', kind)
}
contextBridge.exposeInMainWorld('writer', api)
