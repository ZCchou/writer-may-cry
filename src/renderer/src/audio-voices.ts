export interface Voice extends EventTarget { volume: number; play(): Promise<void>; pause(): void }

/** Each play owns its voice; a promotion never interrupts a previous promotion. */
export class AudioVoices {
  private readonly voices = new Set<Voice>()
  constructor(private readonly create: (source: string) => Voice) {}
  async play(source: string, volume: number): Promise<boolean> {
    const voice = this.create(source)
    voice.volume = volume
    this.voices.add(voice)
    const release = () => { this.voices.delete(voice) }
    voice.addEventListener('ended', release, { once: true })
    voice.addEventListener('error', release, { once: true })
    try { await voice.play(); return true }
    catch { this.voices.delete(voice); return false }
  }
  stop(): void { for (const voice of this.voices) voice.pause(); this.voices.clear() }
  setVolume(volume: number): void { for (const voice of this.voices) voice.volume = volume }
}
