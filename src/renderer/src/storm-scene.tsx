import { useEffect, useRef, useState } from 'react'
import type { AppSnapshot } from '../../shared/types'
import { AudioVoices } from './audio-voices'
import { StormVideo } from './storm-video'
import { useSystemReducedMotion } from './use-reduced-motion'
import { STORM_INTRO_MS } from '../../shared/storm-timing'

export function StormScene({ state }: { state: AppSnapshot }) {
  const systemReduced = useSystemReducedMotion()
  const reduced = state.settings.appearance.reduceMotion || systemReduced
  const event = state.stormEvent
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
  return <div key={event.id} className={`storm-scene ${reduced ? 'storm-reduced' : ''}`} aria-hidden="true">
    {state.theme.STORM?.video && !reduced && <StormVideo source={state.theme.STORM.video} startedAt={event.startedAt + STORM_INTRO_MS} />}
  </div>
}
