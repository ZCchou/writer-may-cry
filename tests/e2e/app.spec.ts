import { test, expect, _electron as electron, type ElectronApplication } from '@playwright/test'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createServer, type Server } from 'node:http'
import { createHash } from 'node:crypto'
import { STORM_INTRO_MS, STORM_DURATION_MS } from '../../src/shared/storm-timing'

let app: ElectronApplication
let dir: string
let updateServer: Server | undefined
function launch() {
  const executablePath = process.env.WMC_EXECUTABLE_PATH
  return electron.launch({ ...(executablePath ? { executablePath } : {}),
    args: [...(executablePath ? [] : ['.']), `--user-data-dir=${dir}`] })
}
async function settingsWindow() {
  await expect.poll(() => app.windows().some(w => w.url().endsWith('#settings'))).toBe(true)
  return app.windows().find(w => w.url().endsWith('#settings'))!
}
test.beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), 'wmc-e2e-'))
  app = await launch()
})
test.afterEach(async () => {
  await app?.close()
  if (updateServer) { updateServer.closeAllConnections(); await new Promise<void>(resolve => updateServer!.close(() => resolve())); updateServer = undefined }
  if (dir) await rm(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 })
})

test('first run opens onboarding and saves validated settings', async () => {
  const settings = await settingsWindow()
  await settings.waitForLoadState('domcontentloaded')
  await expect(settings.getByRole('heading', { name: '开始你的连击' })).toBeVisible()
  await settings.screenshot({ path: 'test-results/overview.png' })
  await settings.getByRole('button', { name: '先调整设置' }).click()
  await settings.getByRole('button', { name: '评分规则' }).click()
  await settings.getByLabel('滚动窗口（分钟）').fill('10')
  await settings.getByRole('button', { name: '保存设置' }).click()
  await expect(settings.getByRole('status')).toContainText('设置已保存')
  await settings.screenshot({ path: 'test-results/scoring.png' })
  await app.close()
  app = await launch()
  const page = await settingsWindow()
  await page.getByRole('button', { name: '评分规则' }).click()
  await expect(page.getByLabel('滚动窗口（分钟）')).toHaveValue('10')
})

test('speed presets preserve the window and persist complete threshold sets', async () => {
  const page = await settingsWindow()
  await page.getByRole('button', { name: '先调整设置' }).click()
  await page.getByRole('button', { name: '评分规则' }).click()
  await expect(page.getByLabel('C 级门槛')).toHaveValue('10')
  await expect(page.getByLabel('SSS 级门槛')).toHaveValue('60')
  const presets = page.getByRole('group', { name: '升级速度预设' })
  await presets.getByRole('button').filter({ hasText: '中' }).click()
  await expect(page.getByLabel('C 级门槛')).toHaveValue('20')
  await expect(page.getByLabel('SSS 级门槛')).toHaveValue('120')
  await presets.getByRole('button').filter({ hasText: '慢' }).click()
  await expect(page.getByLabel('A 级门槛')).toHaveValue('90')
  await expect(page.getByLabel('SSS 级门槛')).toHaveValue('180')
  await expect(page.getByLabel('滚动窗口（分钟）')).toHaveValue('5')
  await page.getByLabel('C 级门槛').fill('31')
  await expect(presets.locator('[aria-pressed=true]')).toHaveCount(0)
  await presets.getByRole('button').filter({ hasText: '快' }).click()
  await page.getByRole('button', { name: '保存设置' }).click()
  await expect(page.getByRole('status')).toContainText('设置已保存')
  await page.screenshot({ path: 'test-results/scoring-presets.png' })
  await app.close()
  app = await launch()
  const reopened = await settingsWindow()
  await reopened.getByRole('button', { name: '评分规则' }).click()
  await expect(reopened.getByLabel('SSS 级门槛')).toHaveValue('60')
})

test('invalid thresholds cannot be saved and closing settings keeps the app running', async () => {
  const page = await settingsWindow()
  await page.getByRole('button', { name: '先调整设置' }).click()
  await page.getByRole('button', { name: '评分规则' }).click()
  await page.getByLabel('C 级门槛').fill('100')
  await page.getByRole('button', { name: '保存设置' }).click()
  await expect(page.getByRole('alert')).toContainText('严格递增')
  await page.close()
  expect(await app.evaluate(({ app }) => app.isReady())).toBe(true)
})

