import { describe, expect, it } from 'vitest'
import { Session } from '../../src/core/session'
import { defaultSettings } from '../../src/shared/settings'

describe('session lifecycle', () => {
  it('does not count before starting, while paused, or during system suspension', () => {
    const s = new Session(defaultSettings.scoring)
    s.record(10)
    expect(s.snapshot(10).count).toBe(0)
    s.setRunning(true)
    s.record(20)
    expect(s.snapshot(20).count).toBe(1)
    s.setRunning(false)
    s.record(30)
    expect(s.snapshot(30)).toMatchObject({ count: 0, running: false })
    s.setRunning(true)
    s.suspend()
    s.record(40)
    expect(s.snapshot(40)).toMatchObject({ count: 0, suspended: true })
    s.resume()
    s.record(50)
    expect(s.snapshot(50)).toMatchObject({ count: 1, running: true, suspended: false })
  })
  it('does not resume a manually paused session after unlock', () => {
    const s = new Session(defaultSettings.scoring)
    s.suspend()
    s.resume()
    expect(s.snapshot(0).running).toBe(false)
  })
  it('clears stale data when the window changes', () => {
    const s = new Session(defaultSettings.scoring)
    s.setRunning(true)
    s.record(10)
    s.configure({ ...defaultSettings.scoring, windowMinutes: 10 })
    expect(s.snapshot(20).count).toBe(0)
  })
})
