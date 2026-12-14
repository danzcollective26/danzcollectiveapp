import { DESTRUCTION_WEAPONS, type DestructionWeapon, type DestructionShot } from './GrooveDestruction'

/** Per-weapon tracer (muzzle → aim) and impact. CSS keyframes play once per shot; reduced motion keeps a static flash. */
const rays = Array.from({ length: 12 }, (_, i) => i * 30)
export function DestructionFx({ shot, reduced = false }: { shot: DestructionShot; reduced?: boolean }) {
  const color = DESTRUCTION_WEAPONS[shot.weapon].color
  const { x, y, fromX, fromY } = shot
  const tracer = `M${fromX} ${fromY}L${x} ${y}`
  const angle = Math.atan2(y - fromY, x - fromX) * 180 / Math.PI
  return <g className={`dn-fx dn-fx-${shot.weapon}${reduced ? ' dn-fx-static' : ''}`} data-weapon-fx={shot.weapon} pointerEvents="none">
    {/* muzzle flash */}
    <g transform={`translate(${fromX} ${fromY}) rotate(${angle})`} className="dn-muzzle"><path d="M0-14 34 0 0 14 10 0Z" fill="#fff6d8"/><circle r="16" fill={color} opacity=".7"/></g>
    {shot.weapon === 'laser' && <g className="dn-beam"><path d={`M${x} 760V0`} stroke={color} strokeWidth="46" opacity=".25"/><path d={`M${x} 760V0`} stroke={color} strokeWidth="16" opacity=".7"/><path d={`M${x} 760V0`} stroke="#fff" strokeWidth="5"/></g>}
    {shot.weapon === 'scatter' && <g>{[-12, -6, 0, 6, 12].map(spread => <g key={spread} transform={`rotate(${spread} ${fromX} ${fromY})`}><path className="dn-tracer" d={tracer} stroke={color} strokeWidth="5" strokeLinecap="round" strokeDasharray="14 18"/><circle className="dn-pellet" cx={x} cy={y} r="9" fill="#fff8de" stroke={color} strokeWidth="3"/></g>)}</g>}
    {(shot.weapon === 'blaster' || shot.weapon === 'paint' || shot.weapon === 'flower' || shot.weapon === 'cannon') && <g><path className="dn-tracer" d={tracer} stroke={color} strokeWidth={shot.weapon === 'blaster' ? 9 : 14} strokeLinecap="round" opacity=".55"/><path className="dn-tracer" d={tracer} stroke="#fff" strokeWidth="3" strokeLinecap="round"/></g>}
    {shot.weapon === 'boomerang' && <g><path className="dn-tracer" d={`M${fromX} ${fromY}Q${x + 140} ${(fromY + y) / 2} ${x} ${y}`} fill="none" stroke={color} strokeWidth="8" strokeDasharray="22 12" strokeLinecap="round"/><g className="dn-spin" style={{ transformOrigin: `${x}px ${y}px` }}><circle cx={x} cy={y} r="30" fill="#141217" stroke="#ffce91" strokeWidth="5"/><circle cx={x} cy={y} r="11" fill="#edb74c"/></g></g>}
    {shot.weapon === 'yeppo' && <path className="dn-tracer" d={tracer} stroke={color} strokeWidth="26" strokeLinecap="round" opacity=".35"/>}
    {/* impact */}
    <g className="dn-impact" style={{ transformOrigin: `${x}px ${y}px` }}>
      {shot.weapon === 'blaster' && <><circle cx={x} cy={y} r="26" fill="none" stroke={color} strokeWidth="7"/>{rays.slice(0, 8).map(a => <path key={a} d={`M${x} ${y}l${Math.cos(a * 1.5 * Math.PI / 180) * 44} ${Math.sin(a * 1.5 * Math.PI / 180) * 44}`} stroke="#fff" strokeWidth="4" strokeLinecap="round"/>)}</>}
      {shot.weapon === 'scatter' && <circle cx={x} cy={y} r="70" fill={color} opacity=".22"/>}
      {shot.weapon === 'laser' && <circle cx={x} cy={y} r="40" fill="#fff" opacity=".6"/>}
      {shot.weapon === 'paint' && rays.map((a, i) => { const r = 36 + (i % 3) * 30, px = x + Math.cos(a * Math.PI / 180) * r, py = y + Math.sin(a * Math.PI / 180) * r; return <ellipse key={a} cx={px} cy={py} rx={10 + (i % 3) * 7} ry={15 + (i % 4) * 8} transform={`rotate(${a} ${px} ${py})`} fill={i % 3 === 0 ? '#fce77a' : i % 3 === 1 ? '#86ffd5' : color}/> })}
      {shot.weapon === 'cannon' && <>{[48, 92, 140].map((r, i) => <circle key={r} cx={x} cy={y} r={r} fill="none" stroke={i === 0 ? '#fff' : color} strokeWidth={14 - i * 4} opacity={1 - i * .25}/>)}<text x={x} y={y + 12} className="dn-fx-word" fill="#fff" fontSize="40" textAnchor="middle">BOOM</text></>}
      {shot.weapon === 'boomerang' && <circle cx={x} cy={y} r="70" fill="none" stroke={color} strokeWidth="6" strokeDasharray="10 8"/>}
      {shot.weapon === 'flower' && rays.slice(0, 8).map((a, i) => <ellipse key={a} cx={x} cy={y - 60} rx="18" ry="40" transform={`rotate(${a * 1.5} ${x} ${y})`} fill={i % 2 ? '#fff1af' : '#ffc377'} stroke="#563b3b" strokeWidth="2"/>)}
      {shot.weapon === 'flower' && <circle cx={x} cy={y} r="22" fill="#ffd34d" stroke="#563b3b" strokeWidth="3"/>}
      {shot.weapon === 'yeppo' && <><circle cx={x} cy={y} r="86" fill={color} opacity=".25"/><text x={x} y={y - 64} className="dn-fx-word" fill="#fff2cb" stroke="#2a2a1a" strokeWidth="5" paintOrder="stroke" fontSize="40" textAnchor="middle">¡TOMA!</text></>}
      {shot.hits === 0 && <circle cx={x} cy={y} r="10" fill="#fff" opacity=".7"/>}
    </g>
  </g>
}

