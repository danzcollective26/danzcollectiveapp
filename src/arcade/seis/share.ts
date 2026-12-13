/** SE-SHARE: a 1080×1350 picture of the table's result and joke awards, made on a canvas in the browser. */
export type ShareCard = { title: string; subtitle: string; awards: { icon: string; title: string; who: string }[]; footer: string }

export async function shareResult(card: ShareCard) {
  const canvas = document.createElement('canvas')
  canvas.width = 1080; canvas.height = 1350
  const g = canvas.getContext('2d')
  if (!g) return 'none'
  const bg = g.createRadialGradient(540, 520, 60, 540, 620, 900)
  bg.addColorStop(0, '#1d3a2c'); bg.addColorStop(0.5, '#12241c'); bg.addColorStop(1, '#080a09')
  g.fillStyle = bg; g.fillRect(0, 0, 1080, 1350)
  const colors = ['#e8c46a', '#c8f04a', '#ff5c8a', '#9b7dff', '#35c6d8']
  colors.forEach((color, i) => { g.fillStyle = color; g.fillRect(i * 216, 0, 216, 14); g.fillRect(i * 216, 1336, 216, 14) })
  g.textAlign = 'center'
  g.fillStyle = '#c8f04a'; g.font = '900 54px system-ui, sans-serif'; g.fillText('SEIS', 540, 120)
  g.fillStyle = '#fbf6e9'; g.font = 'italic 600 30px Georgia, serif'; g.fillText('Seis in the morning', 540, 168)
  g.fillStyle = '#fbf6e9'; g.font = '900 72px system-ui, sans-serif'
  wrap(g, card.title, 540, 300, 960, 80)
  g.fillStyle = '#c8d6cb'; g.font = '600 34px system-ui, sans-serif'; g.fillText(card.subtitle, 540, 420)
  card.awards.slice(0, 4).forEach((award, i) => {
    const x = i % 2 ? 560 : 80, y = 500 + Math.floor(i / 2) * 330
    g.fillStyle = '#2a2210'; roundRect(g, x, y, 440, 290, 28); g.fill()
    g.strokeStyle = '#e8c46a88'; g.lineWidth = 3; roundRect(g, x, y, 440, 290, 28); g.stroke()
    g.font = '80px system-ui, sans-serif'; g.fillText(award.icon, x + 220, y + 105)
    g.fillStyle = '#e8c46a'; g.font = '900 28px system-ui, sans-serif'; wrap(g, award.title, x + 220, y + 165, 400, 34)
    g.fillStyle = '#fbf6e9'; g.font = '800 32px system-ui, sans-serif'; g.fillText(award.who, x + 220, y + 255)
  })
  g.fillStyle = '#fbf6e9'; g.font = '800 30px system-ui, sans-serif'; g.fillText(card.footer, 540, 1250)
  g.fillStyle = '#c8f04a'; g.font = '900 30px system-ui, sans-serif'; g.fillText('DANZ COLLECTIVE', 540, 1296)
  const blob = await new Promise<Blob | null>(resolve => canvas.toBlob(resolve, 'image/png'))
  if (!blob) return 'none'
  const file = new File([blob], 'seis-resultado.png', { type: 'image/png' })
  if (navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file], title: 'SEIS', text: card.title }); return 'shared' } catch { return 'cancelled' }
  }
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url; link.download = 'seis-resultado.png'; link.click()
  window.setTimeout(() => URL.revokeObjectURL(url), 2000)
  return 'downloaded'
}
function roundRect(g: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath()
}
function wrap(g: CanvasRenderingContext2D, text: string, x: number, y: number, width: number, line: number) {
  const words = text.split(' ')
  let row = '', dy = 0
  for (const word of words) {
    const test = row ? `${row} ${word}` : word
    if (g.measureText(test).width > width && row) { g.fillText(row, x, y + dy); row = word; dy += line } else row = test
  }
  g.fillText(row, x, y + dy)
}
