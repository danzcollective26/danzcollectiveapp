/** v14 TARJETA: a picture of your result to send to the group. Drawn here, on the phone; nothing is uploaded. */
export type ShareLines = { headline: string; circuit: string; time: string | null; detail: string[] }
export function drawShareCard(lines: ShareLines, color = '#d9ff3d'): HTMLCanvasElement {
  const c = document.createElement('canvas'); c.width = 1080; c.height = 1350
  const g = c.getContext('2d'); if (!g) return c
  g.fillStyle = '#0b0716'; g.fillRect(0, 0, 1080, 1350)
  const glow = g.createRadialGradient(540, 420, 40, 540, 420, 760); glow.addColorStop(0, '#3a1d6e'); glow.addColorStop(1, '#0b0716'); g.fillStyle = glow; g.fillRect(0, 0, 1080, 1350)
  g.strokeStyle = color; g.lineWidth = 18; g.strokeRect(40, 40, 1000, 1270)
  g.textAlign = 'center'; g.fillStyle = color; g.font = '900 120px Impact, "Arial Black", system-ui'; g.fillText('DANZPORTER', 540, 230)
  g.fillStyle = '#f4efe0'; g.font = '900 92px Impact, "Arial Black", system-ui'; fit(g, lines.headline, 540, 470, 920)
  g.font = '800 52px system-ui'; fit(g, lines.circuit, 540, 580, 920)
  if (lines.time) { g.fillStyle = color; g.font = '900 150px Impact, "Arial Black", system-ui'; g.fillText(lines.time, 540, 800) }
  g.fillStyle = '#f4efe0'; g.font = '700 44px system-ui'; lines.detail.slice(0, 4).forEach((l, i) => fit(g, l, 540, 940+i*70, 920))
  g.fillStyle = '#b9aede'; g.font = '700 34px system-ui'; g.fillText('ARCADANZ · DANZ Collective', 540, 1250)
  return c
}
function fit(g: CanvasRenderingContext2D, text: string, x: number, y: number, max: number) { g.fillText(text, x, y, max) }
export async function shareCard(lines: ShareLines, color?: string): Promise<'shared' | 'saved' | 'failed'> {
  try {
    const blob = await new Promise<Blob | null>(done => drawShareCard(lines, color).toBlob(done, 'image/png'))
    if (!blob) return 'failed'
    const file = new File([blob], 'danzporter.png', { type: 'image/png' })
    if (navigator.canShare?.({ files: [file] })) { await navigator.share({ files: [file], title: 'DANZPORTER' }); return 'shared' }
    const url = URL.createObjectURL(blob), a = document.createElement('a'); a.href = url; a.download = 'danzporter.png'; a.click(); setTimeout(() => URL.revokeObjectURL(url), 4000)
    return 'saved'
  } catch { return 'failed' }
}
