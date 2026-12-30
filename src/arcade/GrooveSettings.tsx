import GrooveCalibration from './GrooveCalibration'
import type { GroovePreferences } from './groovePreferences'

/** The same settings everywhere: the lobby sheet, the pause of Vinyl Cut and the retro cabin. */
export default function GrooveSettings({ preferences, onChange }: { preferences: GroovePreferences; onChange: (change: Partial<GroovePreferences>) => void }) {
  const soft = preferences.effects === 'lite'
  return <div className="lobby-settings gn-settings">
    {([['music', 'MÚSICA'], ['sounds', 'EFECTOS']] as const).map(([key, name]) => <label key={key} className="gn-volume"><span>{name}</span><input type="range" min={0} max={100} step={10} value={preferences[key]} aria-label={`Volumen: ${name.toLowerCase()}`} aria-valuetext={`${preferences[key]} %`} onKeyDown={e => { if (e.key.startsWith('Arrow')) e.stopPropagation() }} onChange={e => onChange({ [key]: Number(e.target.value) })} /><b>{preferences[key]}</b></label>)}
    <button type="button" aria-pressed={soft} onClick={() => onChange({ effects: soft ? 'auto' : 'lite' })}>EFECTOS SUAVES</button>
    <button type="button" aria-pressed={preferences.vibration} onClick={() => onChange({ vibration: !preferences.vibration })}>VIBRACIÓN</button>
    <details className="lobby-fold"><summary>RETRASO DEL SONIDO · {preferences.latency} MS</summary><GrooveCalibration latency={preferences.latency} onChange={latency => onChange({ latency })} /></details>
  </div>
}
