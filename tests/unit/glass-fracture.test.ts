import { describe, expect, it } from 'vitest'
import { createGlassFracture } from '../../src/renderer/src/glass-fracture'

describe('screen fracture geometry', () => {
  it('partitions the entire screen into nonempty glass pieces without leaving an uncovered edge', () => {
    const { fragments, cracks } = createGlassFracture()
    expect(fragments.length).toBeGreaterThan(20)
    let total = 0
    for (const piece of fragments) {
      const points = piece.points
      for (const [x, y] of points) { expect(x).toBeGreaterThanOrEqual(-0.001); expect(x).toBeLessThanOrEqual(100.001); expect(y).toBeGreaterThanOrEqual(-0.001); expect(y).toBeLessThanOrEqual(100.001) }
      let cross = 0
      for (let i = 0; i < points.length; i++) {
        const next = points[(i + 1) % points.length]
        cross += points[i][0] * next[1] - next[0] * points[i][1]
      }
      const area = Math.abs(cross) / 2
      expect(area).toBeGreaterThan(0)
      total += area
    }
    expect(total).toBeCloseTo(10000, 4)
    expect(cracks.length).toBeGreaterThan(12)
  })
})
