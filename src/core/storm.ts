import type { Rank } from '../shared/types'

export class StormCombo {
  private inSSS = false
  private extra = 0
  private fired = false
  observeRank(rank: Rank): void { if (rank !== 'SSS') this.reset() }
  press(rank: Rank): boolean {
    this.observeRank(rank)
    if (rank !== 'SSS') return false
    if (!this.inSSS) { this.inSSS = true; return false }
    if (this.fired) return false
    this.extra++
    if (this.extra < 25) return false
    this.fired = true
    return true
  }
  reset(): void { this.inSSS = false; this.extra = 0; this.fired = false }
  progress() { return { extra: this.extra, target: 25, fired: this.fired } }
}
