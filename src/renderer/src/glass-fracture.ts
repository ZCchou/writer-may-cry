type Point = [number, number]
export interface GlassFragment { points: Point[]; dx: number; dy: number; rotation: number; delay: number }

/** A shared radial mesh tiles the rectangle; adjacent shards use identical edges. */
export function createGlassFracture(): { fragments: GlassFragment[]; cracks: string[] } {
  const center: Point = [49, 47]
  const edge: Point[] = [[0, 0], [27, 0], [55, 0], [81, 0], [100, 0], [100, 23], [100, 54], [100, 78], [100, 100], [74, 100], [44, 100], [18, 100], [0, 100], [0, 72], [0, 43], [0, 17]]
  const ring = (base: number, jitter: number, mod: number) => edge.map(([x, y], i): Point => {
    const factor = base + (i % mod) * jitter
    return [center[0] + (x - center[0]) * factor, center[1] + (y - center[1]) * factor]
  })
  const rings = [ring(0.26, 0.04, 3), ring(0.58, 0.035, 4), edge]
  const fragments: GlassFragment[] = []
  const cracks: string[] = []
  for (let i = 0; i < edge.length; i++) {
    const j = (i + 1) % edge.length
    cracks.push(`M${center.join(',')} L${rings.map(r => r[i].join(',')).join(' L')}`)
    for (let band = 0; band < rings.length; band++) {
      const outer = rings[band]
      const inner = band ? rings[band - 1] : null
      const points: Point[] = inner ? [inner[i], outer[i], outer[j], inner[j]] : [center, outer[i], outer[j]]
      const average = points.reduce((sum, p) => [sum[0] + p[0] / points.length, sum[1] + p[1] / points.length] as Point, [0, 0] as Point)
      const angle = Math.atan2(average[1] - center[1], average[0] - center[0])
      fragments.push({ points, dx: Math.cos(angle) * (65 + band * 26), dy: Math.sin(angle) * (65 + band * 26), rotation: (i % 2 ? 1 : -1) * (7 + band * 6), delay: 3700 + (i % 4) * 30 + band * 45 })
      if (band < 2) cracks.push(`M${outer[i].join(',')} L${outer[j].join(',')}`)
    }
  }
  return { fragments, cracks }
}
