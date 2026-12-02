import { describe, expect, it } from 'vitest'
import { existsSync, readFileSync } from 'node:fs'
import { defaultSettings, migrateSettings } from '../../src/shared/settings'
import { STORM_INTRO_MS, STORM_DURATION_MS } from '../../src/shared/storm-timing'

describe('storm introduction', () => {
  it('places the spoken introduction before the complete original music without overlap', () => {
    const path = 'assets/runtime/storm-sequence.wav'
    expect(existsSync(path)).toBe(true)
    const combined = readFileSync(path)
    const music = readFileSync('assets/runtime/storm.wav')
    const pcm = combined.subarray(44)
    const introBytes = STORM_INTRO_MS / 1000 * 48000 * 2 * 2
    expect(combined.toString('ascii', 0, 4)).toBe('RIFF')
    expect(combined.readUInt32LE(24)).toBe(48000)
    expect(pcm.length / (48000 * 2 * 2)).toBeCloseTo(STORM_DURATION_MS / 1000, 3)
    expect(pcm.subarray(0, introBytes).some(value => value !== 0)).toBe(true)
    expect(pcm.subarray(introBytes).equals(music.subarray(44))).toBe(true)
  })
  it('enables the storm by default while retaining an explicit user opt-out', () => {
    expect(defaultSettings.effects.stormEnabled).toBe(true)
    const old = structuredClone(defaultSettings) as Record<string, unknown>
    delete old.effects
    expect(migrateSettings(old).effects.stormEnabled).toBe(true)
    expect(migrateSettings({ ...defaultSettings, effects: { stormEnabled: false } }).effects.stormEnabled).toBe(false)
  })
})