test('starts the native listener, counts a real global key and resets when paused', async () => {
  test.skip(process.env.WMC_SKIP_NATIVE_TEST === '1', 'Requires a desktop session with keyboard monitoring permission')
  const page = await settingsWindow()
  await page.getByRole('button', { name: '开始统计' }).click()
  await expect(page.getByTestId('listener-status')).toContainText('监听中')
  await page.evaluate(async () => {
    const s = await window.writer.snapshot()
    const result = await window.writer.saveSettings({ ...s.settings, scoring: { windowMinutes: 1, thresholds: [1, 2, 3, 4, 5, 6] } })
    if (!result.ok) throw new Error(result.error)
  })
  const hud = app.windows().find(w => w.url().endsWith('#hud'))!
  const rings = hud.locator('.rank-ripples path')
  await expect(rings).toHaveCount(1)
  const ringRatio = await rings.first().evaluate(el => { const box = (el as SVGPathElement).getBBox(); return box.width / box.height })
  expect(ringRatio).toBeGreaterThan(.9)
  expect(ringRatio).toBeLessThan(1.1)
  const restingRing = await rings.first().getAttribute('d')
  // Generate one F24 through the native library. No text or global shortcut is typed.
  await app.evaluate(({ app }) => {
    const requireNative = process.getBuiltinModule('module').createRequire(app.getAppPath() + '/package.json')
    const hook = requireNative('uiohook-napi')
    for (let i = 0; i < 10; i++) hook.uIOhook.keyTap(hook.UiohookKey.F24)
  })
  await expect(page.getByTestId('session-count')).not.toHaveText('0')
  await expect.poll(() => rings.first().getAttribute('d')).not.toBe(restingRing)
  await expect(hud.locator('.rank-display')).toHaveClass(/rank-SSS/)
  await expect(hud.locator('mask[id$="-mask"] image')).toHaveAttribute('href', /^data:image\/png;base64,/)
  await expect(rings).toHaveCount(8)
  const chargeFrames = await hud.locator('.rank-glyph').evaluate(async el => {
    const values: number[] = []
    for (let i = 0; i < 12; i++) { values.push(Number(el.getAttribute('data-charge'))); await new Promise(requestAnimationFrame) }
    return values
  })
  expect(chargeFrames.some(v => v > 0 && v < .99)).toBe(true)
  expect(chargeFrames.at(-1)).toBeGreaterThan(chargeFrames[0])
  await expect(hud.locator('.rank-evaluation')).toHaveText('Smokin’ Sexy Style!!!')
  expect(await hud.locator('.rank-word').evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true)
  expect(Number(await hud.locator('.rank-glyph').getAttribute('data-energy'))).toBeGreaterThan(.95)
  await expect(hud.locator('.rank-display')).not.toHaveClass(/rank-up/)
  await expect.poll(() => rings.first().getAttribute('d')).toBe(restingRing)
  // Another key at the same rank must retrigger the rings, independently of upgrades.
  await app.evaluate(({ app }) => {
    const requireNative = process.getBuiltinModule('module').createRequire(app.getAppPath() + '/package.json')
    const hook = requireNative('uiohook-napi')
    hook.uIOhook.keyTap(hook.UiohookKey.F24)
  })
  await expect.poll(() => rings.first().getAttribute('d')).not.toBe(restingRing)
  await hud.screenshot({ path: 'test-results/hud.png', omitBackground: true })
  await hud.locator('.rank-display').screenshot({ path: 'test-results/rank-SSS-energy.png', omitBackground: true })
  await page.screenshot({ path: 'test-results/live-overview.png' })
  await page.getByRole('button', { name: '暂停统计' }).click()
  await expect(page.getByTestId('session-count')).toHaveText('0')
  await expect(page.getByTestId('listener-status')).toContainText('已暂停')
  await expect(hud.locator('.rank-glyph')).toHaveAttribute('data-energy', '0.0000')
  await expect.poll(() => rings.first().getAttribute('d')).toBe(restingRing)
  await page.evaluate(async () => {
    const s = await window.writer.snapshot()
    await window.writer.saveSettings({ ...s.settings, appearance: { ...s.settings.appearance, reduceMotion: true } })
    await window.writer.setRunning(true)
  })
  await expect(page.getByTestId('listener-status')).toContainText('监听中')
  await app.evaluate(({ app }) => {
    const requireNative = process.getBuiltinModule('module').createRequire(app.getAppPath() + '/package.json')
    const hook = requireNative('uiohook-napi')
    hook.uIOhook.keyTap(hook.UiohookKey.F24)
  })
  await expect(page.getByTestId('session-count')).not.toHaveText('0')
  expect(await rings.first().getAttribute('d')).toBe(restingRing)
})

