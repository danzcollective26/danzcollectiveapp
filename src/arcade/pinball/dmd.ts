/**
 * DANZ PINBALL · dot-matrix score display (128×32 dots, amber, like classic tables). Text is drawn into a
 * tiny offscreen canvas and every lit pixel becomes a dot. It only repaints when its content changes
 * or while a long message scrolls.
 */
const COLS = 128, ROWS = 32

export type DmdContent = { big: string; small: string; scroll?: string }

export function createDmd(canvas: HTMLCanvasElement) {
  const ctx = canvas.getContext('2d')!
  const src = document.createElement('canvas'); src.width = COLS; src.height = ROWS
  const sctx = src.getContext('2d', { willReadFrequently: true })!
  const grid = document.createElement('canvas'), dot = document.createElement('canvas')
  let pitch = 3, key = ''

  function resize(cssW: number) {
    const dpr = Math.min(2.5, window.devicePixelRatio || 1)
    pitch = Math.max(2, Math.floor(cssW * dpr / COLS))
    canvas.width = COLS * pitch; canvas.height = ROWS * pitch
    canvas.style.width = `${canvas.width / dpr}px`; canvas.style.height = `${canvas.height / dpr}px`
    const r = pitch * 0.42
    dot.width = dot.height = pitch
    const d = dot.getContext('2d')!; d.clearRect(0, 0, pitch, pitch)
    d.fillStyle = '#ffb04a'; d.shadowColor = '#ff8a1f'; d.shadowBlur = pitch * 0.5; d.beginPath(); d.arc(pitch / 2, pitch / 2, r, 0, Math.PI * 2); d.fill()
    grid.width = canvas.width; grid.height = canvas.height
    const g = grid.getContext('2d')!; g.fillStyle = '#120a05'; g.fillRect(0, 0, grid.width, grid.height); g.fillStyle = '#2a1607'
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) { g.beginPath(); g.arc(x * pitch + pitch / 2, y * pitch + pitch / 2, r * 0.8, 0, Math.PI * 2); g.fill() }
    key = ''
  }

  function draw(c: DmdContent, now: number) {
    const scrolling = Boolean(c.scroll)
    const k = scrolling ? `${c.scroll}|${Math.floor(now / 40)}` : `${c.big}|${c.small}`
    if (k === key || !grid.width) return
    key = k
    sctx.fillStyle = '#000'; sctx.fillRect(0, 0, COLS, ROWS); sctx.fillStyle = '#fff'; sctx.textBaseline = 'middle'
    if (scrolling) {
      sctx.font = '900 14px "Arial Black", Impact, sans-serif'
      const w = sctx.measureText(c.scroll!).width
      if (w <= COLS - 4) { sctx.textAlign = 'center'; sctx.fillText(c.scroll!, COLS / 2, ROWS / 2 + 1) }
      else { sctx.textAlign = 'left'; const span = w + COLS * 0.6, x = COLS - ((now / 22) % span); sctx.fillText(c.scroll!, x, ROWS / 2 + 1) }
    } else {
      sctx.textAlign = 'center'
      sctx.font = '900 17px "Arial Black", Impact, sans-serif'; sctx.fillText(c.big, COLS / 2, 11)
      sctx.font = '700 9px system-ui, sans-serif'; sctx.fillText(c.small, COLS / 2, 26)
    }
    const px = sctx.getImageData(0, 0, COLS, ROWS).data
    ctx.drawImage(grid, 0, 0)
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) if (px[(y * COLS + x) * 4] > 110) ctx.drawImage(dot, x * pitch, y * pitch)
  }

  return { resize, draw }
}
