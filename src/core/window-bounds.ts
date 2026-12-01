export interface Bounds { x: number; y: number; width: number; height: number }
export function visibleBounds(bounds: Bounds, displays: Bounds[]): Bounds {
  const fits = displays.some(a => bounds.x >= a.x && bounds.y >= a.y && bounds.x + bounds.width <= a.x + a.width && bounds.y + bounds.height <= a.y + a.height)
  if (fits || !displays.length) return bounds
  const a = displays[0]
  const width = Math.min(bounds.width, a.width)
  const height = Math.min(bounds.height, a.height)
  return { x: a.x + Math.max(0, a.width - width - 24), y: a.y + Math.min(24, Math.max(0, a.height - height)), width, height }
}
