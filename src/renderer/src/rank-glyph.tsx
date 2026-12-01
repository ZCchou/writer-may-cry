import { useId, useState } from 'react'
import type { Rank } from '../../shared/types'

/** Gray metal stays visible; a luminance mask lights the inset without flattening the bevel. */
export function RankGlyph({ rank, source, energy, reduceMotion }: {
  rank: Rank; source?: string; energy: number; reduceMotion: boolean
}) {
  const id = useId().replace(/:/g, '')
  const [failedSource, setFailedSource] = useState<string>()
  const image = source && source !== failedSource ? source : undefined
  const level = Math.max(0, Math.min(1, energy))
  const y = (1 - level) * 128
  const glyph = image
    ? <image href={image} width="240" height="128" preserveAspectRatio="xMidYMid meet" onError={() => setFailedSource(source)} />
    : <text x="120" y="108" textAnchor="middle" fontFamily="Georgia, serif" fontStyle="italic" fontWeight="bold" fontSize={rank.length > 2 ? 77 : 104}>{rank === 'READY' ? '—' : rank}</text>
  return <svg className={`rank-glyph ${reduceMotion ? 'glyph-reduced' : ''}`} viewBox="0 0 240 128" role="img" aria-label={`${rank} 评级`} data-energy={level.toFixed(4)}>
    <defs>
      <filter id={`${id}-inset`} colorInterpolationFilters="sRGB">
        <feColorMatrix type="matrix" values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  .2126 .7152 .0722 0 0" />
        <feComponentTransfer><feFuncA type="table" tableValues="0 0 0 1 1 1 0 0 0" /></feComponentTransfer>
      </filter>
      <mask id={`${id}-mask`} maskUnits="userSpaceOnUse" x="0" y="0" width="240" height="128" style={{ maskType: 'alpha' }}>
        <g filter={image ? `url(#${id}-inset)` : undefined} fill="white">{glyph}</g>
      </mask>
      <linearGradient id={`${id}-energy`} x1="0" y1="1" x2=".35" y2="0">
        <stop offset="0" stopColor="var(--energy-deep)" /><stop offset=".5" stopColor="var(--energy-color)" /><stop offset="1" stopColor="var(--energy-light)" />
      </linearGradient>
    </defs>
    <g className="glyph-metal" fill="#686c75">{glyph}</g>
    <g mask={`url(#${id}-mask)`} className="glyph-energy">
      <rect x="0" y={y} width="240" height={128 - y} fill={`url(#${id}-energy)`} />
      {level > 0 && <path className="glyph-surface" d="M-40 0 Q-20 -3 0 0 T40 0 T80 0 T120 0 T160 0 T200 0 T240 0 T280 0" transform={`translate(0 ${y})`} fill="none" stroke="var(--energy-light)" strokeWidth="1.6" />}
    </g>
  </svg>
}
