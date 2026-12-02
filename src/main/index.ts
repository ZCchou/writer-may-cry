import { app, BrowserWindow, ipcMain, Menu, nativeImage, powerMonitor, protocol, screen, shell, systemPreferences, Tray } from 'electron'
import { join } from 'node:path'
import { readFile } from 'node:fs/promises'
import { z } from 'zod'
import { Session } from '../core/session'
import { visibleBounds } from '../core/window-bounds'
import { defaultSettings, settingsSchema } from '../shared/settings'
import { type AppSnapshot, type ListenerStatus, type WindowAction } from '../shared/types'
import { PromotionFeedback } from '../core/feedback'
import { mergeDraft } from '../core/merge-draft'
import { InputAdapter } from './input-adapter'
import { SettingsStore } from './settings-store'
import { loadTheme } from './theme'
import { StormCombo } from '../core/storm'
import { StormOverlay, STORM_DURATION_MS } from './storm-overlay'
import { UpdateController } from './update-controller'
import { createUpdateSource } from './update-source'
import { RELEASE_URL } from '../shared/updates'
import { themeResponse } from './theme-response'

protocol.registerSchemesAsPrivileged([{ scheme: 'wmc-theme', privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true, corsEnabled: true } }])
const now = () => Number(process.hrtime.bigint()) / 1e6
const gotLock = app.requestSingleInstanceLock()
let settings = structuredClone(defaultSettings)
let store: SettingsStore
let session: Session
let input: InputAdapter
let hud: BrowserWindow | null = null
let preferences: BrowserWindow | null = null
let tray: Tray | null = null
let quitting = false
let listener: ListenerStatus = 'stopped'
let listenerError: string | null = null
let inputSequence = 0
let revision = 0
let eventId = 0
let rankEvent: AppSnapshot['rankEvent'] = null
const feedback = new PromotionFeedback()
const combo = new StormCombo()
let overlays: StormOverlay
let stormEvent: AppSnapshot['stormEvent'] = null
let stormId = 0
let updater: UpdateController
let updateTimer: ReturnType<typeof setTimeout> | undefined
let updateInterval: ReturnType<typeof setInterval> | undefined
let updaterQuitting = false
let theme: Awaited<ReturnType<typeof loadTheme>>
let ticker: ReturnType<typeof setInterval>
let positionTimer: ReturnType<typeof setTimeout> | undefined
const suspendedReasons = new Set<string>()
let writeQueue: Promise<boolean> = Promise.resolve(true)

