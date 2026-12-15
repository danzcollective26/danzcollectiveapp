export type Side = 'left' | 'right'

// A quick touch must complete the upward stroke even between animation frames.
// Count simulation steps so a slow frame has the same physical effect.
export function createFlipperInput() {
  const sources = { left: new Set<string>(), right: new Set<string>() }
  const pulse = { left: 0, right: 0 }
  return {
    press(side: Side, source: string) {
      if (!sources[side].has(source)) pulse[side] = 8
      sources[side].add(source)
    },
    release(side: Side, source: string, cancelled = false) {
      if (!sources[side].delete(source)) return
      if (cancelled && !sources[side].size) pulse[side] = 0
    },
    step(side: Side) {
      const pressed = sources[side].size > 0 || pulse[side] > 0
      if (pulse[side]) pulse[side]--
      return pressed
    },
    clear() {
      sources.left.clear(); sources.right.clear()
      pulse.left = pulse.right = 0
    },
  }
}