test('loads all rank artwork and audio and keeps Node out of the renderer', async () => {
  const page = await settingsWindow()
  await expect(page.getByRole('heading', { name: '开始你的连击' })).toBeVisible()
  expect(await page.evaluate(() => 'require' in window)).toBe(false)
  expect(await page.evaluate(async () => (await window.writer.snapshot()).assetErrors)).toEqual([])
  const artwork = await page.evaluate(async () => {
    const s = await window.writer.snapshot()
    const sources = Object.entries(s.theme).filter(([rank]) => rank !== 'STORM').flatMap(([, entry]) => [entry.letter, entry.word])
    return Promise.all(sources.map(async source => {
      if (!source) return false
      const image = new Image()
      image.src = source
      await image.decode()
      return image.naturalWidth > 0 && image.naturalHeight > 0
    }))
  })
  expect(artwork).toHaveLength(14)
  expect(artwork.every(Boolean)).toBe(true)
  const media = await page.evaluate(async () => {
    const s = await window.writer.snapshot()
    return Promise.all(Object.entries(s.theme).filter(([rank, entry]) => rank !== 'STORM' && entry.audio).map(async ([rank, entry]) => {
      const audio = new Audio(entry.audio)
      return new Promise<{ rank: string; duration: number }>((resolve, reject) => {
        audio.onloadedmetadata = () => resolve({ rank, duration: audio.duration })
        audio.onerror = () => reject(new Error(`Cannot decode ${rank}`))
        audio.load()
      })
    }))
  })
  expect(media).toHaveLength(7)
  expect(media.every(m => m.duration > 0 && m.duration < 10)).toBe(true)
})

test('applies HUD opacity, recovers click-through and keeps pause outside the settings draft', async () => {
  const page = await settingsWindow()
  await expect(page.getByRole('heading', { name: '开始你的连击' })).toBeVisible()
  await page.getByRole('button', { name: '先调整设置' }).click()
  await page.getByRole('button', { name: '悬浮外观' }).click()
  await page.getByLabel('透明度').fill('0.6')
  await page.getByText('鼠标穿透', { exact: true }).click()
  await page.getByRole('button', { name: '保存设置' }).click()
  await expect(page.getByRole('status')).toContainText('设置已保存')
  const opacity = await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows().find(w => w.webContents.getURL().endsWith('#hud'))?.getOpacity())
  expect(opacity).toBeCloseTo(0.6, 1)
  await app.close()
  app = await launch()
  const restored = await settingsWindow()
  await restored.getByRole('button', { name: '悬浮外观' }).click()
  await expect(restored.getByRole('checkbox', { name: /鼠标穿透/ })).not.toBeChecked()
  await expect(restored.getByLabel('透明度')).toHaveValue('0.6')
})

test('an unsaved threshold survives moving the HUD', async () => {
  const page = await settingsWindow()
  await page.getByRole('button', { name: '先调整设置' }).click()
  await page.getByRole('button', { name: '评分规则' }).click()
  await page.getByLabel('C 级门槛').fill('55')
  await app.evaluate(({ BrowserWindow }) => {
    const hud = BrowserWindow.getAllWindows().find(w => w.webContents.getURL().endsWith('#hud'))!
    hud.setPosition(50, 50)
  })
  await expect.poll(() => page.evaluate(async () => Math.abs(((await window.writer.snapshot()).settings.position?.x ?? -1000) - 50) < 3)).toBe(true)
  await expect(page.getByLabel('C 级门槛')).toHaveValue('55')
})

test('pausing during a settings save cannot revert the persisted running state', async () => {
  const page = await settingsWindow()
  await page.getByRole('button', { name: '开始统计' }).click()
  const state = await page.evaluate(async () => {
    const before = await window.writer.snapshot()
    await Promise.all([
      window.writer.saveSettings({ ...before.settings, appearance: { ...before.settings.appearance, opacity: 0.8 } }),
      window.writer.setRunning(false)
    ])
    return window.writer.snapshot()
  })
  expect(state.running).toBe(false)
  expect(state.settings.running).toBe(false)
})

