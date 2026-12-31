/** TEKNO K.O. — one panel of settings: the same on the cover, in the menus and in the pause. */
import type { ClashControlKind } from './ClashPad'

export interface PadSetup { /** Buttons on the left, direction on the right. */ left: boolean; /** Size and visibility, in percent. */ size: 85 | 100 | 120; see: 40 | 70 | 100; vibrate: boolean; /** How late the sound arrives, in milliseconds: wireless headphones hold it back. */ lag: 0 | 90 | 180
  /** No flashes nor shaking. */ calm: boolean; /** Bigger bars and names. */ big: boolean; /** How loud, in percent. */ music: Volume; sfx: Volume }
type Volume = 0 | 50 | 100
export const DEFAULT_PAD: PadSetup = { left: false, size: 100, see: 100, vibrate: true, lag: 0, calm: false, big: false, music: 100, sfx: 100 }
const VOLUMES = [[0, 'NO'], [50, 'BAJO'], [100, 'NORMAL']] as const, volume = (v: unknown): Volume => v === 0 || v === 50 ? v : 100
const SIZES = [[85, 'PEQUEÑO'], [100, 'NORMAL'], [120, 'GRANDE']] as const, LAGS = [[0, 'NO'], [90, 'UN POCO'], [180, 'CASCOS']] as const, SEE = [[40, 'POCO'], [70, 'MEDIO'], [100, 'DEL TODO']] as const
export function parsePad(v: unknown): PadSetup {
  const p = (v && typeof v === 'object' ? v : {}) as Partial<PadSetup>
  return { left: p.left === true, size: p.size === 85 || p.size === 120 ? p.size : 100, see: p.see === 40 || p.see === 70 ? p.see : 100, vibrate: p.vibrate !== false, lag: p.lag === 90 || p.lag === 180 ? p.lag : 0, calm: p.calm === true, big: p.big === true, music: volume(p.music), sfx: volume(p.sfx) }
}

export interface SettingsProps { pad: PadSetup; control: ClashControlKind; muted: boolean; /** This device can vibrate. */ vibration: boolean; /** Outside a fight the look can change too. */ look?: '3d' | 'retro'; onLook?(look: '3d' | 'retro'): void; onPad(pad: PadSetup): void; onControl(kind: ClashControlKind): void; onMuted(muted: boolean): void }
export function ClashSettingRows({ pad, control, muted, vibration, look, onLook, onPad, onControl, onMuted }: SettingsProps) {
  const row = <T extends string | number | boolean>(name: string, value: T, options: readonly (readonly [T, string])[], pick: (v: T) => void) => <div className="clash-setting" role="group" aria-label={name}>
    <span>{name}</span><div>{options.map(([v, label]) => <button key={label} type="button" aria-pressed={v === value} onClick={() => pick(v)}>{label}</button>)}</div>
  </div>
  return <div className="clash-settings-rows">
    {row('MANDO', control, [['joystick', 'JOYSTICK'], ['arrows', 'FLECHAS']], onControl)}
    {row('GOLPES A LA', pad.left, [[false, 'DERECHA'], [true, 'IZQUIERDA']], left => onPad({ ...pad, left }))}
    {row('BOTONES', pad.size, SIZES, size => onPad({ ...pad, size }))}
    {row('SE VEN', pad.see, SEE, see => onPad({ ...pad, see }))}
    {row('MARCADOR', pad.big, [[false, 'NORMAL'], [true, 'MÁS GRANDE']], big => onPad({ ...pad, big }))}
    {row('DESTELLOS', pad.calm, [[false, 'TODOS'], [true, 'SUAVES']], calm => onPad({ ...pad, calm }))}
    {look && onLook && row('ASPECTO', look, [['3d', '3D'], ['retro', 'RETRO']], onLook)}
    {vibration && row('VIBRACIÓN', pad.vibrate, [[true, 'SÍ'], [false, 'NO']], vibrate => onPad({ ...pad, vibrate }))}
    {row('SONIDO', !muted, [[true, 'SÍ'], [false, 'NO']], on => onMuted(!on))}
    {!muted && row('MÚSICA', pad.music, VOLUMES, music => onPad({ ...pad, music }))}
    {!muted && row('EFECTOS', pad.sfx, VOLUMES, sfx => onPad({ ...pad, sfx }))}
    {!muted && row('RETRASO', pad.lag, LAGS, lag => onPad({ ...pad, lag }))}
    {!muted && <small className="clash-lag">Si con cascos sin cable el bombo te llega tarde, elige CASCOS: sonará antes y cuadrará con la pelea.</small>}
  </div>
}
export function ClashSettings({ onDone, ...rows }: SettingsProps & { onDone(): void }) {
  return <div className="clash-overlay clash-settings" role="dialog" aria-modal="true" aria-label="Ajustes">
    <h2>AJUSTES</h2>
    <ClashSettingRows {...rows} />
    <button type="button" className="clash-go clash-done" onClick={onDone}>LISTO</button>
  </div>
}