/** Badge with the equipped weapon (kept for accessibility and tests); the board turret shows the 3D render. */
export function DestructionWeaponPreview({ weapon }: { weapon: DestructionWeapon }) {
  const w = DESTRUCTION_WEAPONS[weapon]
  return <div className={'dn-equipped dn-equipped-' + weapon} data-equipped-weapon={weapon} aria-label={'Arma equipada: ' + w.name}>
    <img src={`/arcade/groove/weapons/${weapon}.webp`} alt="" width="44" height="32"/><span><b>{w.name.toUpperCase()}</b><small>{w.description}</small></span>
  </div>
}

/** Small synthesized sound kit, created only after a tap; no samples or downloads. */
export class DestructionSfx {
  private context: AudioContext | null = null
  private master: GainNode | null = null
  private noise: AudioBuffer | null = null
  private ready() {
    if (!this.context) {
      try {
        this.context = new AudioContext(); this.master = this.context.createGain(); this.master.gain.value = .35
        this.master.connect(this.context.destination)
        this.noise = this.context.createBuffer(1, this.context.sampleRate * .4, this.context.sampleRate)
        const data = this.noise.getChannelData(0); for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
      } catch { this.context = null; return null }
    }
    if (this.context.state === 'suspended') void this.context.resume().catch(() => {})
    return this.context
  }
  private tone(freq: number, end: number, length: number, volume: number, type: OscillatorType = 'square', delay = 0) {
    const c = this.ready(); if (!c || !this.master) return
    const t = c.currentTime + delay, o = c.createOscillator(), gain = c.createGain()
    o.type = type; o.frequency.setValueAtTime(freq, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, end), t + length)
    gain.gain.setValueAtTime(volume, t); gain.gain.exponentialRampToValueAtTime(.001, t + length)
    o.connect(gain); gain.connect(this.master); o.start(t); o.stop(t + length + .02)
  }
  private burst(length: number, volume: number, cutoff: number, delay = 0) {
    const c = this.ready(); if (!c || !this.master || !this.noise) return
    const t = c.currentTime + delay, src = c.createBufferSource(), filter = c.createBiquadFilter(), gain = c.createGain()
    src.buffer = this.noise; filter.type = 'lowpass'; filter.frequency.value = cutoff
    gain.gain.setValueAtTime(volume, t); gain.gain.exponentialRampToValueAtTime(.001, t + length)
    src.connect(filter); filter.connect(gain); gain.connect(this.master); src.start(t, 0, length + .02)
  }
  fire(weapon: DestructionWeapon) {
    const kit: Record<DestructionWeapon, () => void> = {
      blaster: () => this.tone(1400, 300, .12, .25),
      scatter: () => { this.burst(.18, .5, 2600); this.tone(500, 90, .15, .2) },
      laser: () => this.tone(2400, 900, .3, .18, 'sawtooth'),
      paint: () => { this.burst(.25, .4, 900); this.tone(260, 120, .2, .2, 'sine') },
      cannon: () => { this.tone(110, 32, .45, .6, 'sine'); this.burst(.3, .4, 400) },
      boomerang: () => this.tone(500, 1200, .25, .2, 'triangle'),
      flower: () => { this.tone(880, 1320, .12, .15, 'triangle'); this.tone(1320, 1760, .12, .12, 'triangle', .07) },
      yeppo: () => { this.tone(180, 60, .25, .5, 'sine'); this.burst(.12, .5, 1500) },
    }
    kit[weapon]()
  }
  crack(count: number) { this.burst(.14, .45, 5000); for (let i = 1; i < Math.min(count, 4); i++) this.tone(660 + i * 220, 900 + i * 220, .1, .12, 'triangle', i * .06) }
  clank() { this.tone(1800, 1700, .15, .15, 'triangle'); this.tone(2700, 2600, .1, .08, 'triangle') }
  bomb() { this.tone(90, 30, .6, .6, 'sawtooth'); this.burst(.5, .5, 700) }
  equip() { this.tone(900, 1200, .06, .08, 'square') }
  destroy() { if (this.context) void this.context.close().catch(() => {}); this.context = null }
}
