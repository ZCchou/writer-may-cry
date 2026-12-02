import { useEffect, useId, useRef, useState } from 'react'
import type { Rank } from '../../shared/types'
import { useSystemReducedMotion } from './use-reduced-motion'
import { loadInset } from './glyph-inset'

/** Retain the metal rim and composite rising, overlapping smoke inside the inset. */
export function RankGlyph({ rank, source, energy, inputSequence, reduceMotion }: {
  rank: Rank; source?: string; energy: number; inputSequence: number; reduceMotion: boolean
}) {
  const id = useId().replace(/:/g, '')
  const [failedSource, setFailedSource] = useState<string>()
  const image = source && source !== failedSource ? source : undefined
  const [inset, setInset] = useState<{ source: string; rank: Rank; mask: string }>()
  useEffect(() => {
    let alive = true
    if (image) void loadInset(image, rank).then(mask => {
      if (alive) setInset({ source: image, rank, mask })
    }).catch(() => { /* Keep the original metal visible if the mask cannot load. */ })
    return () => { alive = false }
  }, [image, rank])
  const mask = inset?.source === image && inset?.rank === rank ? inset.mask : undefined
  const level = Math.max(0, Math.min(1, energy))
  const svg = useRef<SVGSVGElement>(null)
  const front = useRef<SVGLinearGradientElement>(null)
  const charge = useRef(0)
  const reduced = useSystemReducedMotion() || reduceMotion
  const [bursts, setBursts] = useState<{ id: number; at: number }[]>([])
  const lastInput = useRef(inputSequence)
  const charged = level > 0
  useEffect(() => {
    const delta = inputSequence - lastInput.current
    lastInput.current = inputSequence
    if (reduced || !charged) { setBursts([]); return }
    if (delta <= 0) return
    const now = performance.now()
    const added = Array.from({ length: Math.min(3, delta) }, (_, i) => ({ id: inputSequence - i, at: now }))
    setBursts(previous => [...previous.filter(burst => now - burst.at < 1200), ...added].slice(-8))
  }, [inputSequence, reduced, charged])
  useEffect(() => {
    const paint = () => {
      front.current?.setAttribute('gradientTransform', `translate(0 ${140 - charge.current * 184})`)
      svg.current?.setAttribute('data-charge', charge.current.toFixed(4))
    }
    if (reduced) { charge.current = level; paint(); return }
    let frame = 0
    let previous = performance.now()
    const draw = (time: number) => {
      const dt = Math.min(50, time - previous)
      previous = time
      charge.current += (level - charge.current) * (1 - Math.exp(-dt / 180))
      if (Math.abs(level - charge.current) < .00003) charge.current = level
      paint()
      if (charge.current !== level) frame = requestAnimationFrame(draw)
    }
    frame = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(frame)
  }, [level, reduced])
  const glyph = image
    ? <image href={image} width="240" height="128" preserveAspectRatio="xMidYMid meet" onError={() => setFailedSource(source)} />
    : <text x="120" y="108" textAnchor="middle" fontFamily="Georgia, serif" fontStyle="italic" fontWeight="bold" fontSize={rank.length > 2 ? 77 : 104}>{rank === 'READY' ? '—' : rank}</text>
  return <svg ref={svg} className={`rank-glyph ${reduced ? 'glyph-reduced' : ''}`} viewBox="0 0 240 128" role="img" aria-label={`${rank} 评级`} data-energy={level.toFixed(4)}>
    <defs>
      <mask id={`${id}-mask`} maskUnits="userSpaceOnUse" x="0" y="0" width="240" height="128" style={{ maskType: 'alpha' }}>
        {image ? mask && <image href={mask} width="240" height="128" preserveAspectRatio="xMidYMid meet" /> : <g fill="white">{glyph}</g>}
      </mask>
      <linearGradient id={`${id}-energy`} x1="0" y1="1" x2=".35" y2="0">
        <stop offset="0" stopColor="var(--energy-deep)" /><stop offset=".55" stopColor="var(--energy-color)" /><stop offset="1" stopColor="var(--energy-light)" />
      </linearGradient>
      <linearGradient ref={front} id={`${id}-front`} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="0" y2="45" gradientTransform="translate(0 140)">
        <stop offset="0" stopColor="white" stopOpacity="0" /><stop offset=".55" stopColor="white" stopOpacity=".55" /><stop offset="1" stopColor="white" />
      </linearGradient>
      <filter id={`${id}-front-warp`} x="-10%" y="-20%" width="120%" height="140%">
        <feTurbulence type="fractalNoise" baseFrequency=".035 .055" numOctaves="2" seed="7" result="noise" />
        <feDisplacementMap in="SourceGraphic" in2="noise" scale="22" xChannelSelector="R" yChannelSelector="G" />
      </filter>
      <mask id={`${id}-height`} maskUnits="userSpaceOnUse" x="0" y="0" width="240" height="128" style={{ maskType: 'alpha' }}>
        <rect width="240" height="128" fill={`url(#${id}-front)`} filter={`url(#${id}-front-warp)`} />
      </mask>
      {[3, 11].map((seed, i) => <filter key={seed} id={`${id}-smoke-${i}`} filterUnits="userSpaceOnUse" x="-80" y="-80" width="400" height="300" colorInterpolationFilters="sRGB">
        <feTurbulence type="fractalNoise" baseFrequency={i ? '.025 .045' : '.045 .065'} numOctaves="3" seed={seed} result="noise" />
        <feColorMatrix in="noise" type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  1.8 0 0 0 -.35" result="density" />
        <feGaussianBlur in="density" stdDeviation=".7" result="soft-density" />
        <feComposite in="SourceGraphic" in2="soft-density" operator="in" />
      </filter>)}
      <radialGradient id={`${id}-burst`}><stop stopColor="var(--energy-light)" stopOpacity=".8" /><stop offset="1" stopColor="var(--energy-color)" stopOpacity="0" /></radialGradient>
    </defs>
    <g className="glyph-metal" fill="#686c75">{glyph}</g>
    <g mask={`url(#${id}-mask)`} className="glyph-energy" style={{ opacity: level > 0 ? 1 : 0 }}>
      <g mask={`url(#${id}-height)`}>
        {[0, 1].map(layer => <g key={layer} className={`smoke-layer smoke-layer-${layer}`}>
          <rect x="-65" y="-70" width="370" height="280" fill={`url(#${id}-energy)`} filter={`url(#${id}-smoke-${layer})`} />
        </g>)}
        {bursts.map(burst => <g key={burst.id} className="smoke-burst" onAnimationEnd={() => setBursts(current => current.filter(item => item.id !== burst.id))}><ellipse cx={96 + (burst.id % 7) * 8} cy="112" rx="48" ry="32" fill={`url(#${id}-burst)`} /></g>)}
      </g>
    </g>
  </svg>
}
