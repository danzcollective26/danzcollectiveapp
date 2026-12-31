import { ROOMS } from './rooms'

/** The picture to send to the crew: the room as it was, the score and who came along. Drawn here, never uploaded. */
export async function shareCard(o: { stage: HTMLCanvasElement | null; score: number; rooms: number; won: boolean; room: number; faces: readonly string[] }): Promise<'shared' | 'saved' | 'cancelled' | 'failed'> {
  try {
    const c = document.createElement('canvas'), W = c.width = 1080, H = c.height = 1350, g = c.getContext('2d')!, theme = ROOMS[o.room].theme
    g.fillStyle = theme.floor; g.fillRect(0, 0, W, H)
    if (o.stage?.width) { const k = Math.max(W / o.stage.width, H / o.stage.height), w = o.stage.width * k, h = o.stage.height * k; g.drawImage(o.stage, (W - w) / 2, (H - h) / 2, w, h) }
    const shade = g.createLinearGradient(0, 0, 0, H); shade.addColorStop(0, '#07040fd9'); shade.addColorStop(.32, '#07040f22'); shade.addColorStop(.55, '#07040f66'); shade.addColorStop(.8, '#07040ff2'); g.fillStyle = shade; g.fillRect(0, 0, W, H)
    const load = (src: string) => new Promise<HTMLImageElement | null>(done => { const i = new Image(); i.onload = () => done(i); i.onerror = () => done(null); i.src = src })
    const [tech, ...people] = await Promise.all(['/arcade/jack/tecnico-head.webp', ...o.faces.slice(0, 6)].map(load))
    const text = (t: string, x: number, y: number, size: number, fill: string, edge = '#0b0716', align: CanvasTextAlign = 'left') => { g.font = `400 ${size}px 'Jack Anton',Impact,'Arial Narrow',sans-serif`; g.textAlign = align; g.lineJoin = 'round'; g.lineWidth = size * .16; g.strokeStyle = edge; g.strokeText(t, x, y, W - 120); g.fillStyle = fill; g.fillText(t, x, y, W - 120) }
    text('LA QUE HAS LIAO, JACK', 60, 130, 74, '#fff8e6'); text(o.won ? 'LOCAL ENCENDIDO' : 'LA FUGA', 60, 230, 74, '#d9ff3d')
    people.forEach((p, i) => { if (p) g.drawImage(p, 0, 0, p.width / 3, p.height, 50 + i * 128, 820, 150, 150) })
    if (tech) g.drawImage(tech, W - 330, 760, 280, 280)
    text(o.score.toLocaleString('es-ES'), 56, 1155, 190, '#d9ff3d', '#ff1fc7')
    text(`${o.rooms} ${o.rooms === 1 ? 'SALA ENCENDIDA' : 'SALAS ENCENDIDAS'}`, 60, 1250, 62, '#fff8e6'); text('DANZ', W - 60, 1250, 62, '#fff8e6', '#0b0716', 'right')
    const blob = await new Promise<Blob | null>(done => c.toBlob(done, 'image/jpeg', .9)); if (!blob) return 'failed'
    const file = new File([blob], 'jack-la-fuga.jpg', { type: 'image/jpeg' })
    if (navigator.canShare?.({ files: [file] })) try { await navigator.share({ files: [file], text: 'La que he liao en LA FUGA.' }); return 'shared' } catch (e) { if ((e as Error)?.name === 'AbortError') return 'cancelled' }
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = file.name; a.click(); window.setTimeout(() => URL.revokeObjectURL(a.href), 4000); return 'saved'
  } catch { return 'failed' }
}
