import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import type { AppSnapshot } from '../../shared/types'
import { AudioVoices } from './audio-voices'
import { createGlassFracture } from './glass-fracture'
import { StormVideo } from './storm-video'
import { useSystemReducedMotion } from './use-reduced-motion'
import { STORM_INTRO_MS, STORM_VISUAL_DURATION_MS } from '../../shared/storm-timing'

const glass = createGlassFracture()

export function StormScene({ state }: { state: AppSnapshot }) {
  const systemReduced = useSystemReducedMotion()
  const reduced = state.settings.appearance.reduceMotion || systemReduced
  const event = state.stormEvent
  // Fix the initial seek offset for this scene; live score updates must not
  // keep advancing the CSS delay on top of the animation's own clock.
  const elapsed = useMemo(() => event ? Date.now() - event.startedAt - STORM_INTRO_MS : 0, [event?.id, event?.startedAt])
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
  return <div key={event.id} className={`storm-scene ${reduced ? 'storm-reduced' : ''}`}
    style={{ '--scene-duration': `${STORM_VISUAL_DURATION_MS}ms`, '--scene-delay': `${-elapsed}ms` } as CSSProperties} aria-hidden="true">
    {state.theme.STORM?.video && !reduced
      ? <StormVideo source={state.theme.STORM.video} startedAt={event.startedAt + STORM_INTRO_MS} />
      : <div className="storm-video-fallback" />}
    <div className="storm-fracture"><svg viewBox="0 0 100 100" preserveAspectRatio="none">
      <defs><linearGradient id="glass-tint" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#d6eaff" stopOpacity="0.26" /><stop offset="0.5" stopColor="#9c7fe3" stopOpacity="0.08" /><stop offset="1" stopColor="#f2f4ff" stopOpacity="0.32" /></linearGradient></defs>
      {glass.fragments.map((piece, i) => <polygon key={i} className="glass-fragment" points={piece.points.map(p => p.join(',')).join(' ')} style={{ '--throw-x': `${piece.dx}vw`, '--throw-y': `${piece.dy}vh`, '--piece-rotation': `${piece.rotation}deg`, animationDelay: `${piece.delay - elapsed}ms` } as CSSProperties} />)}
      <g className="glass-cracks" style={{ animationDelay: `${3480 - elapsed}ms` }}>{glass.cracks.map((path, i) => <path key={i} d={path} />)}</g>
      <circle className="glass-impact" cx="49" cy="47" r="1.8" style={{ animationDelay: `${3450 - elapsed}ms` }} />
    </svg></div>
    <div className="storm-vignette" />
  </div>
}
