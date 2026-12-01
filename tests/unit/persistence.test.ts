import { afterEach, describe, expect, it } from 'vitest'
import { mkdtemp, readFile, readdir, rm, writeFile } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { SettingsStore } from '../../src/main/settings-store'
import { defaultSettings } from '../../src/shared/settings'
import { visibleBounds } from '../../src/core/window-bounds'

const dirs: string[] = []
afterEach(async () => { await Promise.all(dirs.splice(0).map(p => rm(p, { recursive: true, force: true }))) })
async function folder() { const p = await mkdtemp(join(tmpdir(), 'wmc-test-')); dirs.push(p); return p }

describe('local settings', () => {
  it('writes valid settings atomically and restores them on a fresh instance', async () => {
    const dir = await folder()
    const store = new SettingsStore(dir)
    await store.load()
    await store.save({ ...defaultSettings, appearance: { ...defaultSettings.appearance, opacity: 0.6 } })
    const restored = await new SettingsStore(dir).load()
    expect(restored.appearance.opacity).toBe(0.6)
    expect(JSON.parse(await readFile(join(dir, 'settings.json'), 'utf8')).version).toBe(1)
    expect(await readdir(dir)).toEqual(['settings.json'])
  })
  it('keeps a corrupted file and recovers defaults', async () => {
    const dir = await folder()
    await writeFile(join(dir, 'settings.json'), '{broken')
    expect(await new SettingsStore(dir).load()).toEqual(defaultSettings)
    const files = await readdir(dir)
    expect(files.some(f => f.startsWith('settings.corrupt-'))).toBe(true)
  })
  it('rejects invalid settings without overwriting the saved file', async () => {
    const dir = await folder()
    const store = new SettingsStore(dir)
    await store.save(defaultSettings)
    await expect(store.save({ ...defaultSettings, scoring: { ...defaultSettings.scoring, windowMinutes: 90 } })).rejects.toThrow()
    expect((await new SettingsStore(dir).load()).scoring.windowMinutes).toBe(5)
  })
})

describe('display recovery', () => {
  it('moves an off-screen HUD into the primary work area', () => {
    expect(visibleBounds({ x: 4000, y: -1200, width: 300, height: 220 }, [{ x: 0, y: 0, width: 1920, height: 1040 }])).toEqual({ x: 1596, y: 24, width: 300, height: 220 })
  })
  it('preserves valid positions on a secondary display with negative coordinates', () => {
    const b = { x: -1000, y: 100, width: 300, height: 220 }
    expect(visibleBounds(b, [{ x: -1920, y: 0, width: 1920, height: 1080 }, { x: 0, y: 0, width: 1920, height: 1080 }])).toEqual(b)
  })
})