function save() {
  if (hud && !hud.isDestroyed()) { const { x, y } = hud.getBounds(); settings.position = { x, y } }
  const copy = structuredClone(settings)
  writeQueue = writeQueue.catch(() => false).then(() => store.save(copy)).then(() => true).catch(() => {
    listenerError = '设置保存失败，请检查用户数据目录是否可写。'
    return false
  })
  return writeQueue
}
function snapshot(): AppSnapshot {
  return { ...session.snapshot(now()), listener, listenerError, inputSequence, revision, rankEvent,
    settings, storm: combo.progress(), stormEvent, theme: theme.entries, assetErrors: theme.errors, platform: process.platform, version: app.getVersion(), updates: updater.snapshot() }
}
function stopUpdateSchedule() { clearTimeout(updateTimer); clearInterval(updateInterval) }
function scheduleUpdates() {
  stopUpdateSchedule()
  if (!app.isPackaged || !settings.system.autoCheckUpdates) return
  updateTimer = setTimeout(() => { void updater.check() }, 60000)
  updateInterval = setInterval(() => { void updater.check() }, 6 * 60 * 60 * 1000)
  updateTimer.unref(); updateInterval.unref()
}
function publish(allowRankEvent = true) {
  if (!session || !theme) return
  const score = session.snapshot(now())
  combo.observeRank(score.rank)
  const promotion = feedback.observe(score.rank, now(), allowRankEvent && listener === 'listening')
  if (promotion) rankEvent = { id: ++eventId, ...promotion }
  const state = snapshot()
  for (const win of [hud, preferences, ...(overlays?.all() ?? [])]) if (win && !win.isDestroyed()) win.webContents.send('wmc:state', state)
}
function silentReset() {
  rankEvent = null; feedback.reset(); combo.reset(); revision++; session.reset()
  overlays?.stop(); publish(false)
}
async function playStorm(earned = true) {
  if (!settings.effects.stormEnabled || suspendedReasons.size) return
  await overlays.play(settings, () => {
    stormEvent = { id: ++stormId, startedAt: Date.now(), durationMs: STORM_DURATION_MS, primaryDisplayId: screen.getPrimaryDisplay().id }
    publish(false)
  }, earned)
}
function updateInput() {
  if (!settings.running || suspendedReasons.size) { input.stop(); return }
  if (process.platform === 'darwin' && !systemPreferences.isTrustedAccessibilityClient(false)) {
    input.stop(); listener = 'permission'; listenerError = '请授予辅助功能权限，并检查输入监控权限；授权后重启应用。'; publish(false); return
  }
  input.start()
}
async function setRunning(value: boolean) {
  settings.running = value
  settings.onboardingComplete = true
  session.setRunning(value)
  silentReset()
  updateInput()
  await save()
  rebuildMenu()
  if (value) hud?.showInactive()
  publish(false)
}
function suspend(reason: string) {
  suspendedReasons.add(reason); session.suspend(); silentReset(); updateInput(); publish(false)
}
function resume(reason: string) {
  suspendedReasons.delete(reason)
  if (!suspendedReasons.size) { session.resume(); silentReset(); updateInput() }
  publish(false)
}
function applicationIcon() { return app.isPackaged ? join(process.resourcesPath, 'branding', 'icon.png') : join(app.getAppPath(), 'assets/branding/icon.png') }
function secureWindow(options: Electron.BrowserWindowConstructorOptions) {
  const win = new BrowserWindow({ icon: applicationIcon(), ...options, webPreferences: {
    preload: join(__dirname, '../preload/index.js'), nodeIntegration: false,
    contextIsolation: true, sandbox: true, backgroundThrottling: false
  } })
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))
  win.webContents.on('will-navigate', event => event.preventDefault())
  return win
}
function loadWindow(win: BrowserWindow, view: string) {
  if (!app.isPackaged && process.env.ELECTRON_RENDERER_URL) {
    void win.loadURL(`${process.env.ELECTRON_RENDERER_URL}/#${view}`)
  } else void win.loadFile(join(__dirname, '../renderer/index.html'), { hash: view })
}
function openSettings() {
  if (preferences && !preferences.isDestroyed()) { preferences.show(); preferences.focus(); return }
  preferences = secureWindow({ width: 960, height: 760, minWidth: 780, minHeight: 640, show: false,
    title: 'Writer May Cry · 设置', backgroundColor: '#10131a', autoHideMenuBar: true })
  preferences.on('closed', () => { preferences = null })
  preferences.once('ready-to-show', () => preferences?.show())
  loadWindow(preferences, 'settings')
}
function workAreas() {
  const primary = screen.getPrimaryDisplay()
  return [primary, ...screen.getAllDisplays().filter(d => d.id !== primary.id)].map(d => d.workArea)
}
function applyAppearance() {
  if (!hud || hud.isDestroyed()) return
  const a = settings.appearance
  hud.setAlwaysOnTop(a.alwaysOnTop, 'floating')
  hud.setOpacity(a.opacity)
  hud.setMovable(!a.locked)
  hud.setIgnoreMouseEvents(a.clickThrough, { forward: true })
  if (process.platform === 'darwin') hud.setVisibleOnAllWorkspaces(a.allWorkspaces, { visibleOnFullScreen: a.allWorkspaces })
  const old = hud.getBounds()
  hud.setBounds(visibleBounds({ ...old, width: Math.round(300 * a.scale), height: Math.round(220 * a.scale) }, workAreas()))
}
function resetPosition() {
  if (!hud) return
  const a = screen.getPrimaryDisplay().workArea
  const b = hud.getBounds()
  hud.setPosition(a.x + Math.max(0, a.width - b.width - 24), a.y + 24)
  hud.showInactive()
}
function createHud() {
  const a = screen.getPrimaryDisplay().workArea
  const position = settings.position ?? { x: a.x + a.width - 324, y: a.y + 24 }
  const bounds = visibleBounds({ ...position, width: Math.round(300 * settings.appearance.scale), height: Math.round(220 * settings.appearance.scale) }, workAreas())
  hud = secureWindow({ ...bounds, title: 'Writer May Cry', transparent: true, frame: false,
    hasShadow: false, resizable: false, focusable: false, skipTaskbar: true, show: false })
  hud.on('close', event => { if (!quitting) { event.preventDefault(); hud?.hide() } })
  hud.on('move', () => {
    clearTimeout(positionTimer)
    positionTimer = setTimeout(() => {
      if (!hud || hud.isDestroyed()) return
      const { x, y } = hud.getBounds(); settings.position = { x, y }; void save()
    }, 400)
  })
  hud.once('ready-to-show', () => hud?.showInactive())
  applyAppearance()
  loadWindow(hud, 'hud')
}
function toggleAppearance(field: 'locked' | 'clickThrough') {
  settings.appearance[field] = !settings.appearance[field]
  applyAppearance(); void save(); rebuildMenu(); publish(false)
}
function rebuildMenu() {
  const menu = Menu.buildFromTemplate([
    { label: 'Writer May Cry', enabled: false }, { type: 'separator' },
    { label: '显示组件', click: () => hud?.showInactive() },
    { label: '隐藏组件', click: () => hud?.hide() },
    { label: '设置…', click: openSettings },
    { label: settings.running ? '暂停统计' : '恢复统计', click: () => { void setRunning(!settings.running) } },
    { label: '清空本轮', click: silentReset }, { type: 'separator' },
    { label: '锁定位置', type: 'checkbox', checked: settings.appearance.locked, click: () => toggleAppearance('locked') },
    { label: '鼠标穿透', type: 'checkbox', checked: settings.appearance.clickThrough, click: () => toggleAppearance('clickThrough') },
    { label: '重置位置', click: resetPosition }, { type: 'separator' },
    { label: '退出', click: () => app.quit() }
  ])
  tray?.setContextMenu(menu)
  return menu
}
function makeTray() {
  // Native bitmap avoids platform SVG decoding differences and external icon assets.
  const pixels = Buffer.alloc(24 * 24 * 4)
  for (let y = 3; y < 21; y++) for (let x = 3; x < 21; x++) {
    if ((x < 7 || x > 16 || (y > 12 && x > 9 && x < 14))) {
      const i = (y * 24 + x) * 4; pixels[i] = 255; pixels[i + 1] = 255; pixels[i + 2] = 255; pixels[i + 3] = 255
    }
  }
  const icon = nativeImage.createFromBitmap(pixels, { width: 24, height: 24, scaleFactor: 1 })
  if (process.platform === 'darwin') icon.setTemplateImage(true)
  tray = new Tray(icon); tray.setToolTip('Writer May Cry · 键盘连击评分')
  tray.on('click', openSettings); rebuildMenu()
}
function trusted(event: Electron.IpcMainInvokeEvent, readOnly = false) {
  if (event.sender !== hud?.webContents && event.sender !== preferences?.webContents && !(readOnly && overlays?.owns(event.sender))) throw new Error('Untrusted IPC sender')
  if (event.senderFrame !== event.sender.mainFrame) throw new Error('Subframe IPC denied')
}
function registerIpc() {
  ipcMain.handle('wmc:snapshot', event => { trusted(event, true); return snapshot() })
  ipcMain.handle('wmc:storm-preview', async event => { trusted(event); await playStorm(false) })
  ipcMain.handle('wmc:update', async (event, value: unknown) => {
    trusted(event)
    const action = z.enum(['check', 'download', 'install', 'open-release']).parse(value)
    if (action === 'check') await updater.check()
    if (action === 'download') await updater.download()
    if (action === 'install') {
      await updater.install(async () => {
        if (!await save()) throw new Error('设置尚未保存，已取消重启安装。请检查目录权限后重试。')
      }, () => {
        if (quitting) throw new Error('应用正在退出，已取消本次重启安装。')
        updaterQuitting = true
      })
      if (updater.snapshot().status === 'error') updaterQuitting = false
    }
    if (action === 'open-release') await shell.openExternal(RELEASE_URL)
  })
  ipcMain.handle('wmc:running', async (event, value: unknown) => { trusted(event); await setRunning(z.boolean().parse(value)) })
  ipcMain.handle('wmc:reset', event => { trusted(event); silentReset() })
  ipcMain.handle('wmc:retry', event => { trusted(event); input.stop(); updateInput(); publish(false) })
  ipcMain.handle('wmc:save', async (event, value: unknown, base: unknown) => {
    trusted(event)
    try {
      const parsed = settingsSchema.parse(value)
      const next = base === undefined ? parsed : settingsSchema.parse(mergeDraft(parsed, settingsSchema.parse(base), settings))
      const rulesChanged = JSON.stringify(next.scoring) !== JSON.stringify(settings.scoring)
      const effectChanged = next.effects.stormEnabled !== settings.effects.stormEnabled
      const updateScheduleChanged = next.system.autoCheckUpdates !== settings.system.autoCheckUpdates
      // Runtime state and position are owned by main, never by a stale settings form.
      next.running = settings.running; next.position = settings.position; next.onboardingComplete = true
      if (next.system.launchAtLogin !== settings.system.launchAtLogin) {
        if (!app.isPackaged && next.system.launchAtLogin) throw new Error('登录启动仅在安装后的应用中可用')
        app.setLoginItemSettings({ openAtLogin: next.system.launchAtLogin })
      }
      settings = next
      if (rulesChanged) { session.configure(settings.scoring); silentReset() }
      if (effectChanged) { combo.reset(); overlays.stop() }
      if (updateScheduleChanged) scheduleUpdates()
      applyAppearance(); rebuildMenu(); revision++; publish(false)
      const persisted = await save()
      return persisted ? { ok: true } : { ok: false, error: '设置已应用，但保存失败，请检查用户数据目录是否可写。' }
    } catch (error) {
      return { ok: false, error: error instanceof z.ZodError ? error.issues.map(i => i.message).join('；') : error instanceof Error ? error.message : '保存失败' }
    }
  })
  ipcMain.handle('wmc:action', (event, action: unknown) => {
    trusted(event)
    const command: WindowAction = z.enum(['show-hud', 'hide-hud', 'settings', 'reset-position', 'quit', 'menu']).parse(action)
    if (command === 'show-hud') hud?.showInactive()
    if (command === 'hide-hud') hud?.hide()
    if (command === 'settings') openSettings()
    if (command === 'reset-position') resetPosition()
    if (command === 'quit') app.quit()
    if (command === 'menu') rebuildMenu().popup({ window: hud ?? undefined })
  })
  ipcMain.handle('wmc:permission', async (event, value: unknown) => {
    trusted(event); const kind = z.enum(['accessibility', 'input']).parse(value)
    if (process.platform === 'darwin') {
      if (kind === 'accessibility') systemPreferences.isTrustedAccessibilityClient(true)
      await shell.openExternal(`x-apple.systempreferences:com.apple.preference.security?${kind === 'input' ? 'Privacy_ListenEvent' : 'Privacy_Accessibility'}`)
    }
  })
}