test('storm preview is a non-focusable screen overlay and disabling the option stops it', async () => {
  const page = await settingsWindow()
  await page.getByRole('button', { name: '先调整设置' }).click()
  await page.getByRole('button', { name: '声音反馈' }).click()
  await page.getByRole('button', { name: '预览次元斩' }).click()
  await expect.poll(() => app.windows().some(w => w.url().includes('#storm'))).toBe(true)
  const overlay = app.windows().find(w => w.url().includes('#storm'))!
  await expect(overlay.locator('.storm-scene')).toBeVisible()
  const status = await app.evaluate(({ BrowserWindow, screen }) => {
    const displays = screen.getAllDisplays()
    return BrowserWindow.getAllWindows().filter(w => w.webContents.getURL().includes('#storm')).map(w => {
      const id = Number(w.webContents.getURL().split('#storm-')[1])
      return { focusable: w.isFocusable(), bounds: w.getBounds(), display: displays.find(d => d.id === id)!.bounds }
    })
  })
  expect(status.length).toBeGreaterThan(0)
  for (const item of status) {
    expect(item.focusable).toBe(false)
    expect(Math.abs(item.bounds.width - item.display.width)).toBeLessThan(3)
    expect(Math.abs(item.bounds.height - item.display.height)).toBeLessThan(3)
  }
  await expect.poll(() => overlay.evaluate(async () => {
    const s = await window.writer.snapshot()
    return s.stormEvent ? Date.now() - s.stormEvent.startedAt : -1
  }), { timeout: STORM_DURATION_MS, intervals: [100, 200, 200] }).toBeGreaterThanOrEqual(STORM_INTRO_MS + 2800)
  await expect(overlay.locator('.storm-video')).toBeVisible()
  await expect.poll(() => overlay.locator('canvas.storm-video').evaluate(el => {
    const canvas = el as HTMLCanvasElement
    if (!canvas.width || !canvas.height) return false
    const data = canvas.getContext('2d')!.getImageData(0, 0, canvas.width, canvas.height).data
    let transparent = 0; let visible = 0
    for (let i = 3; i < data.length; i += 4) { if (data[i] === 0) transparent++; if (data[i] > 40) visible++ }
    return transparent > 100 && visible > 100
  }), { timeout: 1500, intervals: [50, 100] }).toBe(true)
  await overlay.screenshot({ path: 'test-results/storm.png', omitBackground: true })
  await expect.poll(() => overlay.evaluate(async () => {
    const s = await window.writer.snapshot()
    return s.stormEvent ? Date.now() - s.stormEvent.startedAt : -1
  }), { timeout: 3000, intervals: [100, 100] }).toBeGreaterThanOrEqual(STORM_INTRO_MS + 4150)
  await expect(overlay.locator('.storm-fracture, .glass-fragment, .storm-vignette, .storm-video-fallback, .storm-cut')).toHaveCount(0)
  await expect(overlay.locator('.storm-scene')).toHaveJSProperty('childElementCount', 1)
  await overlay.screenshot({ path: 'test-results/storm-video-only.png', omitBackground: true })
  await page.getByText('SSS 次元斩', { exact: true }).click()
  await page.getByRole('button', { name: '保存设置' }).click()
  await expect.poll(() => app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows().filter(w => w.webContents.getURL().includes('#storm')).every(w => !w.isVisible()))).toBe(true)
  await expect(page.getByRole('button', { name: '预览次元斩' })).toBeDisabled()
  await page.getByText('SSS 次元斩', { exact: true }).click()
  await page.getByRole('button', { name: '保存设置' }).click()
  await page.evaluate(async () => {
    const s = await window.writer.snapshot()
    await window.writer.saveSettings({ ...s.settings, appearance: { ...s.settings.appearance, reduceMotion: true } })
  })
  await page.getByRole('button', { name: '预览次元斩' }).click()
  await expect(overlay.locator('.storm-scene')).toHaveClass(/storm-reduced/)
  await expect(overlay.locator('.storm-video')).toHaveCount(0)
  await expect(overlay.locator('.storm-scene')).toHaveJSProperty('childElementCount', 0)
  await page.evaluate(async () => {
    const s = await window.writer.snapshot()
    await window.writer.saveSettings({ ...s.settings, appearance: { ...s.settings.appearance, reduceMotion: false } })
  })
  await expect(overlay.locator('.storm-video')).toHaveCount(1)
  await overlay.emulateMedia({ reducedMotion: 'reduce' })
  await expect(overlay.locator('.storm-video')).toHaveCount(0, { timeout: 1000 })
  await expect.poll(() => page.evaluate(async () => (await window.writer.snapshot()).stormEvent), { timeout: STORM_DURATION_MS + 2500 }).toBeNull()
})

