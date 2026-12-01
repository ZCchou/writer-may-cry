import { ranks, type Rank } from '../shared/types'

export class PromotionFeedback {
  private previous = 0
  observe(rank: Rank, _time: number, enabled: boolean): { rank: Rank; audible: boolean } | null {
    const current = ranks.indexOf(rank)
    const promoted = current > this.previous
    this.previous = current
    if (!enabled || !promoted) return null
    return { rank, audible: true }
  }
  reset(): void { this.previous = 0 }
}
