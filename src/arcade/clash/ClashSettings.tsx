/** TEKNO K.O. — the settings of the pause: everything that depends on your hands. */
import type { ClashControlKind } from './ClashPad'

export interface PadSetup { /** Buttons on the left, direction on the right. */ left: boolean; /** Size and visibility, in percent. */ size: 85 | 100 | 120; see: 40 | 70 | 100; vibrate: boolean; /** How late the sound arrives, in milliseconds: wireless headphones hold it back. */ lag: 0 | 90 | 180 }
export const DEFAULT_PAD: PadSetup = { left: false, size: 100, see: 100, vibrate: true, lag: 0 }
const SIZES = [[85, 'PEQUEÑO'], [100, 'NORMAL'], [120, 'GRANDE']] as const, LAGS = [[0, 'NO'], [90, 'UN POCO'], [180, 'CASCOS']] as const, SEE = [[40, 'POCO'], [70, 'MEDIO'], [100, 'DEL TODO']] as const
export function parsePad(v: unknown): PadSetup {
  const p = (v && typeof v === 'object' ? v : {}) as Partial<PadSetup>
  return { left: p.left === true, size: p.size === 85 || p.size === 120 ? p.size : 100, see: p.see === 40 || p.see === 70 ? p.see : 100, vibrate: p.vibrate !== false, lag: p.lag === 90 || p.lag === 180 ? p.lag : 0 }
}

interface Props { pad: PadSetup; control: ClashControlKind; muted: boolean; /** This device can vibrate. */ vibration: boolean; onPad(pad: PadSetup): void; onControl(kind: ClashControlKind): void; onMuted(muted: boolean): void; onDone(): void }
export function ClashSettings({ pad, control, muted, vibration, onPad, onControl, onMuted, onDone }: Props) {
  const row = <T extends string | number | boolean>(name: string, value: T, options: readonly (readonly [T, string])[], pick: (v: T) => void) => <div className="clash-setting" role="group" aria-label={name}>
    <span>{name}</span>{options.map(([v, label]) => <button key={label} type="button" aria-pressed={v === value} onClick={() => pick(v)}>{label}</button>)}
  </div>
  return <div className="clash-overlay clash-settings" role="dialog" aria-label="Ajustes">
    <h2>AJUSTES</h2>
    {row('MANDO', control, [['joystick', 'JOYSTICK'], ['arrows', 'FLECHAS']], onControl)}
    {row('TAMAÑO', pad.size, SIZES, size => onPad({ ...pad, size }))}
    {row('SE VEN', pad.see, SEE, see => onPad({ ...pad, see }))}
    {row('GOLPES A LA', pad.left, [[false, 'DERECHA'], [true, 'IZQUIERDA']], left => onPad({ ...pad, left }))}
    {vibration && row('VIBRACIÓN', pad.vibrate, [[true, 'SÍ'], [false, 'NO']], vibrate => onPad({ ...pad, vibrate }))}
    {row('SONIDO', !muted, [[true, 'SÍ'], [false, 'NO']], on => onMuted(!on))}
    {!muted && row('RETRASO', pad.lag, LAGS, lag => onPad({ ...pad, lag }))}
    {!muted && <small className="clash-lag">Si con cascos sin cable el bombo te llega tarde, elige CASCOS: sonará antes y cuadrará con la pelea.</small>}
    <button type="button" className="clash-go" onClick={onDone}>LISTO</button>
  </div>
}
