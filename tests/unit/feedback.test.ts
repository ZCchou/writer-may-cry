import { describe, expect, it } from 'vitest'
import { PromotionFeedback } from '../../src/core/feedback'
import { mergeDraft } from '../../src/core/merge-draft'
import { defaultSettings } from '../../src/shared/settings'

describe('promotion feedback', () => {
  it('allows every promotion to play immediately without an audio cooldown', () => {
    const f = new PromotionFeedback()
    expect(f.observe('D', 0, true)).toEqual({ rank: 'D', audible: true })
    expect(f.observe('C', 250, true)).toEqual({ rank: 'C', audible: true })
    expect(f.observe('B', 3100, true)).toEqual({ rank: 'B', audible: true })
    expect(f.observe('A', 3200, false)).toBeNull()
    expect(f.observe('A', 3500, true)).toBeNull()
    expect(f.observe('C', 3600, true)).toBeNull()
  })
})
describe('draft merging', () => {
  it('keeps dirty threshold edits but accepts live position and clean appearance changes', () => {
    const before = structuredClone(defaultSettings)
    const draft = structuredClone(before)
    draft.scoring.thresholds[0] = 55
    const next = structuredClone(before)
    next.position = { x: 100, y: 100 }; next.appearance.locked = true
    const merged = mergeDraft(draft, before, next)
    expect(merged.scoring.thresholds[0]).toBe(55)
    expect(merged.position).toEqual({ x: 100, y: 100 })
    expect(merged.appearance.locked).toBe(true)
  })
})
