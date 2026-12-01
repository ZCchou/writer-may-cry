import { describe, expect, it } from 'vitest'
import { AudioVoices, type Voice } from '../../src/renderer/src/audio-voices'

class MediaFixture extends EventTarget implements Voice {
  volume = 1
  playing = false
  constructor(readonly source: string) { super() }
  async play() { this.playing = true }
  pause() { this.playing = false }
}
describe('polyphonic audio', () => {
  it('keeps the previous announcement playing when the next one starts, and stops all on mute', async () => {
    const media: MediaFixture[] = []
    const voices = new AudioVoices(source => { const v = new MediaFixture(source); media.push(v); return v })
    await voices.play('C.mp3', 0.4)
    await voices.play('B.mp3', 0.4)
    expect(media.map(v => v.playing)).toEqual([true, true])
    expect(media.map(v => v.volume)).toEqual([0.4, 0.4])
    voices.setVolume(0)
    expect(media.map(v => v.volume)).toEqual([0, 0])
    voices.stop()
    expect(media.map(v => v.playing)).toEqual([false, false])
  })
})
