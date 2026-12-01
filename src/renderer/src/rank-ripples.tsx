import { useEffect, useMemo, useRef } from 'react'
import { ranks, type Rank } from '../../shared/types'
import { useSystemReducedMotion } from './use-reduced-motion'

// Three closed, slightly uneven ellipses, with a travelling disturbance after a key.
function ringPath(layer: number, elapsed = 0, energy = 0, phase = 0): string {
  const envelope = energy * Math.exp(-elapsed / 240)
  const travel = elapsed / 105
  const points = Array.from({ length: 64 }, (_, i) => {
    const angle = i / 64 * Math.PI * 2
    const uneven = 1 + .035 * Math.sin(angle * 3 + layer * .45) + .022 * Math.cos(angle * 5 - layer * .3)
    const wave = envelope * (.043 * Math.sin(angle * 4 - travel + phase - layer * .8)
      + .025 * Math.cos(angle * 7 + travel * .7 + phase) + .055 * Math.sin(travel - layer * .5))
    return [125 + Math.cos(angle) * (77 + layer * 5.5) * (uneven + wave),
      70 + Math.sin(angle) * (32 + layer * 4) * (uneven + wave * 1.6)]
  })
  const midpoint = (a: number[], b: number[]) => `${((a[0] + b[0]) / 2).toFixed(2)},${((a[1] + b[1]) / 2).toFixed(2)}`
  return `M${midpoint(points[63], points[0])} ` + points.map((p, i) =>
    `Q${p[0].toFixed(2)},${p[1].toFixed(2)} ${midpoint(p, points[(i + 1) % 64])}`).join(' ') + ' Z'
}

export function RankRipples({ rank, inputSequence, revision, active, reduceMotion }: {
  rank: Rank; inputSequence: number; revision: number; active: boolean; reduceMotion: boolean
}) {
  const restingPaths = useMemo(() => Array.from({ length: ranks.indexOf(rank) + 1 }, (_, i) => ringPath(i)), [rank])
  const svg = useRef<SVGSVGElement>(null)
  const previous = useRef({ inputSequence, revision })
  const impulse = useRef({ at: 0, energy: 0, phase: 0 })
  const systemReduced = useSystemReducedMotion()

  useEffect(() => {
    const last = previous.current
    previous.current = { inputSequence, revision }
    const element = svg.current
    const paths = element?.querySelectorAll('path')
    if (!paths || !element) return
    const rest = () => {
      paths.forEach((path, i) => path.setAttribute('d', restingPaths[i]))
      element.style.setProperty('--pulse', '0')
      element.style.setProperty('--shake-x', '0px')
      element.style.setProperty('--shake-y', '0px')
    }
    // Window expiry, pause/reset, settings changes and initial snapshots aren't keys.
    if (!active || reduceMotion || systemReduced || revision !== last.revision || inputSequence <= last.inputSequence) {
      impulse.current.energy = 0
      rest()
      return
    }
    const now = performance.now()
    const old = impulse.current
    const energy = Math.min(1.8, old.energy * Math.exp(-(now - old.at) / 240) + .8 * Math.min(3, inputSequence - last.inputSequence))
    const phase = old.phase + .7 * (inputSequence - last.inputSequence)
    impulse.current = { at: now, energy, phase }
    let frame = 0
    const draw = (time: number) => {
      const elapsed = time - now
      if (elapsed >= 950) { rest(); return }
      const pulse = energy * Math.exp(-elapsed / 210)
      element.style.setProperty('--pulse', String(Math.min(1, pulse)))
      element.style.setProperty('--shake-x', `${Math.sin(elapsed / 23 + phase) * pulse * 2.5}px`)
      element.style.setProperty('--shake-y', `${Math.cos(elapsed / 31 + phase) * pulse * 1.8}px`)
      paths.forEach((path, i) => path.setAttribute('d', ringPath(i, elapsed, energy, phase)))
      frame = requestAnimationFrame(draw)
    }
    draw(now)
    return () => cancelAnimationFrame(frame)
  }, [inputSequence, revision, active, reduceMotion, systemReduced, restingPaths])

  return <svg ref={svg} className="rank-ripples" viewBox="0 0 250 170" aria-hidden="true">
    <g transform="rotate(-14 125 70)">
      <ellipse className="rank-glow" cx="125" cy="70" rx="98" ry="49" />
      {restingPaths.map((d, i) => <path key={i} d={d} style={{ opacity: .72 - i * .065 }} />)}
    </g>
  </svg>
}
