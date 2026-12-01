import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import type { AppSnapshot } from '../../shared/types'
import { AudioVoices } from './audio-voices'
import { createGlassFracture } from './glass-fracture'

const glass = createGlassFracture()

const cuts = Array.from({ length: 17 }, (_, i) => ({
  angle: [-34, 27, -62, 48, -13, 72, -47, 16, 57, -76, 36, -22, 65, 5, -55, 41, -8][i],
  x: 12 + (i * 29) % 76, y: 10 + (i * 37) % 80, delay: 350 + i * 100
}))

export function StormScene({ state }: { state: AppSnapshot }) {
  const event = state.stormEvent
  // Fix the initial seek offset for this scene; live score updates must not
  // keep advancing the CSS delay on top of the animation's own clock.
  const elapsed = useMemo(() => event ? Math.max(0, Date.now() - event.startedAt) : 0, [event?.id, event?.startedAt])
  const [visible, setVisible] = useState(false)
  const voices = useRef(new AudioVoices(source => new Audio(source)))
  const lastEvent = useRef(0)
  const displayId = Number(location.hash.slice('#storm-'.length))
  const source = state.theme.STORM?.audio
  const { enabled, acknowledged, volume } = state.settings.audio
  useEffect(() => {
    if (!event || !state.settings.effects.stormEnabled) { setVisible(false); voices.current.stop(); return }
    const remaining = event.durationMs - (Date.now() - event.startedAt)
    if (remaining <= 0) { setVisible(false); return }
    setVisible(true)
    const timeout = setTimeout(() => { setVisible(false); voices.current.stop() }, remaining)
    if (lastEvent.current !== event.id) {
      lastEvent.current = event.id
      if (displayId === event.primaryDisplayId && source && enabled && acknowledged) void voices.current.play(source, volume)
    }
    return () => clearTimeout(timeout)
  }, [event?.id, event?.startedAt, event?.durationMs, event?.primaryDisplayId, state.settings.effects.stormEnabled, displayId, source, enabled, acknowledged, volume])
  useEffect(() => { if (!enabled) voices.current.stop() }, [enabled])
  useEffect(() => { voices.current.setVolume(volume) }, [volume])
  useEffect(() => { const pool = voices.current; return () => pool.stop() }, [])
  if (!visible || !event) return null
  return <div key={event.id} className={`storm-scene ${state.settings.appearance.reduceMotion ? 'storm-reduced' : ''}`}
    style={{ '--scene-duration': `${event.durationMs}ms`, '--scene-delay': `${-elapsed}ms` } as CSSProperties} aria-hidden="true">
    <div className="storm-veil" />
    <div className="storm-aura" />
    <div className="storm-sigil"><svg viewBox="0 0 400 400"><circle cx="200" cy="200" r="138" /><circle cx="200" cy="200" r="150" /><path d="M200 35L342 282H58Z M200 365L58 118H342Z M30 200H370 M200 30V370" /></svg></div>
    <div className="storm-cuts">{cuts.map((cut, i) => <div key={i} className="storm-cut" style={{ left: `${cut.x}%`, top: `${cut.y}%`, '--angle': `${cut.angle}deg`, animationDelay: `${cut.delay - elapsed}ms` } as CSSProperties}><i /></div>)}</div>
    <div className="storm-shards">{Array.from({ length: 12 }, (_, i) => <i key={i} style={{ '--shard-angle': `${i * 30}deg`, '--shard-distance': `${100 + (i % 3) * 40}vh` } as CSSProperties} />)}</div>
    <div className="storm-caption"><span>SSS · LIMIT BREAK</span><strong>JUDGEMENT<br /><em>CUT END</em></strong><small>次 元 斩 · 终</small></div>
    <div className="storm-fracture"><svg viewBox="0 0 100 100" preserveAspectRatio="none">
      <defs><linearGradient id="glass-tint" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#d6eaff" stopOpacity="0.26" /><stop offset="0.5" stopColor="#9c7fe3" stopOpacity="0.08" /><stop offset="1" stopColor="#f2f4ff" stopOpacity="0.32" /></linearGradient></defs>
      {glass.fragments.map((piece, i) => <polygon key={i} className="glass-fragment" points={piece.points.map(p => p.join(',')).join(' ')} style={{ '--throw-x': `${piece.dx}vw`, '--throw-y': `${piece.dy}vh`, '--piece-rotation': `${piece.rotation}deg`, animationDelay: `${piece.delay - elapsed}ms` } as CSSProperties} />)}
      <g className="glass-cracks" style={{ animationDelay: `${3480 - elapsed}ms` }}>{glass.cracks.map((path, i) => <path key={i} d={path} />)}</g>
      <circle className="glass-impact" cx="49" cy="47" r="1.8" style={{ animationDelay: `${3450 - elapsed}ms` }} />
    </svg></div>
    <div className="storm-vignette" />
  </div>
}
