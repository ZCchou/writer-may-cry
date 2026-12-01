import { ScoreEngine } from './scoring'
import type { ScoringSettings } from '../shared/settings'
import type { ScoreSnapshot } from '../shared/types'

export class Session {
  private readonly engine: ScoreEngine
  private running = false
  private suspended = false
  constructor(settings: ScoringSettings) { this.engine = new ScoreEngine(settings) }
  record(time: number): { before: ScoreSnapshot; after: ScoreSnapshot } | null {
    if (!this.running || this.suspended) return null
    const before = this.engine.snapshot(time)
    this.engine.record(time)
    return { before, after: this.engine.snapshot(time) }
  }
  setRunning(value: boolean): void { this.running = value; this.engine.reset() }
  suspend(): void { this.suspended = true; this.engine.reset() }
  resume(): void { this.suspended = false; this.engine.reset() }
  reset(): void { this.engine.reset() }
  configure(settings: ScoringSettings): void { this.engine.configure(settings) }
  snapshot(time: number) { return { ...this.engine.snapshot(time), running: this.running, suspended: this.suspended } }
}
