import type { Rank } from '../../shared/types'

type Point = readonly [number, number]
// Anchors sit on the matte faces of the seven existing 1254px source emblems.
const anchors: Record<Rank, readonly Point[]> = {
  READY: [], D: [[550, 600], [870, 500], [700, 150]],
  C: [[460, 650], [640, 185], [600, 1060]],
  B: [[550, 650], [870, 400], [880, 810], [530, 230]],
  A: [[583, 600], [835, 600], [770, 210], [710, 605], [890, 850]],
  S: [[450, 500], [820, 730], [670, 590], [640, 170], [580, 1030]],
  SS: [[335, 450], [608, 760], [560, 180], [480, 1040], [735, 615], [930, 890], [835, 780], [860, 430], [820, 1110]],
  SSS: [[270, 480], [430, 210], [515, 800], [375, 1050], [590, 450], [760, 360], [800, 840], [865, 580], [955, 530], [1000, 850], [940, 755]]
}

/** Select matte regions connected to face anchors, never all pixels sharing a brightness. */
export function selectInset(pixels: Uint8ClampedArray, width: number, height: number, seeds: readonly Point[], margin = 3): Uint8ClampedArray {
  const size = width * height
  const distance = new Uint16Array(size)
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const p = y * width + x; const i = p * 4
    const r = pixels[i]; const g = pixels[i + 1]; const b = pixels[i + 2]
    const grey = (r + g + b) / 3
    if (pixels[i + 3] > 32 && grey >= 70 && grey <= 185 && Math.max(r, g, b) - Math.min(r, g, b) < 20) {
      distance[p] = Math.min(x ? distance[p - 1] + 1 : 1, y ? distance[p - width] + 1 : 1)
    }
  }
  for (let y = height - 1; y >= 0; y--) for (let x = width - 1; x >= 0; x--) {
    const p = y * width + x
    if (distance[p]) distance[p] = Math.min(distance[p], x + 1 < width ? distance[p + 1] + 1 : 1, y + 1 < height ? distance[p + width] + 1 : 1)
  }
  const mask = new Uint8ClampedArray(size * 4)
  const seen = new Uint8Array(size)
  const queue = new Int32Array(size)
  let head = 0; let tail = 0
  const visit = (p: number) => {
    if (!seen[p] && distance[p] > margin) { seen[p] = 1; queue[tail++] = p }
  }
  for (const [x, y] of seeds) {
    if (x >= 0 && x < 1 && y >= 0 && y < 1) visit(Math.floor(y * height) * width + Math.floor(x * width))
  }
  while (head < tail) {
    const p = queue[head++]; const x = p % width
    mask.set([255, 255, 255, 255], p * 4)
    if (x) visit(p - 1)
    if (x + 1 < width) visit(p + 1)
    if (p >= width) visit(p - width)
    if (p + width < size) visit(p + width)
  }
  return mask
}

const cache = new Map<string, Promise<string>>()
export function loadInset(source: string, rank: Rank): Promise<string> {
  const key = `${rank}:${source}`
  const cached = cache.get(key)
  if (cached) return cached
  const result = (async () => {
    const image = new Image()
    image.crossOrigin = 'anonymous'; image.src = source
    await image.decode()
    const canvas = document.createElement('canvas')
    canvas.width = image.naturalWidth; canvas.height = image.naturalHeight
    const context = canvas.getContext('2d', { willReadFrequently: true })!
    context.drawImage(image, 0, 0)
    const data = context.getImageData(0, 0, canvas.width, canvas.height)
    const seeds = anchors[rank].map(([x, y]) => [x / 1254, y / 1254] as const)
    data.data.set(selectInset(data.data, canvas.width, canvas.height, seeds))
    context.putImageData(data, 0, 0)
    return canvas.toDataURL('image/png')
  })()
  cache.set(key, result)
  void result.catch(() => cache.delete(key))
  return result
}
