import { describe, expect, it } from 'vitest'
import { StormCombo } from '../../src/core/storm'
import { defaultSettings, settingsSchema, migrateSettings } from '../../src/shared/settings'
import { Session } from '../../src/core/session'

describe('post-SSS charge', () => {
  it('exposes a brief drop below SSS before a replacement key restores it', () => {
    const session = new Session(defaultSettings.scoring)
    session.setRunning(true)
    for (let time = 0; time < 150; time++) session.record(time)
    // 26 of 150 keys expire: before replacement124, after125 (SSS again).
    const transition = session.record(300025)
    expect(transition?.before.rank).toBe('SS')
    expect(transition?.after.rank).toBe('SSS')
  })
  it('excludes the SSS-entry press, triggers on the 25th extra press and fires only once', () => {
    const combo = new StormCombo()
    expect(combo.press('A')).toBe(false)
    expect(combo.press('SSS')).toBe(false)
    for (let n = 0; n < 24; n++) expect(combo.press('SSS')).toBe(false)
    expect(combo.progress()).toEqual({ extra: 24, target: 25, fired: false })
    expect(combo.press('SSS')).toBe(true)
    expect(combo.press('SSS')).toBe(false)
    expect(combo.progress()).toEqual({ extra: 25, target: 25, fired: true })
  })
  it('rearms after losing SSS and resets fully on pause or option changes', () => {
    const combo = new StormCombo()
    combo.press('SSS')
    for (let n = 0; n < 25; n++) combo.press('SSS')
    combo.observeRank('SS')
    expect(combo.press('SSS')).toBe(false)
    expect(combo.progress().extra).toBe(0)
    for (let n = 0; n < 24; n++) combo.press('SSS')
    expect(combo.press('SSS')).toBe(true)
    combo.reset()
    expect(combo.progress()).toEqual({ extra: 0, target: 25, fired: false })
  })
})

describe('new defaults and legacy settings', () => {
  it('matches all six screenshot totals in a five-minute window', () => {
    expect(defaultSettings.scoring.thresholds.map(n => n * defaultSettings.scoring.windowMinutes)).toEqual([5, 25, 50, 75, 100, 125])
  })
  it('fills the new feature setting for old files and only upgrades unchanged legacy thresholds', () => {
    const old = JSON.parse(JSON.stringify(defaultSettings))
    delete old.effects
    old.scoring.thresholds = [40, 80, 120, 180, 240, 300]
    expect(settingsSchema.parse(old).effects.stormEnabled).toBe(true)
    expect(migrateSettings(old).scoring.thresholds).toEqual([1, 5, 10, 15, 20, 25])
    old.scoring.thresholds = [2, 6, 11, 16, 21, 26]
    expect(migrateSettings(old).scoring.thresholds).toEqual([2, 6, 11, 16, 21, 26])
  })
  it('preserves a deliberate legacy-looking threshold array in a current settings file', () => {
    const current = structuredClone(defaultSettings)
    current.scoring.thresholds = [40, 80, 120, 180, 240, 300]
    expect(migrateSettings(current).scoring.thresholds).toEqual([40, 80, 120, 180, 240, 300])
  })
})
