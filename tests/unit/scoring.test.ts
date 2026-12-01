import { describe, expect, it } from 'vitest'
import { ScoreEngine } from '../../src/core/scoring'
import { defaultSettings, settingsSchema, migrateSettings } from '../../src/shared/settings'
import { IndependentKeys } from '../../src/core/independent-keys'

describe('rolling scoring', () => {
  it('defaults to ten-step thresholds and only migrates untouched earlier defaults once', () => {
    expect(defaultSettings.scoring.thresholds).toEqual([10, 20, 30, 40, 50, 60])
    const old = { ...defaultSettings, scoring: { ...defaultSettings.scoring, thresholds: [1, 5, 10, 15, 20, 25] } }
    delete (old as Record<string, unknown>).scoringDefaultsVersion
    expect(migrateSettings(old).scoring.thresholds).toEqual([10, 20, 30, 40, 50, 60])
    const custom = { ...old, scoring: { ...old.scoring, thresholds: [3, 6, 9, 12, 15, 18] } }
    expect(migrateSettings(custom).scoring.thresholds).toEqual(custom.scoring.thresholds)
    const deliberate = { ...defaultSettings, scoring: old.scoring }
    expect(migrateSettings(deliberate).scoring.thresholds).toEqual(old.scoring.thresholds)
  })
  it('charges on every key and decays over the configured scoring window', () => {
    const engine = new ScoreEngine(defaultSettings.scoring)
    expect(engine.snapshot(1000).energy).toBe(0)
    engine.record(1000)
    expect(engine.snapshot(1000).energy).toBe(1)
    expect(engine.snapshot(151000).energy).toBeCloseTo(.5)
    engine.record(151000)
    expect(engine.snapshot(151000).energy).toBe(1)
    expect(engine.snapshot(451000).energy).toBe(0)
    engine.record(452000)
    engine.reset()
    expect(engine.snapshot(452000).energy).toBe(0)
    engine.configure({ ...defaultSettings.scoring, windowMinutes: 1 })
    engine.record(500000)
    expect(engine.snapshot(530000).energy).toBeCloseTo(.5)
  })
  it('shows the very first key as the next target while ready', () => {
    expect(new ScoreEngine(defaultSettings.scoring).snapshot(0)).toMatchObject({ rank: 'READY', nextCount: 1 })
  })
  it('uses the full five-minute window even at startup', () => {
    const engine = new ScoreEngine(defaultSettings.scoring)
    for (let i = 0; i < 49; i++) engine.record(1000 + i)
    expect(engine.snapshot(1200)).toMatchObject({ count: 49, rank: 'D', rate: 9.8 })
    engine.record(1200)
    expect(engine.snapshot(1200)).toMatchObject({ count: 50, rank: 'C', progress: 0 })
  })
  it('expires events on the exact left boundary without extra idle decay', () => {
    const engine = new ScoreEngine(defaultSettings.scoring)
    engine.record(10)
    engine.record(20)
    expect(engine.snapshot(300009).count).toBe(2)
    expect(engine.snapshot(300010).count).toBe(1)
    expect(engine.snapshot(300020)).toMatchObject({ count: 0, rank: 'READY', progress: 0 })
  })
  it.each([[49, 'D'], [50, 'C'], [100, 'B'], [150, 'A'], [200, 'S'], [250, 'SS'], [300, 'SSS']] as const)(
    'grades %i presses as %s', (count, rank) => {
      const engine = new ScoreEngine(defaultSettings.scoring)
      for (let i = 0; i < count; i++) engine.record(i)
      expect(engine.snapshot(count)).toMatchObject({ count, rank })
    })
  it('scales thresholds with window length and reports progress between levels', () => {
    const engine = new ScoreEngine({ ...defaultSettings.scoring, windowMinutes: 1 })
    for (let i = 0; i < 15; i++) engine.record(i)
    expect(engine.snapshot(100)).toMatchObject({ rank: 'C', progress: 0.5, nextCount: 20 })
    engine.reset()
    expect(engine.snapshot(200).rank).toBe('READY')
  })
  it('caps SSS progress and clears history on a rule change', () => {
    const engine = new ScoreEngine(defaultSettings.scoring)
    for (let i = 0; i < 1600; i++) engine.record(i)
    expect(engine.snapshot(2000).progress).toBe(1)
    engine.configure({ ...defaultSettings.scoring, windowMinutes: 10 })
    expect(engine.snapshot(2000).count).toBe(0)
  })
  it('keeps only the current window after two simulated hours of sustained input', () => {
    const engine = new ScoreEngine(defaultSettings.scoring)
    for (let t = 100; t <= 7200000; t += 100) {
      engine.record(t)
      if (t % 500 === 0) engine.snapshot(t)
    }
    expect(engine.snapshot(7200000)).toMatchObject({ count: 3000, rank: 'SSS' })
    expect(engine.snapshot(7500000).count).toBe(0)
  })
})

describe('independent key presses', () => {
  it('handles Darwin modifier releases reported as down while the opposite side remains held', () => {
    const keys = new IndependentKeys()
    expect(keys.modifierTransition(54)).toBe(true) // right down
    expect(keys.modifierTransition(42)).toBe(true) // left down
    expect(keys.modifierTransition(42)).toBe(false) // left release mislabelled down
    expect(keys.modifierTransition(42)).toBe(true) // left pressed again
    expect(keys.modifierTransition(54)).toBe(false) // right release mislabelled down
    keys.up(42) // final release correctly reported
    expect(keys.modifierTransition(42)).toBe(true)
  })
  it('counts Ctrl+C separately and suppresses held-key repeats', () => {
    const keys = new IndependentKeys()
    expect(keys.down(29)).toBe(true)
    expect(keys.down(46)).toBe(true)
    expect(keys.down(46)).toBe(false)
    keys.up(46)
    expect(keys.down(46)).toBe(true)
    expect(keys.down(29)).toBe(false)
    keys.clear()
    expect(keys.down(29)).toBe(true)
  })
  it('keeps left and right modifiers distinct', () => {
    const keys = new IndependentKeys()
    expect(keys.down(42)).toBe(true)
    expect(keys.down(54)).toBe(true)
    keys.up(42)
    expect(keys.down(54)).toBe(false)
  })
})

describe('settings validation', () => {
  it('rejects unordered thresholds and out-of-range windows', () => {
    expect(settingsSchema.safeParse({ ...defaultSettings, scoring: { windowMinutes: 0, thresholds: defaultSettings.scoring.thresholds } }).success).toBe(false)
    expect(settingsSchema.safeParse({ ...defaultSettings, scoring: { ...defaultSettings.scoring, thresholds: [40, 30, 120, 180, 240, 300] } }).success).toBe(false)
    expect(settingsSchema.safeParse(defaultSettings).success).toBe(true)
  })
})
