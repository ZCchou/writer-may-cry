import { scoringSchema, type ScoringSettings } from '../shared/settings'
import { ranks, type ScoreSnapshot } from '../shared/types'

export class ScoreEngine {
  private settings: ScoringSettings
  private events: number[] = []
  private head = 0
  constructor(settings: ScoringSettings) { this.settings = scoringSchema.parse(settings) }
  record(time: number): void { this.events.push(time) }
  reset(): void { this.events = []; this.head = 0 }
  configure(settings: ScoringSettings): void { this.settings = scoringSchema.parse(settings); this.reset() }
  snapshot(time: number): ScoreSnapshot {
    const { windowMinutes, thresholds } = this.settings
    const boundary = time - windowMinutes * 60000
    while (this.head < this.events.length && this.events[this.head] <= boundary) this.head++
    if (this.head > 4096 && this.head > this.events.length / 2) {
      this.events = this.events.slice(this.head); this.head = 0
    }
    const count = this.events.length - this.head
    const rate = count / windowMinutes
    let index = count ? 1 : 0
    for (let i = 0; i < thresholds.length; i++) if (rate >= thresholds[i]) index = i + 2
    const lower = index >= 2 ? thresholds[index - 2] * windowMinutes : 0
    const nextCount = index === 0 ? 1 : index === 7 ? null : thresholds[index - 1] * windowMinutes
    return {
      count, rate, rank: ranks[index], nextCount,
      energy: count ? Math.max(0, Math.min(1, 1 - (time - this.events[this.events.length - 1]) / (windowMinutes * 60000))) : 0,
      progress: nextCount === null ? 1 : Math.max(0, Math.min(1, (count - lower) / (nextCount - lower)))
    }
  }
}
