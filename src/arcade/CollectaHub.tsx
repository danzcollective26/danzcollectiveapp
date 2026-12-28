import { lazy, Suspense, useMemo, useState, type CSSProperties, type ReactNode } from 'react'
import CollectaCarousel from './CollectaCarousel'
import { wantsDaily } from './dailyBoard'
import CollectaMenu, { type CollectaScreen, type CollectaSheet } from './CollectaMenu'
import { readHaptics, saveHaptics } from './arena/haptics'
import SelectionReel from './SelectionReel'
import type { CollectaControls } from './collectaControls'
import { LAYOUT_IDS, MECHANIC_NAMES, STAGES, type ArenaRules, type StageId, type Mechanic, type PowerupSet } from './arena/engine'
import { MODES_FOR, PRESET_RULES, presetOf, rulesNote, whoPlays, type RulePreset, type Who } from './arena/presets'
import { BOT_LEVELS, type BotLevel } from './arena/bot'
import { ASSIST_AFTER, CAMPAIGN, campaignSetup, readLosses, totalStars as countStars, campaignUnlocked, dailySetup, parseStageCode, readCampaign, readChasePrefs, readDaily, readPrefs, saveChasePrefs, savePrefs, setPendingSetup, stageCode } from './arena/collectaSession'
import { DANCES, LOOK_COLORS, SKINS, readLook, saveLook, unlocked, type CollectaLook, type CollectaSkin } from './arena/crew'
import { readSound, saveSound } from './arena/collectaAudio'
import { CHASE_MAPS, type ChaseConfig } from './chase/engine'
import { readStyle, saveStyle, type CollectaStyle } from './arena/style'
import CollectaCast from './CollectaCast'
import CollectaStagePreview, { trackPoster } from './CollectaStagePreview'
import './collecta.css'
const CollectaCrews = lazy(() => import('./CollectaCrews'))

const MODES = [
  { id: 'arena', name: 'ARENA', badge: 'CIERRE DE PISTA', note: 'Ponéis discos que explotan. Gana quien se quede en pie.', image: '/arcade/collecta/mode-arena-3d.webp' },
  { id: 'chase', name: 'PERSECUCIÓN', badge: 'PASA EL MARRÓN', note: 'Un pillapilla con una factura: pásala. Quien más tiempo la lleve, pierde.', image: '/arcade/collecta/mode-chase-3d.webp' },
  { id: 'solo', name: 'CONTRA LA MÁQUINA', badge: 'ÚLTIMO TURNO', note: 'Una partida suelta de discos que explotan contra la máquina. Eliges la dificultad.', image: '/arcade/collecta/mode-solo-3d.webp' },
  { id: 'campaign', name: 'TURNO DE NOCHE', badge: '20 NIVELES', note: 'Pasas veinte noches, una a una, con un jefe al final de cada local.', image: '/arcade/collecta/mode-campaign-3d.webp' },
  { id: 'daily', name: 'RETO DIARIO', badge: 'UNA PISTA AL DÍA', note: 'La misma pista para todo el mundo. Gana en el menor tiempo.', image: '/arcade/collecta/mode-daily-3d.webp' },
]
const LAST_MODE = 'danz-arcade-lobby-collecta-v1'
const CONTROLS = [{ id: 'arrows', name: 'FLECHAS', note: 'Cuatro direcciones a tu lado.' }, { id: 'joystick', name: 'JOYSTICK', note: 'Arrastra y suelta para centrar.' }]
const STAGE_CHOICES = [{ id: 'rotation', poster: trackPoster('arena', 'club'), name: 'ROTACIÓN', badge: 'UNA PISTA DISTINTA CADA RONDA', note: 'Las siete pistas, en orden, ronda a ronda.' }, ...STAGES.map(s => ({ id: s.id, poster: trackPoster('arena', s.id), name: s.name, badge: s.mechanics.length ? s.mechanics.map(m => MECHANIC_NAMES[m]).join(' · ') : 'SIN TRUCOS', note: s.tagline })), { id: 'custom', name: 'PISTA PROPIA', badge: 'EDITOR', note: 'Mezcla mecánicas, elige cuántas cajas y comparte el código.' }]
const VENUES = [...new Set(CAMPAIGN.map(l => l.venue))]
const ALL_MECHANICS: Mechanic[] = ['belts', 'ring', 'ice', 'tele', 'doors', 'lights']

