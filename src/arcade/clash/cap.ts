const STEP = 1000 / 60

/**
 * A 120 Hz screen paints every other time: the fight has 60 steps a second, and the phone stays cooler
 * and lasts longer. At 90 or 100 Hz it paints them all, because skipping would leave some pictures twice as long.
 */
export class Cap {
  private last = 0
  private drawn = 0
  private gap = STEP
  skip(now: number) {
    const gap = now - this.last; this.last = now
    if (gap > 0 && gap < 100) this.gap += (gap - this.gap) * 0.1
    if (this.gap < 9.2 && now - this.drawn < STEP - 3) return true
    this.drawn = now; return false
  }
}
