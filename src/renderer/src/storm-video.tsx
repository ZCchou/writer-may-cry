import { useEffect, useRef } from 'react'

/** Turn the supplied black-backed clip into real transparent pixels for the desktop overlay. */
export function StormVideo({ source, startedAt }: { source: string; startedAt: number }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const target = canvas.current
    const context = target?.getContext('2d', { willReadFrequently: true })
    if (!target || !context) return
    const video = document.createElement('video')
    video.muted = true
    video.crossOrigin = 'anonymous'
    video.playsInline = true
    video.preload = 'auto'
    let stopped = false
    let frame = 0
    let startTimer: ReturnType<typeof setTimeout> | undefined
    const draw = () => {
      if (stopped || video.readyState < 2) return
      context.drawImage(video, 0, 0, target.width, target.height)
      const pixels = context.getImageData(0, 0, target.width, target.height)
      for (let i = 0; i < pixels.data.length; i += 4) {
        const light = Math.max(pixels.data[i], pixels.data[i + 1], pixels.data[i + 2])
        // An additive matte keeps the coloured slash edges and removes the black plate.
        if (light <= 8) { pixels.data[i + 3] = 0; continue }
        const alpha = light * Math.min(1, (light - 8) / 20)
        for (let c = 0; c < 3; c++) pixels.data[i + c] = Math.min(255, pixels.data[i + c] * 255 / light)
        pixels.data[i + 3] = alpha
      }
      context.putImageData(pixels, 0, 0)
      if (!video.ended) frame = video.requestVideoFrameCallback(draw)
    }
    const start = () => {
      if (stopped) return
      const offset = Math.max(0, (Date.now() - startedAt) / 1000)
      if (offset >= video.duration) return
      video.currentTime = offset
      void video.play().then(() => { if (!stopped) frame = video.requestVideoFrameCallback(draw) }).catch(() => {})
    }
    video.onloadedmetadata = () => {
      if (stopped) return
      target.width = video.videoWidth
      target.height = video.videoHeight
      const delay = startedAt - Date.now()
      if (delay > 0) startTimer = setTimeout(start, delay)
      else start()
    }
    video.src = source
    return () => {
      stopped = true
      clearTimeout(startTimer)
      video.cancelVideoFrameCallback(frame)
      video.pause()
      video.removeAttribute('src')
      video.load()
      context.clearRect(0, 0, target.width, target.height)
    }
  }, [source, startedAt])
  return <canvas ref={canvas} className="storm-video" aria-hidden="true" />
}
