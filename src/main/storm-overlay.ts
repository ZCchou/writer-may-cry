import { BrowserWindow, screen } from 'electron'
import type { AppSettings } from '../shared/settings'
import { STORM_DURATION_MS } from '../shared/storm-timing'

export { STORM_DURATION_MS } from '../shared/storm-timing'
export class StormOverlay {
  private readonly windows = new Map<number, { win: BrowserWindow; ready: Promise<void> }>()
  private timer: ReturnType<typeof setTimeout> | undefined
  private generation = 0
  private active = false
  constructor(
    private readonly create: (options: Electron.BrowserWindowConstructorOptions) => BrowserWindow,
    private readonly load: (win: BrowserWindow, view: string) => void,
    private readonly ended: () => void
  ) {}
  owns(webContents: Electron.WebContents): boolean { return [...this.windows.values()].some(e => !e.win.isDestroyed() && e.win.webContents === webContents) }
  all(): BrowserWindow[] { return [...this.windows.values()].map(e => e.win).filter(w => !w.isDestroyed()) }
  async play(settings: AppSettings, begin: () => void, earned = false): Promise<void> {
    if (!settings.effects.stormEnabled || (this.active && !earned)) return
    // A preview can never consume an earned finisher. Restart the scene using
    // the already loaded windows, invalidating any pending preview load.
    if (this.active) this.stop()
    this.active = true
    const generation = ++this.generation
    const displays = screen.getAllDisplays()
    try {
      for (const display of displays) {
        if (this.windows.has(display.id)) continue
        const win = this.create({ ...display.bounds, title: 'Writer May Cry · 次元斩', show: false,
          transparent: true, backgroundColor: '#00000000', frame: false, hasShadow: false,
          focusable: false, skipTaskbar: true, resizable: false, movable: false,
          fullscreenable: false, enableLargerThanScreen: true })
        win.setIgnoreMouseEvents(true, { forward: true })
        win.setAlwaysOnTop(true, 'screen-saver')
        if (process.platform === 'darwin') win.setVisibleOnAllWorkspaces(settings.appearance.allWorkspaces, { visibleOnFullScreen: settings.appearance.allWorkspaces })
        const ready = new Promise<void>((resolve, reject) => {
          const timeout = setTimeout(() => reject(new Error('Overlay load timeout')), 10000)
          win.once('ready-to-show', () => { clearTimeout(timeout); resolve() })
          win.once('closed', () => { clearTimeout(timeout); reject(new Error('Overlay closed')) })
        })
        this.windows.set(display.id, { win, ready })
        this.load(win, `storm-${display.id}`)
      }
      await Promise.all([...this.windows.values()].map(e => e.ready))
      if (generation !== this.generation) return
      // Broadcast the shared scene event only after every display renderer is ready.
      begin()
      for (const display of displays) {
        const win = this.windows.get(display.id)?.win
        if (!win || win.isDestroyed()) continue
        win.setBounds(display.bounds)
        win.showInactive()
      }
      this.timer = setTimeout(() => this.stop(), STORM_DURATION_MS)
    } catch { if (generation === this.generation) this.dispose() }
  }
  stop(): void {
    this.generation++
    this.active = false
    clearTimeout(this.timer)
    for (const win of this.all()) win.hide()
    this.ended()
  }
  dispose(): void {
    this.stop()
    for (const win of this.all()) win.destroy()
    this.windows.clear()
  }
}