test('disabling during the spoken introduction cancels the delayed video', async () => {
  const page = await settingsWindow()
  await page.getByRole('button', { name: '先调整设置' }).click()
  await page.getByRole('button', { name: '声音反馈' }).click()
  await page.getByRole('button', { name: '预览次元斩' }).click()
  await expect.poll(() => app.windows().some(w => w.url().includes('#storm'))).toBe(true)
  const overlay = app.windows().find(w => w.url().includes('#storm'))!
  await expect(overlay.locator('.storm-scene')).toBeVisible()
  const age = await page.evaluate(async () => Date.now() - (await window.writer.snapshot()).stormEvent!.startedAt)
  expect(age).toBeLessThan(STORM_INTRO_MS)
  await page.evaluate(async () => {
    const s = await window.writer.snapshot()
    await window.writer.saveSettings({ ...s.settings, effects: { stormEnabled: false } })
  })
  await overlay.waitForTimeout(STORM_INTRO_MS + 150)
  expect(await page.evaluate(async () => (await window.writer.snapshot()).stormEvent)).toBeNull()
  await expect(overlay.locator('.storm-video')).toHaveCount(0)
  expect(await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows().filter(w => w.webContents.getURL().includes('#storm')).every(w => !w.isVisible()))).toBe(true)
})

test('rapid ranks overlap actual audio and SSS triggers a storm only after 25 additional keys', async () => {
  test.skip(process.env.WMC_SKIP_NATIVE_TEST === '1', 'Requires global keyboard monitoring permission')
  const page = await settingsWindow()
  await page.getByRole('button', { name: '开始统计' }).click()
  await expect(page.getByTestId('listener-status')).toContainText('监听中')
  await page.evaluate(async () => {
    const s = await window.writer.snapshot()
    await window.writer.saveSettings({ ...s.settings,
      scoring: { windowMinutes: 1, thresholds: [1, 2, 3, 4, 5, 6] },
      audio: { enabled: true, acknowledged: true, volume: 0 } })
  })
  const hud = app.windows().find(w => w.url().endsWith('#hud'))!
  await hud.evaluate(() => {
    const OriginalAudio = window.Audio
    const target = window as unknown as { testVoices: HTMLAudioElement[] }
    target.testVoices = []
    window.Audio = function (src?: string) {
      const voice = new OriginalAudio(src); target.testVoices.push(voice); return voice
    } as unknown as typeof Audio
  })
  const tap = (count: number) => app.evaluate(({ app }, n) => {
    const requireNative = process.getBuiltinModule('module').createRequire(app.getAppPath() + '/package.json')
    const hook = requireNative('uiohook-napi')
    for (let i = 0; i < n; i++) hook.uIOhook.keyTap(hook.UiohookKey.F24)
  }, count)
  await tap(1)
  await expect(hud.locator('.rank-display')).toHaveClass(/rank-C/)
  await tap(1)
  await expect(hud.locator('.rank-display')).toHaveClass(/rank-B/)
  await expect.poll(() => hud.evaluate(() => (window as unknown as { testVoices: HTMLAudioElement[] }).testVoices.filter(v => !v.paused).length)).toBeGreaterThanOrEqual(2)
  await tap(4)
  await expect.poll(() => page.evaluate(async () => (await window.writer.snapshot()).rank)).toBe('SSS')
  await tap(24)
  await expect.poll(() => page.evaluate(async () => (await window.writer.snapshot()).storm.extra)).toBe(24)
  expect(await page.evaluate(async () => (await window.writer.snapshot()).stormEvent)).toBeNull()
  await page.evaluate(() => window.writer.previewStorm())
  const previewId = await page.evaluate(async () => (await window.writer.snapshot()).stormEvent!.id)
  const primaryId = await page.evaluate(async () => (await window.writer.snapshot()).stormEvent!.primaryDisplayId)
  const primaryOverlay = app.windows().find(w => w.url().endsWith(`#storm-${primaryId}`))!
  await primaryOverlay.evaluate(() => {
    const OriginalAudio = window.Audio
    const target = window as unknown as { testMusic: HTMLAudioElement[] }
    target.testMusic = []
    window.Audio = function (src?: string) {
      const voice = new OriginalAudio(src); target.testMusic.push(voice); return voice
    } as unknown as typeof Audio
  })
  await tap(1)
  await expect.poll(() => page.evaluate(async () => (await window.writer.snapshot()).stormEvent?.id)).toBeGreaterThan(previewId)
  await expect.poll(() => primaryOverlay.evaluate(() => (window as unknown as { testMusic: HTMLAudioElement[] }).testMusic.map(v => ({ playing: !v.paused, duration: v.duration, source: v.src, valid: !v.paused && v.duration > 7.6 && v.duration < 7.8 && v.src.endsWith('/storm-sequence.wav') }))))
    .toEqual(expect.arrayContaining([expect.objectContaining({ valid: true })]))
  expect(await primaryOverlay.evaluate(async () => {
    try { await window.writer.setRunning(false); return false } catch { return true }
  })).toBe(true)
  const id = await page.evaluate(async () => (await window.writer.snapshot()).stormEvent!.id)
  await tap(10)
  expect(await page.evaluate(async () => (await window.writer.snapshot()).stormEvent?.id)).toBe(id)
  await page.getByRole('button', { name: '暂停统计' }).click()
  await expect.poll(() => page.evaluate(async () => (await window.writer.snapshot()).stormEvent)).toBeNull()
  await expect.poll(() => app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows().filter(w => w.webContents.getURL().includes('#storm')).every(w => !w.isVisible()))).toBe(true)
})

