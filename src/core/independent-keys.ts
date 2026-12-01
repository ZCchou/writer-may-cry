export class IndependentKeys {
  private readonly held = new Set<number>()
  down(key: number): boolean {
    if (this.held.has(key)) return false
    this.held.add(key)
    return true
  }
  up(key: number): void { this.held.delete(key) }
  // Darwin flags-changed events are transitions, not autorepeat. libuiohook may
  // label a release as down when the opposite modifier remains held.
  modifierTransition(key: number): boolean {
    if (this.held.has(key)) { this.held.delete(key); return false }
    this.held.add(key)
    return true
  }
  clear(): void { this.held.clear() }
}
