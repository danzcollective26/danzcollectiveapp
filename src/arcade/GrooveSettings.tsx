import GrooveCalibration from './GrooveCalibration'
import type { GroovePreferences } from './groovePreferences'

/** The same three settings everywhere: the lobby sheet, the pause of Vinyl Cut and the retro cabin. */
export default function GrooveSettings({ preferences, onChange }: { preferences: GroovePreferences; onChange: (change: Partial<GroovePreferences>) => void }) {
  const soft = preferences.effects === 'lite'
  return <div className="lobby-settings gn-settings">
    <button type="button" aria-pressed={soft} onClick={() => onChange({ effects: soft ? 'auto' : 'lite' })}>EFECTOS SUAVES</button>
    <button type="button" aria-pressed={preferences.vibration} onClick={() => onChange({ vibration: !preferences.vibration })}>VIBRACIÓN</button>
    <details className="lobby-fold"><summary>RETRASO DEL SONIDO · {preferences.latency} MS</summary><GrooveCalibration latency={preferences.latency} onChange={latency => onChange({ latency })} /></details>
  </div>
}