if (!gotLock) app.quit()
else {
  app.on('second-instance', () => { if (store) openSettings() })
  app.whenReady().then(async () => {
    if (process.platform === 'win32') app.setAppUserModelId('studio.writermaycry.desktop')
    app.dock?.setIcon(applicationIcon())
    store = new SettingsStore(app.getPath('userData'))
    try { settings = await store.load() } catch { settings = structuredClone(defaultSettings); listenerError = '无法读取设置，已使用默认值。' }
    settings.appearance.clickThrough = false
    session = new Session(settings.scoring)
    session.setRunning(settings.running)
    theme = await loadTheme(app.isPackaged ? join(process.resourcesPath, 'theme') : join(app.getAppPath(), 'assets/runtime'))
    overlays = new StormOverlay(secureWindow, loadWindow, () => { stormEvent = null; publish(false) })
    updater = new UpdateController(app.getVersion(), createUpdateSource(error => { updaterQuitting = false; updater?.reportError(error) }), () => publish(false))
    protocol.handle('wmc-theme', async request => {
      const url = new URL(request.url)
      const file = url.hostname === 'assets' ? theme.files.get(url.pathname) : undefined
      if (!file) return new Response('Not found', { status: 404 })
      const types: Record<string, string> = { png: 'image/png', mp3: 'audio/mpeg', wav: 'audio/wav', mp4: 'video/mp4', webm: 'video/webm' }
      return themeResponse(await readFile(file), types[file.split('.').at(-1)!.toLowerCase()] ?? 'application/octet-stream', request.headers.get('range'), request.method)
    })
    input = new InputAdapter(time => {
      if (listener !== 'listening') return
      const transition = session.record(time); inputSequence++
      if (settings.effects.stormEnabled && transition) {
        combo.observeRank(transition.before.rank)
        if (combo.press(transition.after.rank)) void playStorm()
      }
    }, (state, error) => { listener = state; listenerError = error ?? null; publish(false) })
    registerIpc()
    if (!settings.onboardingComplete || !settings.running) openSettings()
    createHud(); makeTray(); updateInput()
    ticker = setInterval(() => publish(), 250)
    scheduleUpdates()
    powerMonitor.on('suspend', () => suspend('sleep'))
    powerMonitor.on('resume', () => resume('sleep'))
    powerMonitor.on('lock-screen', () => suspend('lock'))
    powerMonitor.on('unlock-screen', () => resume('lock'))
    const recover = () => { if (hud) hud.setBounds(visibleBounds(hud.getBounds(), workAreas())) }
    const topologyChanged = () => { recover(); overlays.dispose() }
    screen.on('display-removed', topologyChanged); screen.on('display-added', topologyChanged); screen.on('display-metrics-changed', topologyChanged)
    app.on('activate', openSettings)
  }).catch(error => { console.error('Application startup failed:', error instanceof Error ? error.message : 'unknown error'); app.quit() })
  app.on('window-all-closed', () => { /* The tray owns application lifetime. */ })
  app.on('before-quit', event => {
    if (quitting) return
    if (updaterQuitting) {
      quitting = true
      clearInterval(ticker); clearTimeout(positionTimer); stopUpdateSchedule(); input?.stop(); overlays?.dispose(); tray?.destroy()
      return
    }
    event.preventDefault(); quitting = true
    clearInterval(ticker); clearTimeout(positionTimer); stopUpdateSchedule(); input?.stop(); overlays?.dispose()
    if (hud && !hud.isDestroyed()) { const { x, y } = hud.getBounds(); settings.position = { x, y } }
    void (store ? save() : Promise.resolve()).finally(() => { tray?.destroy(); app.quit() })
  })
}