test('update settings show the current version and persist the automatic-check preference', async () => {
  const page = await settingsWindow()
  await page.getByRole('button', { name: '先调整设置' }).click()
  await page.getByRole('button', { name: '系统设置' }).click()
  await expect(page.getByRole('heading', { name: '版本与更新' })).toBeVisible()
  await expect(page.getByRole('button', { name: '检查更新', exact: true })).toBeEnabled()
  await expect(page.getByRole('button', { name: '重启并安装' })).toHaveCount(0)
  await page.getByText('自动检查更新', { exact: true }).click()
  await page.getByRole('button', { name: '保存设置' }).click()
  await expect(page.getByRole('status')).toContainText('设置已保存')
  expect(await page.evaluate(async () => (await window.writer.snapshot()).settings.system.autoCheckUpdates)).toBe(false)
})

test('packaged Windows checks and downloads a verified update without installing it', async () => {
  test.skip(process.platform !== 'win32' || !process.env.WMC_EXECUTABLE_PATH, 'Exercises the packaged Windows native updater')
  const installer = Buffer.from('Writer May Cry inert updater fixture; never execute this file.')
  const checksum = createHash('sha512').update(installer).digest('base64')
  const manifest = `version: 99.0.0\nfiles:\n  - url: fixture.exe\n    sha512: ${checksum}\n    size: ${installer.length}\npath: fixture.exe\nsha512: ${checksum}\nreleaseDate: '2026-12-01T00:00:00.000Z'\n`
  updateServer = createServer((request, response) => {
    if (request.url?.startsWith('/latest.yml')) { response.setHeader('Content-Type', 'text/yaml'); response.end(manifest) }
    else if (request.url?.startsWith('/fixture.exe')) { response.setHeader('Content-Type', 'application/octet-stream'); response.setHeader('Content-Length', installer.length); response.end(installer) }
    else { response.statusCode = 404; response.end() }
  })
  await new Promise<void>(resolve => updateServer!.listen(0, '127.0.0.1', resolve))
  const address = updateServer.address()
  if (!address || typeof address === 'string') throw new Error('No fixture server port')
  await app.evaluate(({ app }, port) => {
    const requireNative = process.getBuiltinModule('module').createRequire(app.getAppPath() + '/package.json')
    requireNative('electron-updater').autoUpdater.setFeedURL({ provider: 'generic', url: `http://127.0.0.1:${port}` })
  }, address.port)
  const page = await settingsWindow()
  await page.getByRole('button', { name: '先调整设置' }).click()
  await page.getByRole('button', { name: '系统设置' }).click()
  await page.getByRole('button', { name: '检查更新', exact: true }).click()
  await expect(page.getByTestId('update-message')).toContainText('99.0.0')
  expect(await page.evaluate(async () => (await window.writer.snapshot()).updates.status)).toBe('available')
  await page.getByRole('button', { name: '下载更新 99.0.0' }).click()
  await expect(page.getByRole('button', { name: '重启并安装' })).toBeVisible()
  expect(await page.evaluate(async () => (await window.writer.snapshot()).updates.status)).toBe('downloaded')
  expect(await app.evaluate(({ app }) => app.isReady())).toBe(true)
})
