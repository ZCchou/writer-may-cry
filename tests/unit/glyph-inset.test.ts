import { describe, expect, it } from 'vitest'
import { selectInset } from '../../src/renderer/src/glyph-inset'

describe('letter inset selection', () => {
  it('fills only the seeded face, excluding similarly grey metal and transparent counters', () => {
    const width = 25; const height = 25
    const pixels = new Uint8ClampedArray(width * height * 4)
    for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4
      const face = x >= 8 && x <= 16 && y >= 8 && y <= 16
      const metal = x < 5 || x > 19 || y < 5 || y > 19
      pixels.set([face || metal ? 125 : 25, face || metal ? 125 : 25, face || metal ? 125 : 25, 255], i)
    }
    const mask = selectInset(pixels, width, height, [[12 / 25, 12 / 25]], 1)
    expect(mask[(12 * width + 12) * 4 + 3]).toBe(255)
    expect(mask[(2 * width + 2) * 4 + 3]).toBe(0)
    expect(mask[(8 * width + 8) * 4 + 3]).toBe(0)
  })
  it('does not cross a narrow grey bridge into the metal frame', () => {
    const width = 30; const height = 20
    const pixels = new Uint8ClampedArray(width * height * 4)
    for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
      const face = x > 1 && x < 12 && y > 3 && y < 17
      const metal = x > 17 && x < 28 && y > 3 && y < 17
      const bridge = y === 10 && x >= 11 && x <= 18
      pixels.set([face || metal || bridge ? 120 : 20, face || metal || bridge ? 120 : 20, face || metal || bridge ? 120 : 20, 255], (y * width + x) * 4)
    }
    const mask = selectInset(pixels, width, height, [[7 / width, 10 / height]], 1)
    expect(mask[(10 * width + 7) * 4 + 3]).toBe(255)
    expect(mask[(10 * width + 23) * 4 + 3]).toBe(0)
  })
})
