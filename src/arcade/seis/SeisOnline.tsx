import { useCallback, useEffect, useRef, useState } from 'react'
import { useAuth } from '../../auth/AuthProvider'
import { cardLabel, cardOf, colorName, symbolName } from './engine.ts'
import { Card, CardBack, ColorPip } from './cardArt'
import { SPECIAL_INFO } from './cardInfo'
import { choices, COLOR_HEX, PHASE_HELP } from './tableParts'
import { cleanAlias, cleanCode, logLine, roomError, roomLink, secondsLeft, seatNames, toState, validCode, type RoomView } from './online.ts'
import './seis.css'

// SEIS online: cada persona en su móvil. El servidor reparte, guarda la mesa y valida cada jugada.
const ALIAS_KEY = 'danz-seis-alias-v1'
const PLAYER_COLOR = ['#c8f04a', '#ff5c8a', '#9b7dff', '#35c6d8']
const POLL_MS = 4000

type Rpc = { data: unknown; error: { code?: string; message?: string } | null }

export default function SeisOnline({ onBack, initialCode = '' }: { onBack: () => void; initialCode?: string }) {
  const auth = useAuth()
  const [alias, setAlias] = useState(() => { try { return localStorage.getItem(ALIAS_KEY) ?? '' } catch { return '' } })
  const [code, setCode] = useState(cleanCode(initialCode))
  const [seats, setSeats] = useState(4)
  const [bots, setBots] = useState(false)
  const [room, setRoom] = useState<RoomView | null>(null)
  const [mine, setMine] = useState<{ id: string; code: string; status: string }[]>([])
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [selected, setSelected] = useState<number | null>(null)
  const [copied, setCopied] = useState(false)
  const [tick, setTick] = useState(() => Date.now())
  const fetchedAt = useRef(Date.now())
  const nudged = useRef(-1)
  const live = useRef<RoomView | null>(null)
  live.current = room
  const client = auth.client

  const call = useCallback(async (fn: string, args: Record<string, unknown>): Promise<Rpc> => {
    if (!client) return { data: null, error: { code: '42501' } }
    // Las funciones de sala están tipadas en database.ts; aquí se llaman por nombre.
    const response = await (client.rpc as unknown as (name: string, params: Record<string, unknown>) => Promise<Rpc>)(fn, args)
    return { data: response.data, error: response.error }
  }, [client])

  const show = useCallback((data: unknown) => {
    const next = data as RoomView | null
    if (!next || typeof next !== 'object' || !('version' in next)) return
    const current = live.current
    if (current && current.id === next.id && current.version > next.version) return
    fetchedAt.current = Date.now()
    setRoom(next)
  }, [])
  const refresh = useCallback(async (id: string) => {
    const response = await call('danz_room_view', { p_room: id })
    if (response.error) { if (response.error.code === '42501') { setRoom(null); setError('Ya no estás en esa mesa.') } return }
    show(response.data)
  }, [call, show])

  // Mesas abiertas para volver a entrar.
  useEffect(() => {
    if (!auth.user || room) return
    let alive = true
    void call('danz_room_mine', {}).then(response => { if (alive && Array.isArray(response.data)) setMine(response.data as typeof mine) })
    return () => { alive = false }
  }, [auth.user, room, call])

  // Tiempo real: la señal de la sala solo lleva la versión; al cambiar, se pide la vista propia.
  const roomId = room?.id ?? null
  useEffect(() => {
    if (!client || !roomId) return
    const channel = client.channel(`danz-room-${roomId}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'danz_room_pulse', filter: `room_id=eq.${roomId}` }, payload => {
        const version = Number((payload.new as { version?: number } | null)?.version)
        if (!live.current || !Number.isFinite(version) || version > live.current.version) void refresh(roomId)
      })
      .subscribe()
    const poll = window.setInterval(() => { if (!document.hidden) void refresh(roomId) }, POLL_MS)
    const wake = () => { if (!document.hidden) void refresh(roomId) }
    document.addEventListener('visibilitychange', wake)
    return () => { window.clearInterval(poll); document.removeEventListener('visibilitychange', wake); void client.removeChannel(channel) }
  }, [client, roomId, refresh])

  // Reloj de turno y empujón al servidor si quien tiene el turno no responde.
  useEffect(() => {
    if (room?.status !== 'playing') return
    const timer = window.setInterval(() => setTick(Date.now()), 1000)
    return () => window.clearInterval(timer)
  }, [room?.status])
  const left = room ? secondsLeft(room, tick, fetchedAt.current) : null
  useEffect(() => {
    if (!room || room.status !== 'playing' || left !== 0 || nudged.current === room.version) return
    if (room.game_state?.actor === room.me) return
    nudged.current = room.version
    void call('danz_room_nudge', { p_room: room.id }).then(response => { if (!response.error) show(response.data) })
  }, [room, left, call, show])

  const remember = (value: string) => { try { localStorage.setItem(ALIAS_KEY, value) } catch { /* opcional */ } }
  const name = cleanAlias(alias)
  const enter = async (kind: 'create' | 'join' | 'back', target?: string) => {
    setError('')
    if (kind !== 'back' && name.length < 2) { setError('Pon tu nombre (2 a 14 letras).'); return }
    if (kind === 'join' && !validCode(code)) { setError('El código tiene 5 letras o números.'); return }
    setBusy(true)
    remember(name)
    const response = kind === 'create' ? await call('danz_room_create', { p_game: 'seis', p_seats: seats, p_bots: bots, p_alias: name })
      : kind === 'join' ? await call('danz_room_join', { p_code: code, p_alias: name })
      : { data: { id: target }, error: null }
    if (response.error) { setBusy(false); setError(roomError(response.error.code, response.error.message)); return }
    const id = (response.data as { id?: string } | null)?.id
    if (id) await refresh(id)
    setBusy(false)
  }
  const start = async () => {
    if (!room) return
    setBusy(true); setError('')
    const response = await call('danz_room_start', { p_room: room.id })
    setBusy(false)
    if (response.error) setError(roomError(response.error.code, response.error.message)); else show(response.data)
  }
  const act = async (action: string) => {
    if (!room || busy) return
    setBusy(true); setError(''); setSelected(null)
    const response = await call('danz_room_act', { p_room: room.id, p_version: room.version, p_action: action })
    setBusy(false)
    if (response.error) {
      if (response.error.code !== '40001') setError(roomError(response.error.code, response.error.message))
      void refresh(room.id)
      return
    }
    show(response.data)
  }
  const leave = async () => {
    if (room) await call('danz_room_leave', { p_room: room.id })
    setRoom(null); setSelected(null)
  }
  const share = async () => {
    if (!room) return
    const url = roomLink(window.location.origin, room.code)
    const text = `¿Una de SEIS? Entra en mi mesa con el código ${room.code}`
    try {
      if (navigator.share) await navigator.share({ title: 'SEIS · Danz Collective', text, url })
      else { await navigator.clipboard.writeText(`${text}: ${url}`); setCopied(true) }
    } catch { /* cancelado */ }
  }

  if (!client || !auth.user) return <section className="seis-online" aria-label="SEIS online">
    <h1>SEIS ONLINE</h1>
    <p>{auth.loading ? 'Comprobando tu sesión…' : 'Para jugar online con tus amigos tienes que iniciar sesión en la app. Pasa el móvil y contra la IA siguen abiertos sin cuenta.'}</p>
    <button type="button" onClick={onBack}>VOLVER</button>
  </section>

  if (!room) return <section className="seis-online" aria-label="SEIS online">
    <small>CADA UNO EN SU MÓVIL</small><h1>SEIS ONLINE</h1>
    <label className="seis-online-field"><span>TU NOMBRE EN LA MESA</span><input value={alias} maxLength={14} placeholder="EJ. LAURA" onChange={event => setAlias(event.target.value)} /></label>
    <div className="seis-online-box">
      <h2>UNIRME A UNA MESA</h2>
      <label className="seis-online-field"><span>CÓDIGO</span><input className="seis-online-code" value={code} inputMode="text" autoCapitalize="characters" placeholder="ABCDE" maxLength={5} onChange={event => setCode(cleanCode(event.target.value))} /></label>
      <button type="button" className="seis-call" disabled={busy} onClick={() => void enter('join')}>ENTRAR</button>
    </div>
    <div className="seis-online-box">
      <h2>CREAR MESA</h2>
      <div className="seis-online-row" role="group" aria-label="Sitios en la mesa">{[2, 3, 4].map(n => <button key={n} type="button" aria-pressed={seats === n} onClick={() => setSeats(n)}>{n} SITIOS</button>)}</div>
      <button type="button" className="seis-online-toggle" aria-pressed={bots} onClick={() => setBots(value => !value)}><b>{bots ? '✓ ' : ''}RELLENAR CON YEPPO</b><span>Los sitios libres los juegan los rivales de Yeppo.</span></button>
      <button type="button" className="seis-call" disabled={busy} onClick={() => void enter('create')}>CREAR Y COMPARTIR CÓDIGO</button>
    </div>
    {mine.length > 0 && <div className="seis-online-box"><h2>TUS MESAS ABIERTAS</h2>{mine.map(item => <button key={item.id} type="button" onClick={() => void enter('back', item.id)}>VOLVER A {item.code} · {item.status === 'lobby' ? 'ESPERANDO' : item.status === 'playing' ? 'EN JUEGO' : 'TERMINADA'}</button>)}</div>}
    {error && <p role="alert">{error}</p>}
    <p className="seis-note">Reglas normales, sin reglas de casa. Online no suma DANZPOINTS. Si alguien tarda más de 45 segundos, la mesa juega por esa persona; si se va, su sitio pasa a Yeppo.</p>
    <button type="button" onClick={onBack}>VOLVER</button>
  </section>

  const game = room.game_state
  if (room.status === 'lobby' || room.status === 'closed' || !game) {
    const ready = room.players.length >= 2
    return <section className="seis-online" aria-label="Sala de espera">
      <small>{room.status === 'closed' ? 'MESA CERRADA' : 'SALA DE ESPERA'}</small>
      <h1 className="seis-online-bigcode" aria-label={`Código ${room.code.split('').join(' ')}`}>{room.code}</h1>
      <button type="button" onClick={() => void share()}>{copied ? '¡ENLACE COPIADO!' : '📲 INVITAR A MIS AMIGOS'}</button>
      <ul className="seis-online-players" aria-label="Quién está en la mesa">{Array.from({ length: room.seats }, (_, i) => { const player = room.players[i]; return <li key={i} style={{ ['--pc' as string]: PLAYER_COLOR[i] }}>{player ? <><b>{player.alias}</b>{player.me ? <small>TÚ</small> : null}{player.host ? <small>ANFITRIÓN</small> : null}</> : <span>{room.bots ? 'YEPPO SI NADIE LLEGA' : 'SITIO LIBRE'}</span>}</li> })}</ul>
      {room.status === 'closed' ? <p>Esta mesa ya se ha cerrado.</p> : room.host ? <button type="button" className="seis-call" disabled={!ready || busy} onClick={() => void start()}>{ready ? 'EMPEZAR PARTIDA' : 'ESPERANDO A UN AMIGO…'}</button> : <p role="status">Esperando a que {room.players.find(player => player.host)?.alias ?? 'el anfitrión'} empiece…</p>}
      {error && <p role="alert">{error}</p>}
      <button type="button" onClick={() => void leave()}>SALIR DE LA MESA</button>
    </section>
  }

  const match = toState(room)!
  const names = seatNames(room)
  const me = room.me ?? 0
  const you = match.players[me]
  const mineTurn = game.actor === me && game.phase !== 'over' && room.status === 'playing'
  const playTurn = mineTurn && game.phase === 'play'
  const blind = you.blind && game.phase === 'play'
  const legal = game.legal
  const last = game.log.at(-1)
  const others = match.players.map((_, i) => i).filter(i => i !== me)
  const ended = room.status === 'over' || game.phase === 'over'
  const tapCard = (id: number) => {
    if (!playTurn || (!blind && !legal.includes(id))) return
    if (blind || selected === id) void act(`p${id}`); else setSelected(id)
  }
  const sel = selected !== null && you.hand.includes(selected) ? cardOf(selected) : null
  const guide = ended ? null
    : game.phase === 'seis' && mineTurn ? '¡Te queda UNA carta! Pulsa DECIR SEIS o robarás dos.'
    : !mineTurn ? `Turno de ${names[game.actor ?? game.current] ?? '…'}${left !== null ? ` · ${left}s` : ''}`
    : game.phase !== 'play' ? PHASE_HELP[game.phase] ?? 'Elige una opción.'
    : blind ? 'Vinilo rallado: juegas a ciegas. Toca una carta o roba.'
    : legal.length ? `Tu turno${left !== null ? ` (${left}s)` : ''}: color ${colorName(match.color)}${match.lock ? ` · tiene que ser ${symbolName(match.lock)}` : ' o mismo símbolo'}.`
    : `No tienes jugada. Pulsa ROBAR${left !== null ? ` (${left}s)` : ''}.`
  return <section className="seis-table seis-online-table" style={{ ['--tint' as string]: COLOR_HEX[match.color] }} aria-label="Partida online de SEIS">
    <header className="seis-top"><div><small>ONLINE · MESA {room.code}</small><h1>SEIS</h1></div><div><button type="button" onClick={() => void leave()}>SALIR</button></div></header>
    <div className="seis-rivals">{others.map(i => {
      const seat = match.players[i], active = game.actor === i && !ended
      return <article key={i} className={`seis-rival${active ? ' is-turn' : ''}`} style={{ ['--rc' as string]: PLAYER_COLOR[i] }}>
        <span className="seis-rface" aria-hidden="true">{seat.ai ? '🤖' : names[i].slice(0, 2)}</span>
        <div><strong>{names[i]}</strong><small className="seis-persona">{seat.ai ? 'YEPPO JUEGA' : `J${i + 1}`}</small><span className="seis-fan" aria-label={`${seat.hand.length} cartas`}>{Array.from({ length: Math.min(seat.hand.length, 9) }, (_, k) => <i key={k} className="seis-back" style={{ ['--k' as string]: k }} />)}<b>{seat.hand.length}</b></span>
        {(seat.shield || seat.blind || seat.skip || seat.hand.length === 1) && <em>{seat.hand.length === 1 ? '¡UNA!' : seat.shield ? '🛡️ ESCUDO' : seat.blind ? '💿 A CIEGAS' : '⏭️ SE SALTA'}</em>}</div>
      </article>
    })}</div>
    <div className="seis-yeppo" role="status"><p>{last ? logLine(names, last) : 'Yeppo baraja.'}</p></div>
    <div className="seis-board">
      <button type="button" className={`seis-deck seis-back${playTurn && !legal.length ? ' is-next' : ''}`} disabled={!playTurn || busy} onClick={() => void act('d')} aria-label={`Robar del mazo (${game.deck} cartas)`}><CardBack /><span>ROBAR</span><small>{game.deck}</small></button>
      <div className="seis-pile" data-dir={match.direction} style={{ ['--pile' as string]: COLOR_HEX[match.color] }}>
        {match.discard[2] !== undefined && <span className="seis-under u2"><Card id={match.discard[2]} /></span>}
        {match.discard[1] !== undefined && <span className="seis-under u1"><Card id={match.discard[1]} /></span>}
        {match.discard[0] !== undefined && <span className={`seis-top-card${cardOf(match.discard[0]).special ? ' is-special' : ''}`} key={match.discard[0]}><Card id={match.discard[0]} big /></span>}
        <p className="seis-color"><ColorPip color={match.color} />COLOR <b>{colorName(match.color)}</b>{match.lock ? <> · SOLO <b>{symbolName(match.lock).toUpperCase()}</b></> : null}</p>
      </div>
    </div>
    {guide && !(mineTurn && !['play', 'seis'].includes(game.phase)) && <p className={`seis-guide ${mineTurn ? 'go' : 'wait'}`}>{guide}</p>}
    {error && <p role="alert" className="seis-guide pick">{error}</p>}
    <div className="seis-zone">
      {sel && playTurn && <div className="seis-info"><Card id={selected!} /><div><b>{cardLabel(selected!)}</b><p>{sel.special ? SPECIAL_INFO[sel.special].text : `Carta normal. Encaja con color ${colorName(match.color)} o con el mismo símbolo.`}</p><button type="button" className="seis-call" onClick={() => tapCard(selected!)}>JUGAR ESTA CARTA</button></div></div>}
      {mineTurn && game.phase !== 'play' && <div className="seis-choices" role="group" aria-label={PHASE_HELP[game.phase] ?? 'Elige'}><p>{PHASE_HELP[game.phase] ?? 'Elige'}</p>{choices(match, action => void act(action))}</div>}
      {!ended && game.phase !== 'discard' && <div className="seis-hand" aria-label="Tu mano" style={{ ['--n' as string]: you.hand.length }}>{you.hand.map((id, k) => {
        const ok = playTurn && (blind || legal.includes(id))
        return <button key={id} type="button" className={`seis-play${ok ? ' is-ok' : ''}${selected === id ? ' is-sel' : ''}`} style={{ ['--k' as string]: k }} disabled={!ok || busy} aria-label={blind ? 'Carta oculta' : cardLabel(id)} aria-pressed={selected === id} onClick={() => tapCard(id)}>{blind ? <span className="seis-card seis-back"><CardBack /></span> : <Card id={id} />}</button>
      })}</div>}
      {playTurn && <button type="button" className={`seis-draw${!legal.length ? ' is-next' : ''}`} disabled={busy} onClick={() => void act('d')}>ROBAR</button>}
      {ended && <div className="seis-over">
        {game.winner !== null ? <h2 style={{ color: PLAYER_COLOR[game.winner] }}>{game.winner === me ? '¡HAS GANADO!' : `¡${names[game.winner]} GANA!`}</h2> : <h2>MESA TERMINADA</h2>}
        <p>{game.winner === null ? 'Se ha ido la gente y la partida se queda aquí.' : game.capped ? 'Ya es de día: gana quien menos cartas arrastra.' : 'Se ha quedado sin cartas.'} Online · sin DANZPOINTS.</p>
        <ol className="seis-online-log" aria-label="Últimas jugadas">{game.log.slice(-5).map((entry, k) => <li key={k}>{logLine(names, entry)}</li>)}</ol>
        {room.host ? <button type="button" className="seis-call" disabled={busy || room.players.length < 2} onClick={() => void start()}>{room.players.length < 2 ? 'NO QUEDA NADIE PARA LA REVANCHA' : 'REVANCHA'}</button> : <p role="status">La revancha la lanza {room.players.find(player => player.host)?.alias ?? 'el anfitrión'}.</p>}
        <button type="button" onClick={() => void leave()}>SALIR</button>
      </div>}
    </div>
  </section>
}