function Chips<T extends string | number | boolean>({ label, options, value, onChange }: { label: string; options: { value: T; name: string }[]; value: T; onChange: (value: T) => void }) {
  return <div className="collecta-chips" role="group" aria-label={label}><span>{label}</span><div>{options.map(o => <button key={String(o.value)} type="button" aria-pressed={o.value === value} onClick={() => onChange(o.value)}>{o.name}</button>)}</div></div>
}

export default function CollectaHub({ onArena, onSolo, onChase, onBack, controls, onControls }: { onArena: () => void; onSolo: () => void; onChase: () => void; onBack: () => void; controls: CollectaControls; onControls: (value: CollectaControls) => void }) {
  const [mode, setModeState] = useState(() => { if (wantsDaily()) return 'daily'; try { const saved = localStorage.getItem(LAST_MODE); return MODES.some(m => m.id === saved) ? saved! : 'arena' } catch { return 'arena' } })
  const setMode = (id: string) => { setModeState(id); try { localStorage.setItem(LAST_MODE, id) } catch { /* Optional preference. */ } }
  const [resumable, setResumable] = useState(() => { try { return MODES.some(m => m.id === localStorage.getItem(LAST_MODE)) } catch { return false } })
  const [screen, setScreen] = useState<CollectaScreen>(() => wantsDaily() ? 'setup' : 'home'), [sheet, setSheet] = useState<CollectaSheet | null>(null), [asked, setAsked] = useState<Who | null>(null)
  const [prefs, setPrefsState] = useState(readPrefs), [chase, setChaseState] = useState<ChaseConfig>(readChasePrefs)
  const [look, setLookState] = useState<CollectaLook>(readLook), [sound, setSoundState] = useState(readSound)
  const [style, setStyle] = useState(readStyle)
  const [haptics, setHapticsState] = useState(readHaptics)
  const [progress] = useState(readCampaign), daily = useMemo(() => readDaily(), []), [losses] = useState(readLosses), [assist, setAssist] = useState(false)
  const firstOpen = CAMPAIGN.findIndex((_, i) => campaignUnlocked(progress, i) && !progress[CAMPAIGN[i].id])
  const [level, setLevel] = useState(CAMPAIGN[Math.max(0, firstOpen)].id)
  const [venue, setVenue] = useState(() => CAMPAIGN[Math.max(0, firstOpen)].venue)
  const [code, setCode] = useState(''), [codeNote, setCodeNote] = useState('')
  const today = useMemo(() => dailySetup(), [])
  const rules = prefs.rules
  const setRules = (patch: Partial<ArenaRules>) => { const next = { ...prefs, rules: { ...prefs.rules, ...patch } }; setPrefsState(next); savePrefs(next) }
  const setBot = (botLevel: BotLevel) => { const next = { ...prefs, botLevel }; setPrefsState(next); savePrefs(next) }
  const setChase = (patch: Partial<ChaseConfig>) => { const next = { ...chase, ...patch }; setChaseState(next); saveChasePrefs(next) }
  const setLook = (next: CollectaLook) => { setLookState(next); saveLook(next) }
  const update = (player: 0 | 1, id: string) => { const next: CollectaControls = [...controls]; next[player] = id === 'joystick' ? 'joystick' : 'arrows'; onControls(next) }
  const custom = rules.custom ?? { id: 'custom' as const, name: 'PISTA PROPIA', tagline: 'Tu mezcla', crates: 3, mechanics: ['belts', 'lights'] as Mechanic[] }
  const setCustom = (patch: Partial<typeof custom>) => { const next = { ...custom, ...patch }; setRules({ stage: 'custom', custom: { ...next, tagline: `Código ${stageCode(next)}` } }) }
  const levelIndex = CAMPAIGN.findIndex(l => l.id === level), current = CAMPAIGN[levelIndex]
  const canAssist = (losses[current.id] ?? 0) >= ASSIST_AFTER && !progress[current.id]
  const start = () => {
    if (mode === 'arena') { setPendingSetup(null); onArena() }
    else if (mode === 'solo') { setPendingSetup(null); onSolo() }
    else if (mode === 'chase') onChase()
    else if (mode === 'campaign') { setPendingSetup(campaignSetup(current, assist && canAssist)); onSolo() }
    else { setPendingSetup(today); onSolo() }
  }
  const actionLabel = mode === 'arena' ? 'JUGAR ARENA 1 VS 1' : mode === 'chase' ? (chase.mode === 'hot' ? 'JUGAR MARRÓN CALIENTE' : 'JUGAR PERSECUCIÓN') : mode === 'solo' ? 'JUGAR EN SOLITARIO' : mode === 'campaign' ? `JUGAR NOCHE ${current.id}` : 'JUGAR EL RETO DE HOY'
  const stars = (n: number) => '★'.repeat(n) + '☆'.repeat(3 - n)
  const totalStars = countStars(progress)

  const vetoed = [...new Set((rules.banned ?? []).filter(Boolean))].map(id => STAGES.find(st => st.id === id)?.name.toLowerCase())
  const stageName = rules.stage === 'rotation' ? `rotación de pistas${vetoed.length ? ` sin ${vetoed.join(' ni ')}` : ''}` : rules.stage === 'custom' ? `pista propia ${stageCode(custom)}` : STAGES.find(st => st.id === rules.stage)?.name.toLowerCase()
  const summary = mode === 'campaign' ? `Noche ${current.id} · ${current.title} · ${totalStars}/60 ★` : mode === 'daily' ? `${today.title} · ${STAGES.find(st => st.id === today.rules.stage)?.name.toLowerCase()}${daily?.won ? ` · mejor ${daily.seconds} s` : ''}`
    : mode === 'chase' ? `${CHASE_MAPS.find(m => m.id === chase.map)?.name.toLowerCase()} · ${chase.mode === 'hot' ? 'marrón caliente' : 'pasa el marrón'}${chase.items ? ' · objetos' : ''}${chase.bestOf === 3 ? ' · al mejor de 3' : ''} · ${chase.cpu ? `contra ${BOT_LEVELS.find(b => b.id === chase.cpu)?.name.toLowerCase()}` : 'duelo'}`
    : mode === 'solo' ? `${stageName} · crew ${BOT_LEVELS.find(b => b.id === prefs.botLevel)?.name.toLowerCase()}` : `${stageName}${(rules.players ?? 2) > 2 ? ` · ${rules.players} en pista` : ''} · ${rules.wins === 1 ? 'a una ronda' : `a ${rules.wins} rondas`}`
  const who = asked ?? whoPlays(mode, Boolean(chase.cpu)), preset = presetOf(rules)
  const ask = (next: Who) => { setAsked(next); setScreen('mode') }
  const pick = (id: string) => {
    setMode(id); setResumable(true); setScreen('setup')
    if (id === 'chase') setChase({ cpu: who === 'one' ? chase.cpu ?? 'normal' : undefined })
  }
  const back = () => { if (screen === 'setup') { setAsked(who); setScreen('mode') } else if (screen === 'mode') setScreen('home'); else onBack() }
  const live = sheet === null
  const modeName = MODES.find(m => m.id === mode)!.name

  const sheets: Record<CollectaSheet, { title: string; body: () => ReactNode }> = {
    rules: { title: 'A mi gusto', body: () => mode === 'chase' ? <div className="collecta-rules">
        <Chips label="Objetos" options={[{ value: true, name: 'CONO · VIP · FOCO' }, { value: false, name: 'SIN OBJETOS' }]} value={chase.items} onChange={v => setChase({ items: v })}/>
        <Chips label="Formato" options={[{ value: 1, name: 'UNA PARTIDA' }, { value: 3, name: 'AL MEJOR DE 3' }]} value={chase.bestOf ?? 1} onChange={v => setChase({ bestOf: v === 3 ? 3 : 1 })}/>
        {chase.bestOf === 3 && <small className="collecta-hint">Quien pierde una ronda recarga el sprint más rápido en la siguiente.</small>}
      </div> : <div className="collecta-rules">
        <Chips label="Jugadores en pista" options={[{ value: 2, name: mode === 'solo' ? 'TÚ Y LA CREW' : 'DUELO 1 VS 1' }, { value: 3, name: '+1 CREW (3)' }, { value: 4, name: '+2 CREW (4)' }]} value={rules.players ?? 2} onChange={n => setRules({ players: n === 2 ? undefined : n as 3 | 4 })}/>
        {(rules.players ?? 2) > 2 && <small className="collecta-hint">Las plazas extra las juega la crew automática desde las otras esquinas. Gana quien quede en pie. Sin venganza desde la grada.</small>}
        <Chips label="Rondas para ganar" options={[1, 3, 5].map(n => ({ value: n, name: String(n) }))} value={rules.wins} onChange={wins => setRules({ wins })}/>
        <Chips label="Tiempo por ronda" options={[60_000, 90_000, 120_000].map(n => ({ value: n, name: `${n / 1000} s` }))} value={rules.roundMs} onChange={roundMs => setRules({ roundMs })}/>
        <Chips label="Mejoras" options={[{ value: 'all' as PowerupSet, name: 'TODAS' }, { value: 'classic' as PowerupSet, name: 'CLÁSICAS' }, { value: 'none' as PowerupSet, name: 'NINGUNA' }]} value={rules.powerups} onChange={powerups => setRules({ powerups })}/>
        <Chips label="Muerte súbita (últimos 15 s)" options={[{ value: true, name: 'SÍ' }, { value: false, name: 'NO' }]} value={rules.suddenDeath} onChange={suddenDeath => setRules({ suddenDeath })}/>
        <Chips label="Ronda de oro tras un empate (25 s)" options={[{ value: true, name: 'SÍ' }, { value: false, name: 'NO' }]} value={rules.golden ?? true} onChange={golden => setRules({ golden })}/>
        <Chips label="Revancha desde la grada" options={[{ value: true, name: 'SÍ' }, { value: false, name: 'NO' }]} value={rules.revenge} onChange={revenge => setRules({ revenge })}/>
        {rules.stage === 'rotation' && mode === 'arena' && <div className="collecta-vetoes">
          {([0, 1] as const).map(id => <Chips key={id} label={`Veto P${id + 1}`} options={[{ value: '', name: 'SIN VETO' }, ...STAGES.map(st => ({ value: st.id as string, name: st.name }))]} value={rules.banned?.[id] ?? ''} onChange={v => { const banned: [StageId | null, StageId | null] = [rules.banned?.[0] ?? null, rules.banned?.[1] ?? null]; banned[id] = (v || null) as StageId | null; setRules({ banned }) }}/>)}
          <small>Cada jugador quita una pista de la rotación. Si vetáis la misma, solo sale una vez de la lista.</small>
        </div>}
        <button type="button" className="collecta-reset" onClick={() => setRules({ ...PRESET_RULES.normal, players: undefined })}>VOLVER A LAS REGLAS NORMALES</button>
      </div> },
    editor: { title: 'Pista propia', body: () => <><CollectaStagePreview look={look} show={{ game: 'arena', rules }}/>
        {rules.stage === 'custom' && <div className="collecta-editor">
          <Chips label="Plano" options={LAYOUT_IDS.map(id => ({ value: id, name: STAGES.find(st => st.id === id)?.name ?? id }))} value={custom.layout ?? 'club' as const} onChange={layout => setCustom({ layout })}/>
          <Chips label="Flightcases" options={[0, 1, 2, 3, 4, 5].map(n => ({ value: n, name: n === 0 ? 'NINGUNA' : String(n) }))} value={custom.crates} onChange={crates => setCustom({ crates })}/>
          <div className="collecta-chips" role="group" aria-label="Mecánicas"><span>Mecánicas</span><div>{ALL_MECHANICS.map(m => <button key={m} type="button" aria-pressed={custom.mechanics.includes(m)} onClick={() => setCustom({ mechanics: custom.mechanics.includes(m) ? custom.mechanics.filter(x => x !== m) : [...custom.mechanics, m] })}>{MECHANIC_NAMES[m]}</button>)}</div></div>
          <p className="collecta-code">Código de tu pista: <b>{stageCode(custom)}</b> <button type="button" onClick={() => { void navigator.clipboard?.writeText(stageCode(custom)).then(() => setCodeNote('Código copiado.'), () => setCodeNote('Cópialo a mano: ' + stageCode(custom))) }}>COPIAR</button></p>
          <form className="collecta-code-form" onSubmit={e => { e.preventDefault(); const parsed = parseStageCode(code); if (parsed) { setCustom({ crates: parsed.crates, mechanics: parsed.mechanics, layout: parsed.layout }); setCodeNote('Pista cargada.') } else setCodeNote('Ese código no vale. Ejemplo: DZ-3-CF-4') }}>
            <label>Cargar código de otra persona <input value={code} onChange={e => setCode(e.target.value)} placeholder="DZ-3-CF-4" maxLength={14} autoCapitalize="characters" spellCheck={false}/></label><button type="submit">CARGAR</button>
          </form>
          {codeNote && <small role="status">{codeNote}</small>}
        </div>}
      </> },
    look: { title: 'Look', body: () => <div className="collecta-look">
      {style === '3d' && <CollectaCast cast={([0, 1] as const).map(id => ({ skin: look.skins[id], color: look.colors[id], dance: look.dance[id], mood: 'win' as const }))}/>}
      {([0, 1] as const).map(id => <section key={id} style={{ '--look': '#' + look.colors[id].toString(16).padStart(6, '0') } as CSSProperties}>
        <SelectionReel compact label={`Personaje P${id + 1}${id === 1 ? ' / crew' : ''}`} choices={SKINS.filter(sk => unlocked(sk, totalStars))} value={look.skins[id]} onChange={skin => { const skins: CollectaLook['skins'] = [...look.skins]; skins[id] = skin as CollectaSkin; setLook({ ...look, skins }) }}/>
        <Chips label={`Color P${id + 1}`} options={LOOK_COLORS.filter(c => unlocked(c, totalStars)).map(c => ({ value: c.value, name: c.name }))} value={look.colors[id]} onChange={v => { const colors: CollectaLook['colors'] = [...look.colors]; colors[id] = v; setLook({ ...look, colors }) }}/>
        <Chips label={`Baile de victoria P${id + 1}`} options={DANCES.filter(d => unlocked(d, totalStars)).map(d => ({ value: d.id, name: d.name }))} value={look.dance[id]} onChange={v => { const dance: CollectaLook['dance'] = [...look.dance]; dance[id] = v; setLook({ ...look, dance }) }}/>
      </section>)}
      <div className="collecta-unlocks" aria-label="Desbloqueables con estrellas"><span>Con estrellas del Turno de noche · tienes {totalStars} ★</span><ul>{[...SKINS, ...LOOK_COLORS, ...DANCES].filter(item => item.stars).sort((a, b) => a.stars! - b.stars!).map(item => <li key={item.name} data-open={unlocked(item, totalStars) || undefined}>{item.stars} ★ · {item.name}{unlocked(item, totalStars) ? ' · ABIERTO' : ''}</li>)}</ul></div>
      <small>El look se guarda en este móvil. Sirve para Arena, Persecución y el modo solitario.</small>
    </div> },
    settings: { title: 'Ajustes', body: () => <div className="collecta-rules">
      <Chips label="Sonido" options={[{ value: true, name: 'CON SONIDO' }, { value: false, name: 'SIN SONIDO' }]} value={sound} onChange={v => { setSoundState(v); saveSound(v) }}/>
      <Chips label="Vibración" options={[{ value: true, name: 'CON VIBRACIÓN' }, { value: false, name: 'SIN VIBRACIÓN' }]} value={haptics} onChange={v => { setHapticsState(v); saveHaptics(v) }}/>
      <Chips label="Imagen del juego" options={[{ value: '3d' as CollectaStyle, name: '3D' }, { value: 'retro' as CollectaStyle, name: 'ARCADE RETRO' }]} value={style} onChange={v => { setStyle(v); saveStyle(v) }}/>
      <SelectionReel compact label="Mando P1" choices={CONTROLS} value={controls[0]} onChange={id => update(0, id)}/>
      <SelectionReel compact label="Mando P2" choices={CONTROLS} value={controls[1]} onChange={id => update(1, id)}/>
      <small className="collecta-hint">El mando P2 solo se usa cuando jugáis dos.</small>
    </div> },
    help: { title: 'Cómo jugar', body: () => <><h2>EL CIERRE ES TUYO.</h2>
      <p><b>ARENA:</b> abre camino con discos y escapa de tu propia onda. Cada pista tiene su truco: cintas, anillo giratorio, suelo mojado, taquillas, puertas y focos.</p>
      <p><b>MEJORAS:</b> + alcance, + disco, zapatillas (más rápido), patada (empuja discos), guante (pulsa DISCO encima de un disco para lanzarlo), mando (el siguiente toque detona tus discos) y resaca: una maldición que se pasa al rival si te pegas a él.</p>
      <p><b>MUERTE SÚBITA:</b> en los últimos 15 s la limpieza cierra la pista en espiral. <b>REVANCHA:</b> si caes, lanzas discos desde la grada 10 s; si aciertas, vuelves a la pista.</p>
      <p><b>PERSECUCIÓN:</b> cada captura pasa la factura. Gana quien menos tiempo la lleve. En <b>MARRÓN CALIENTE</b> la factura explota: quien la lleve regala el punto. Objetos: cono, pase VIP (casi invisible) y foco (frena al rival). Si eliges YO, el rival es la máquina; si eliges DOS, la otra persona.</p>
      <p><b>TURNO DE NOCHE:</b> 20 noches con tres estrellas cada una: ganar, no perder ninguna ronda y romper las cajas que pide la noche. <b>RETO DIARIO:</b> una pista al día; guarda tu mejor tiempo.</p>
      <details><summary>MANDOS Y TECLADO</summary><p>En duelo, cada mando mira hacia su jugador. Arena usa casillas; Persecución admite diagonales.</p><small>P1: WASD + F · P2: flechas + L. Al girar se pausa. Práctica local; sin premios competitivos ni salas online.</small></details></> },
  }

  return <CollectaMenu screen={screen} title={screen === 'home' ? 'DANZ COLLECTA' : screen === 'mode' ? (who === 'one' ? 'Juegas tú' : 'Jugáis dos') : modeName} onBack={back} backLabel={screen === 'home' ? 'Volver a la biblioteca ARCADANZ' : 'Volver'}
    sheet={sheet} sheetTitle={sheet ? sheets[sheet].title : ''} sheetBody={sheet && sheets[sheet].body()} onSheet={setSheet}
    action={screen === 'setup' ? { label: actionLabel, onClick: start, disabled: mode === 'campaign' && !campaignUnlocked(progress, levelIndex) } : undefined}>
    {screen === 'home' && <div className="collecta-home">
      {resumable && <button type="button" className="collecta-resume" onClick={start}><span><small>SEGUIR DONDE LO DEJASTE</small><b>{modeName}</b><em>{summary}</em></span><i aria-hidden="true">→</i></button>}
      <div className="collecta-who" role="group" aria-labelledby="collecta-who"><h2 id="collecta-who">¿Quién juega?</h2>
        <button type="button" onClick={() => ask('one')}><b>YO</b><span>Noches, reto diario y contra la máquina</span></button>
        <button type="button" onClick={() => ask('two')}><b>DOS</b><span>Arena y Persecución, cada cual a su lado</span></button>
      </div>
    </div>}
    {screen === 'mode' && <div className="lobby-modes" role="group" aria-label="Modo de DANZ Collecta">
      {MODES_FOR[who].map(id => MODES.find(m => m.id === id)!).map(m => <button key={m.id} type="button" data-mode={m.id} aria-pressed={m.id === mode} onClick={() => pick(m.id)}>
        <span className="lobby-thumb" style={{ backgroundImage: `url("${m.image}")` }} aria-hidden="true"/><span className="lobby-mode-text"><small>{m.badge}</small><b>{m.name}</b><em>{m.note}</em></span>
      </button>)}
    </div>}
    {screen === 'setup' && <div className="collecta-setup" data-kind={mode}>
      {mode === 'campaign' && <>
        <CollectaStagePreview caption look={look} show={{ game: 'arena', rules: campaignSetup(current).rules, boss: current.boss }}/>
        <div><Chips label="Local" options={VENUES.map(v => ({ value: v, name: v }))} value={venue} onChange={setVenue}/>
        <div className="collecta-campaign">
          <section role="group" aria-label={`Noches de ${venue}`}><div>{CAMPAIGN.map((l, i) => l.venue !== venue ? null : <button key={l.id} type="button" disabled={!campaignUnlocked(progress, i)} aria-pressed={level === l.id} onClick={() => setLevel(l.id)} data-boss={l.boss ? true : undefined}><small>{l.id}</small><strong>{l.boss ? 'JEFE' : l.title}</strong><span aria-label={`${progress[l.id] ?? 0} estrellas`}>{campaignUnlocked(progress, i) ? stars(progress[l.id] ?? 0) : 'CERRADO'}</span></button>)}</div></section>
          <p className="collecta-level-note"><b>{current.title}</b> · {current.note} <small>{campaignSetup(current, assist && canAssist).objective}</small></p>
        {canAssist && <Chips label="Ayuda de la casa" options={[{ value: false, name: 'SIN AYUDA' }, { value: true, name: 'EMPEZAR CON 3 DISCOS Y ZAPATILLAS' }]} value={assist} onChange={setAssist}/>}
        </div></div>
      </>}
      {mode === 'daily' && <>
        <CollectaStagePreview caption look={look} show={{ game: 'arena', rules: today.rules }}/>
        <div>
  <div className="collecta-daily"><h3>{today.title}</h3><p>Pista: <b>{STAGES.find(s => s.id === today.rules.stage)?.name}</b> · Rival: <b>JEFE DE SALA</b> · Gana 2 rondas.</p><p>{daily ? (daily.won ? `Hoy: superado en ${daily.seconds} s ${stars(daily.stars)} · ${daily.tries} intentos` : `Hoy: ${daily.tries} intentos sin ganar todavía`) : 'Hoy aún no lo has intentado.'}</p><small>Tu récord se guarda en este móvil. Para compararlo con amigos, entra en una crew.</small></div><Suspense fallback={null}><CollectaCrews/></Suspense>
        </div>
      </>}
      {(mode === 'arena' || mode === 'solo') && <>
        <CollectaCarousel label="Pista de Arena" items={STAGE_CHOICES} value={rules.stage} onChange={id => id === 'custom' ? setCustom({}) : setRules({ stage: id as ArenaRules['stage'] })}>{live && <CollectaStagePreview look={look} show={{ game: 'arena', rules }}/>}</CollectaCarousel>
        <div className="collecta-options">
          {mode === 'solo' && <Chips label="Dificultad de la crew" options={BOT_LEVELS.map(b => ({ value: b.id, name: b.name }))} value={prefs.botLevel} onChange={setBot}/>}
          <Chips label="Reglas" options={[{ value: 'quick' as RulePreset, name: 'RÁPIDA' }, { value: 'normal' as RulePreset, name: 'NORMAL' }, { value: 'mine' as RulePreset, name: 'A MI GUSTO' }]} value={preset} onChange={v => v === 'mine' ? setSheet('rules') : setRules({ ...PRESET_RULES[v], players: undefined })}/>
          <p className="collecta-hint">{rulesNote(rules)}</p>
          <div className="collecta-extras"><button type="button" onClick={() => setSheet('look')}>LOOK</button>{rules.stage === 'custom' && <button type="button" onClick={() => setSheet('editor')}>EDITAR PISTA</button>}{rules.stage === 'rotation' && mode === 'arena' && <button type="button" onClick={() => setSheet('rules')}>VETAR PISTAS</button>}</div>
        </div>
      </>}
      {mode === 'chase' && <>
        <CollectaCarousel label="Mapa de Persecución" items={CHASE_MAPS.map(m => ({ id: m.id, name: m.name, note: m.note, poster: trackPoster('chase', m.id) }))} value={chase.map} onChange={id => setChase({ map: id as ChaseConfig['map'] })}>{live && <CollectaStagePreview look={look} show={{ game: 'chase', map: chase.map }}/>}</CollectaCarousel>
        <div className="collecta-options">
          {chase.cpu && <Chips label="Rival" options={BOT_LEVELS.map(b => ({ value: b.id, name: b.name }))} value={chase.cpu} onChange={cpu => setChase({ cpu })}/>}
          <Chips label="Variante" options={[{ value: 'tag', name: 'PASA EL MARRÓN' }, { value: 'hot', name: 'MARRÓN CALIENTE' }]} value={chase.mode} onChange={v => setChase({ mode: v as ChaseConfig['mode'] })}/>
          <div className="collecta-extras"><button type="button" onClick={() => setSheet('look')}>LOOK</button><button type="button" onClick={() => setSheet('rules')}>A MI GUSTO</button></div>
        </div>
      </>}
    </div>}
  </CollectaMenu>
}
