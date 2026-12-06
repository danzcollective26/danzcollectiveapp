import { useEffect, useRef, useState } from 'react'
import { GROOVE_MAX_LATENCY, latencyFromTaps } from './groove'

const CLICKS = 8, INTERVAL = 0.5, LEAD = 0.6

/**
 * Audio sync for Scratch Session. Eight clicks play; the player taps on each one they hear. The delay between
 * the scheduled click and the tap is the output latency of this phone and headphones (Bluetooth adds a lot).
 */
export default function GrooveCalibration({ latency, onChange }: { latency: number; onChange: (ms: number) => void }) {
  const [running, setRunning] = useState(false), [count, setCount] = useState(0), [note, setNote] = useState('')
  const context = useRef<AudioContext | null>(null), clicks = useRef<number[]>([]), taps = useRef<number[]>([]), timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); void context.current?.close().catch(() => undefined) }, [])

  const start = async () => {
    try {
      const audio = context.current ?? new AudioContext(); context.current = audio
      await audio.resume()
      const begin = audio.currentTime + LEAD, perfNow = performance.now(), ctxNow = audio.currentTime
      clicks.current = []; taps.current = []; setCount(0); setNote('Toca el botón grande con cada clic que oigas.'); setRunning(true)
      for (let i = 0; i < CLICKS; i++) {
        const at = begin + i * INTERVAL, osc = audio.createOscillator(), gain = audio.createGain()
        osc.frequency.value = i % 4 ? 880 : 1320; gain.gain.setValueAtTime(.0001, at); gain.gain.exponentialRampToValueAtTime(.5, at + .004); gain.gain.exponentialRampToValueAtTime(.0001, at + .08)
        osc.connect(gain).connect(audio.destination); osc.start(at); osc.stop(at + .1)
        clicks.current.push(perfNow + (at - ctxNow) * 1000)
      }
      timer.current = setTimeout(finish, (LEAD + CLICKS * INTERVAL + .6) * 1000)
    } catch { setNote('Este navegador no deja reproducir el clic. Ajusta el retardo a mano.') }
  }
  const tap = () => {
    if (!running) return
    const now = performance.now(), nearest = clicks.current.reduce((best, at) => Math.abs(now - at) < Math.abs(now - best) ? at : best, Number.POSITIVE_INFINITY)
    taps.current.push(now - nearest); setCount(taps.current.length)
  }
  function finish() {
    setRunning(false)
    const measured = latencyFromTaps(taps.current)
    if (measured === null) { setNote('No hubo suficientes toques. Prueba otra vez con calma.'); return }
    onChange(measured); setNote(`Retardo medido: ${measured} ms. Ya está guardado.`)
  }
  const step = (delta: number) => onChange(Math.max(0, Math.min(GROOVE_MAX_LATENCY, latency + delta)))
  return <div className="gn-calibration">
    <h3>SINCRONÍA DE AUDIO</h3>
    <p>Si en Scratch Session marcas «a tiempo» y el juego dice que llegas tarde, tu móvil o tus auriculares retrasan el sonido. Mídelo o ajústalo.</p>
    <div className="gn-calibration-row" role="group" aria-label="Retardo de audio">
      <button type="button" onClick={() => step(-10)} disabled={latency <= 0} aria-label="Restar 10 milisegundos">−10</button>
      <output aria-live="polite"><b>{latency}</b> ms</output>
      <button type="button" onClick={() => step(10)} disabled={latency >= GROOVE_MAX_LATENCY} aria-label="Sumar 10 milisegundos">+10</button>
    </div>
    {running
      ? <button type="button" className="gn-calibration-tap" onPointerDown={event => { event.preventDefault(); tap() }} onKeyDown={event => { if (event.key === ' ' || event.key === 'Enter') { event.preventDefault(); tap() } }}>¡TOCA AL CLIC! <small>{count}/{CLICKS}</small></button>
      : <button type="button" className="gn-calibration-start" onClick={() => { void start() }}>MEDIR CON 8 CLICS</button>}
    {note && <small role="status">{note}</small>}
  </div>
}
