import { useCallback, useEffect, useRef, useState } from 'react'
import { useBackStep } from '../backStep'
import { dropInvite, keepInvite, shareInvite } from '../invite'
import { useAuth } from '../../auth/AuthProvider'
import { cardLabel, cardOf, COLORS, colorName, symbolName } from './engine.ts'
import { Card, CardBack, ColorPip } from './cardArt'
import { SPECIAL_INFO } from './cardInfo'
import { choices, COLOR_HEX, PHASE_HELP } from './tableParts'
import { playCue } from './feel.ts'
import { REACTIONS, cleanAlias, cleanCode, entryCue, freshEntries, logLine, present, roomError, secondsLeft, seatNames, toState, validCode, type RoomEntry, type RoomView } from './online.ts'
import { prizeLine } from './resume.ts'
import './seis.css'
import { useWakeLock } from '../wakeLock'

// SEIS online: cada persona en su móvil. El servidor reparte, guarda la mesa y valida cada jugada.
const ALIAS_KEY = 'danz-seis-alias-v1'
/** Última mesa abierta en este móvil, para volver sola al reabrir. */
export const ROOM_KEY = 'danz-seis-room-v1'
const PLAYER_COLOR = ['#c8f04a', '#ff5c8a', '#9b7dff', '#35c6d8']
const POLL_MS = 4000
const POLL_LIVE_MS = 15000
const BEAT_MS = 750
const store = (key: string, value: string | null) => { try { if (value === null) localStorage.removeItem(key); else localStorage.setItem(key, value) } catch { /* opcional */ } }
const stored = (key: string) => { try { return localStorage.getItem(key) } catch { return null } }

type Rpc = { data: unknown; error: { code?: string; message?: string } | null }

export default function SeisOnline({ onBack, initialCode = '', prize }: { onBack: () => void; initialCode?: string; prize?: { rivals: number; alias: string } }) {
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
  /** The invitation goes out from the button that opens the table, so nobody has to look for it later. */
  const invite = useCallback(async (roomCode: string) => {
    const sent = await shareInvite('seis', roomCode)
    if (sent === 'copied') { setCopied(true); window.setTimeout(() => setCopied(false), 2500) }
    if (sent === 'failed') setError(`Pásales el código ${roomCode}.`)
  }, [])
  const [tick, setTick] = useState(() => Date.now())
  // Quien llega por un enlace ve quién le invita, aunque aún no tenga cuenta.
  const [peek, setPeek] = useState<{ host: string; seats: number; taken: number } | null>(null)
  useEffect(() => {
    const wanted = cleanCode(initialCode)
    const sdk = auth.client
    if (!sdk || !validCode(wanted)) return
    let alive = true
    void (sdk as unknown as { rpc: (fn: string, args: object) => Promise<{ data: unknown }> }).rpc('danz_room_peek', { p_code: wanted }).then(response => {
      const data = response.data as { host?: string; seats?: number; taken?: number } | null
      if (alive && data?.host) setPeek({ host: data.host, seats: Number(data.seats), taken: Number(data.taken) })
    }, () => {})
    return () => { alive = false }
  }, [auth.client, initialCode])
  // Reacciones: cuando alguien manda una, sale un momento junto a su nombre.
  const [reaction, setReaction] = useState<{ alias: string; react: string; key: number } | null>(null)
  const reacts = useRef(new Map<string, number>())
  const [offline, setOffline] = useState(false)
  const [confirmLeave, setConfirmLeave] = useState(false)
  // Reproducción de las jugadas ajenas, una a una, con la foto pública de cada momento.
  const [beat, setBeat] = useState<RoomEntry | null>(null)
  const [moment, setMoment] = useState<{ seat: number; key: number } | null>(null)
  const queue = useRef<RoomEntry[]>([])
  const seen = useRef<{ room: string; n: number } | null>(null)
  const [reduced, setReduced] = useState(false)
  const [live, setLive] = useState(false)
  const fetchedAt = useRef(Date.now())
  const nudgedAt = useRef(0)
  const current = useRef<RoomView | null>(null)
  current.current = room
  const client = auth.client

  const call = useCallback(async (fn: string, args: Record<string, unknown>): Promise<Rpc> => {
    if (!client) return { data: null, error: { code: '42501' } }
    // Las funciones de sala están tipadas en database.ts; aquí se llaman por nombre.
    const response = await (client.rpc as unknown as (name: string, params: Record<string, unknown>) => Promise<Rpc>)(fn, args)
    return { data: response.data, error: response.error }
  }, [client])

  const actedAt = useRef(0)
  const show = useCallback((data: unknown) => {
    const next = data as RoomView | null
    if (!next || typeof next !== 'object' || !('version' in next)) return
    const shown = current.current
    if (shown && shown.id === next.id && shown.version > next.version) return
    for (const player of next.players) {
      const key = `${next.id}:${player.alias}`, count = player.react_n ?? 0, before = reacts.current.get(key)
      reacts.current.set(key, count)
      if (before !== undefined && count > before && player.react && !player.me) setReaction({ alias: player.alias, react: player.react, key: Date.now() })
    }
    fetchedAt.current = Date.now()
    setOffline(false)
    store(ROOM_KEY, next.status === 'closed' ? null : next.id)
    dropInvite()
    const log = next.game_state?.log ?? []
    const last = log.at(-1)?.n ?? 0
    if (!seen.current || seen.current.room !== next.id || (next.game_state && last < seen.current.n)) seen.current = { room: next.id, n: last }
    else if (last > seen.current.n) {
      queue.current.push(...freshEntries(log, seen.current.n, next.me))
      // Your own seat moved without you: the 45 seconds ran out and the table played for you.
      const forMe = log.filter(entry => entry.n > (seen.current?.n ?? 0) && entry.seat === next.me)
      if (forMe.length && Date.now() - actedAt.current > 4000) setError(`Se acabó tu tiempo y la mesa jugó por ti: ${forMe.map(entry => logLine(seatNames(next), entry)).join(' ')}`)
      seen.current = { room: next.id, n: last }
    }
    setRoom(next)
  }, [])
  const refresh = useCallback(async (id: string) => {
    const response = await call('danz_room_view', { p_room: id }).catch(() => ({ data: null, error: { code: 'net' } }))
    if (response.error) {
      if (response.error.code === '42501') {
        store(ROOM_KEY, null)
        if (current.current?.id === id) setError('Ya no estás en esa mesa: si tardas tres turnos seguidos, Yeppo juega por ti. Vuelve a entrar con el código y recuperas tu sitio.')
        setRoom(null)
      } else setOffline(true)
      return
    }
    show(response.data)
  }, [call, show])

  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)')
    const sync = () => setReduced(media.matches)
    sync(); media.addEventListener('change', sync)
    const down = () => setOffline(true)
    window.addEventListener('offline', down)
    return () => { media.removeEventListener('change', sync); window.removeEventListener('offline', down) }
  }, [])
  // Al volver a abrir SEIS se recupera la última mesa de este móvil.
  const resumed = useRef(false)
  useEffect(() => {
    if (!auth.user || resumed.current || initialCode || prize) return
    resumed.current = true
    const id = stored(ROOM_KEY)
    if (id) void refresh(id)
  }, [auth.user, initialCode, refresh])

  // Mesa con premio: se abre sola contra la casa, y se puede pedir otra al acabar.
  const prizeStarted = useRef(false)
  const startPrize = useCallback(async () => {
    if (!prize) return
    setBusy(true); setError('')
    const response = await call('danz_seis_prize_start', { p_opponents: prize.rivals, p_alias: prize.alias }).catch(() => ({ data: null, error: { code: 'net' } }))
    setBusy(false)
    if (response.error || !response.data) { setError(response.error?.code === '54000' ? 'Has jugado muchas mesas con premio en una hora. Prueba un poco más tarde.' : response.error?.code === '42501' ? 'Para el premio hacen falta correo confirmado e Instagram verificado.' : 'No se ha podido abrir la mesa con premio. Comprueba la conexión y vuelve a probar.'); return }
    show(response.data)
  }, [prize, call, show])
  useEffect(() => {
    if (!auth.user || !prize || prizeStarted.current) return
    prizeStarted.current = true
    void startPrize()
  }, [auth.user, prize, startPrize])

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
        if (!current.current || !Number.isFinite(version) || version > current.current.version) void refresh(roomId)
      })
      .subscribe(status => setLive(status === 'SUBSCRIBED'))
    const wake = () => { if (!document.hidden) void refresh(roomId) }
    document.addEventListener('visibilitychange', wake)
    window.addEventListener('online', wake)
    return () => { setLive(false); document.removeEventListener('visibilitychange', wake); window.removeEventListener('online', wake); void client.removeChannel(channel) }
  }, [client, roomId, refresh])
  // Sondeo de respaldo: más espaciado cuando el tiempo real está conectado.
  useEffect(() => {
    if (!roomId) return
    const poll = window.setInterval(() => { if (!document.hidden) void refresh(roomId) }, live ? POLL_LIVE_MS : POLL_MS)
    return () => window.clearInterval(poll)
  }, [roomId, live, refresh])

  // Reproduce la cola de jugadas ajenas: carta, color y cartas de cada asiento en ese momento.
  useEffect(() => {
    if (beat || !queue.current.length) return
    const next = queue.current.shift()!
    if (reduced) { queue.current = []; return }
    setBeat(next)
    playCue(entryCue(next))
    if (next.a === 's') setMoment({ seat: next.seat, key: next.n })
    const timer = window.setTimeout(() => setBeat(null), BEAT_MS)
    return () => window.clearTimeout(timer)
  }, [beat, room, reduced])
  useEffect(() => {
    if (!moment) return
    const timer = window.setTimeout(() => setMoment(null), 1400)
    return () => window.clearTimeout(timer)
  }, [moment])

  // Reloj de turno y empujón al servidor si quien tiene el turno no responde.
  useEffect(() => {
    if (room?.status !== 'playing') return
    const timer = window.setInterval(() => setTick(Date.now()), 1000)
    return () => window.clearInterval(timer)
  }, [room?.status])
  const left = room ? secondsLeft(room, tick, fetchedAt.current) : null
  // Si quien tiene el turno no responde, cualquier móvil avisa al servidor (y lo reintenta cada 5 s).
  useEffect(() => {
    if (!room || room.status !== 'playing' || left !== 0 || room.game_state?.actor === room.me) return
    if (Date.now() - nudgedAt.current < 5000) return
    nudgedAt.current = Date.now()
    void call('danz_room_nudge', { p_room: room.id }).then(response => { if (!response.error) show(response.data) }, () => setOffline(true))
  }, [room, left, tick, call, show])
  // «Te toca»: vibración, sonido y título de la pestaña; aviso a los 10 s.
  const myTurn = Boolean(room && room.status === 'playing' && room.game_state && room.game_state.actor === room.me && !beat)
  useWakeLock(Boolean(room && room.status !== 'closed'))
  useEffect(() => {
    if (!myTurn) return
    playCue('turn')
    const title = document.title
    document.title = '¡Te toca! · SEIS'
    return () => { document.title = title }
  }, [myTurn, room?.game_state?.step, room?.game_state?.phase])
  useEffect(() => {
    if (myTurn && left === 10) playCue('tick')
  }, [myTurn, left])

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
    const made = response.data as { id?: string; code?: string } | null, id = made?.id
    if (kind === 'create' && made?.code) void invite(made.code)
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
    setBusy(true); setError(''); actedAt.current = Date.now()
    const response = await call('danz_room_act', { p_room: room.id, p_version: room.version, p_action: action })
    setBusy(false)
    if (response.error) {
      setError(roomError(response.error.code, response.error.message))
      void refresh(room.id)
      return
    }
    playCue(action.startsWith('p') ? (Number(action.slice(1)) >= 70 ? 'special' : 'card') : action === 'd' ? 'draw' : action === 's' ? 'seis' : 'color', true)
    show(response.data)
  }
  const kick = async (alias: string) => {
    if (!room) return
    const response = await call('danz_room_kick', { p_room: room.id, p_alias: alias })
    if (response.error) setError(roomError(response.error.code, response.error.message)); else show(response.data)
  }
  const react = async (emoji: string) => {
    if (!room) return
    setReaction({ alias: 'TÚ', react: emoji, key: Date.now() })
    const response = await call('danz_room_react', { p_room: room.id, p_react: emoji })
    if (!response.error) show(response.data)
  }
  useEffect(() => { if (!reaction) return; const id = window.setTimeout(() => setReaction(null), 2600); return () => window.clearTimeout(id) }, [reaction])
  const leave = async () => {
    if (room) await call('danz_room_leave', { p_room: room.id })
    store(ROOM_KEY, null)
    setRoom(null); setSelected(null); setConfirmLeave(false)
  }
  // Volver al menú sin dejar el sitio: la mesa sigue y se puede volver desde «Tus mesas».
  const away = () => { setRoom(null); setSelected(null); setConfirmLeave(false); onBack() }
  // Phone Back: a table in play asks first; the waiting room keeps your seat; the first screen goes to the game menu.
  useBackStep(true, () => {
    if (!room) onBack()
    else if (room.status !== 'playing') away()
    else setConfirmLeave(value => !value)
  })
  const signIn = () => { keepInvite('seis', code); window.location.assign('/?seccion=cuenta') }
  const share = async () => { if (room) await invite(room.code) }
  // Invited and with a name already used on this phone: straight to the table, without asking anything.
  const joined = useRef(false)
  useEffect(() => {
    if (!auth.user || joined.current || !validCode(cleanCode(initialCode)) || name.length < 2) return
    joined.current = true
    void enter('join')
  }, [auth.user])

  if (!client || !auth.user) return <section className="seis-online" aria-label="SEIS online">
    {peek && <small className="seis-invite-who">{peek.host} TE INVITA · {peek.taken} DE {peek.seats} EN LA MESA</small>}
    <h1>SEIS ONLINE</h1>
    <p>{auth.loading ? 'Comprobando tu sesión…' : `Para jugar online con tus amigos tienes que iniciar sesión en la app.${code ? ` Guardamos tu invitación: al entrar en tu cuenta te sale el botón para ir a la mesa.` : ''} Pasa el móvil y contra la IA siguen abiertos sin cuenta.`}</p>
    {!auth.loading && client && <button type="button" className="seis-call" onClick={signIn}>INICIAR SESIÓN</button>}
    <button type="button" onClick={onBack}>{code ? 'MIENTRAS, UNA CONTRA YEPPO' : 'VOLVER'}</button>
  </section>

  const invited = validCode(cleanCode(initialCode))
  if (!room && prize) return <section className="seis-online" aria-label="SEIS con premio">
    <small>CON PREMIO · CONTRA LA CASA</small><h1>SEIS</h1>
    <p role="status">{busy ? 'Preparando la mesa en el servidor…' : error || 'Preparando la mesa…'}</p>
    {error && <button type="button" className="seis-call" onClick={() => void startPrize()}>REINTENTAR</button>}
    <button type="button" onClick={onBack}>VOLVER</button>
  </section>
  if (!room) return <section className="seis-online" aria-label="SEIS online">
    <small>{invited ? 'TE HAN INVITADO' : 'CADA UNO EN SU MÓVIL'}</small><h1>SEIS ONLINE</h1>
    <label className="seis-online-field"><span>TU NOMBRE EN LA MESA</span><input value={alias} maxLength={14} placeholder="EJ. LAURA" onChange={event => setAlias(event.target.value)} /></label>
    {invited ? <button type="button" className="seis-call seis-online-quick" disabled={busy} onClick={() => void enter('join')}>{busy ? 'ENTRANDO…' : 'ENTRAR EN LA MESA'}</button>
      : <button type="button" className="seis-call seis-online-quick" disabled={busy} onClick={() => void enter('create')}>{busy ? 'ABRIENDO MESA…' : 'INVITAR A MIS AMIGOS'}</button>}
    {error && <p role="alert">{error}</p>}
    {offline && <p role="status" className="seis-online-offline">Sin conexión. Reintentando…</p>}
    {!invited && <p className="seis-note">Se abre una mesa y eliges a quién mandar el enlace. Quien lo toque entra directo.</p>}
    {mine.length > 0 && <div className="seis-online-box"><h2>TUS MESAS ABIERTAS</h2>{mine.map(item => <button key={item.id} type="button" onClick={() => void enter('back', item.id)}>VOLVER A {item.code} · {item.status === 'lobby' ? 'ESPERANDO' : item.status === 'playing' ? 'EN JUEGO' : 'TERMINADA'}</button>)}</div>}
    <details className="seis-online-box"><summary>TENGO UN CÓDIGO</summary>
      <label className="seis-online-field"><span>CÓDIGO</span><input className="seis-online-code" value={code} inputMode="text" autoCapitalize="characters" placeholder="ABCDE" maxLength={5} onChange={event => setCode(cleanCode(event.target.value))} /></label>
      <button type="button" disabled={busy} onClick={() => void enter('join')}>ENTRAR</button>
    </details>
    {!invited && <details className="seis-online-box"><summary>OPCIONES DE LA MESA · {seats} SITIOS</summary>
      <div className="seis-online-row" role="group" aria-label="Sitios en la mesa">{[2, 3, 4].map(n => <button key={n} type="button" aria-pressed={seats === n} onClick={() => setSeats(n)}>{n} SITIOS</button>)}</div>
      <button type="button" className="seis-online-toggle" aria-pressed={bots} onClick={() => setBots(value => !value)}><b>{bots ? '✓ ' : ''}RELLENAR CON YEPPO</b><span>Los sitios libres los juegan los rivales de Yeppo.</span></button>
      <p className="seis-note">Reglas normales, sin DANZPOINTS. Si alguien tarda más de 45 segundos, la mesa juega por esa persona; si se va, su sitio pasa a Yeppo.</p>
    </details>}
    <button type="button" onClick={onBack}>VOLVER</button>
  </section>

  const game = room.game_state
  const people = present(room)
  const scoreboard = room.round > 0 && people.some(player => player.wins > 0) ? people.map(player => `${player.alias} ${player.wins}`).join(' · ') : ''
  if (room.status === 'lobby' || room.status === 'closed' || !game) {
    const ready = people.length >= 2
    return <section className="seis-online" aria-label="Sala de espera">
      <small>{room.status === 'closed' ? 'MESA CERRADA' : 'SALA DE ESPERA'}</small>
      <h1 className="seis-online-bigcode" aria-label={`Código ${room.code.split('').join(' ')}`}>{room.code}</h1>
      {room.status !== 'closed' && <button type="button" onClick={() => void share()}>{copied ? '¡ENLACE COPIADO!' : '📲 INVITAR A MIS AMIGOS'}</button>}
      {room.status !== 'closed' && <p className="seis-note">Quien toque el enlace entra directo. Hace falta tener cuenta.</p>}
      <ul className="seis-online-players" aria-label="Quién está en la mesa">{Array.from({ length: room.seats }, (_, i) => { const player = people[i]; return <li key={i} style={{ ['--pc' as string]: PLAYER_COLOR[i] }}>{player ? <><b>{player.alias}</b>{player.me ? <small>TÚ</small> : null}{player.host ? <small>ANFITRIÓN</small> : null}{room.host && !player.me && !room.prize ? <button type="button" className="seis-kick" aria-label={`Echar a ${player.alias} de la mesa`} onClick={() => void kick(player.alias)}>ECHAR</button> : null}</> : <span>{room.bots ? 'YEPPO SI NADIE LLEGA' : 'SITIO LIBRE'}</span>}</li> })}</ul>
      {room.status === 'closed' ? <p>Esta mesa ya se ha cerrado. Crea otra desde el menú online.</p> : room.host ? <button type="button" className="seis-call" disabled={!ready || busy} onClick={() => void start()}>{ready ? 'EMPEZAR PARTIDA' : 'ESPERANDO A UN AMIGO…'}</button> : <p role="status">Esperando a que {people.find(player => player.host)?.alias ?? 'el anfitrión'} empiece…</p>}
      {error && <p role="alert">{error}</p>}
      {offline && <p role="status" className="seis-online-offline">Sin conexión. Reintentando…</p>}
      <button type="button" onClick={() => void leave()}>{room.status === 'closed' ? 'VOLVER' : 'SALIR DE LA MESA'}</button>
    </section>
  }

  const match = toState(room)!
  // Mientras se reproduce una jugada ajena, la mesa enseña ese momento (carta, color y cartas de cada uno).
  if (beat) {
    match.discard = [beat.top, ...match.discard.filter(id => id !== beat.top)].slice(0, 3)
    match.color = COLORS[beat.color] ?? match.color
    beat.cards.forEach((count, seat) => { if (seat !== room.me && match.players[seat]) match.players[seat].hand = Array.from({ length: count }, () => -1) })
  }
  const names = seatNames(room)
  const me = room.me ?? 0
  const you = match.players[me]
  const mineTurn = game.actor === me && game.phase !== 'over' && room.status === 'playing' && !beat
  const playTurn = mineTurn && game.phase === 'play'
  const blind = you.blind && game.phase === 'play'
  const legal = game.legal
  const last = beat ?? game.log.at(-1)
  const others = match.players.map((_, i) => i).filter(i => i !== me)
  const ended = (room.status === 'over' || game.phase === 'over') && !beat
  const tapCard = (id: number) => {
    if (!playTurn || (!blind && !legal.includes(id))) return
    if (blind || selected === id) void act(`p${id}`); else setSelected(id)
  }
  const sel = selected !== null && you.hand.includes(selected) ? cardOf(selected) : null
  const guide = ended ? null
    : game.phase === 'seis' && mineTurn ? '¡Te queda UNA carta! Pulsa ¡SEIS! o robarás dos.'
    : beat ? `Juega ${names[beat.seat] ?? '…'}…`
    : !mineTurn ? `Turno de ${names[game.actor ?? game.current] ?? '…'}${left !== null ? ` · ${left}s` : ''}`
    : game.phase !== 'play' ? PHASE_HELP[game.phase] ?? 'Elige una opción.'
    : blind ? 'Vinilo rallado: juegas a ciegas. Toca una carta o roba.'
    : legal.length ? `Tu turno${left !== null ? ` (${left}s)` : ''}: color ${colorName(match.color)}${match.lock ? ` · tiene que ser ${symbolName(match.lock)}` : ' o mismo símbolo'}.`
    : `No tienes jugada. Pulsa ROBAR${left !== null ? ` (${left}s)` : ''}.`
  return <section className="seis-table seis-online-table" style={{ ['--tint' as string]: COLOR_HEX[match.color] }} aria-label="Partida online de SEIS">
    <header className="seis-top"><div><small>{room.prize ? 'CON PREMIO · CONTRA LA CASA' : `ONLINE · MESA ${room.code}`}</small><h1>SEIS</h1></div><div><button type="button" onClick={() => setConfirmLeave(true)}>SALIR</button></div></header>
    {offline && <p role="status" className="seis-online-offline">Sin conexión. Reintentando…</p>}
    <div className="seis-rivals">{others.map(i => {
      const seat = match.players[i], active = (beat ? beat.seat === i : game.actor === i) && !ended
      return <article key={i} className={`seis-rival${active ? ' is-turn' : ''}`} style={{ ['--rc' as string]: PLAYER_COLOR[i] }}>
        <span className="seis-rface" aria-hidden="true">{seat.ai ? '🤖' : names[i].slice(0, 2)}</span>
        <div><strong>{names[i]}</strong><small className="seis-persona">{seat.ai ? 'YEPPO JUEGA' : `J${i + 1}`}</small><span className="seis-fan" aria-label={`${seat.hand.length} cartas`}>{Array.from({ length: Math.min(seat.hand.length, 9) }, (_, k) => <i key={k} className="seis-back" style={{ ['--k' as string]: k }} />)}<b>{seat.hand.length}</b></span>
        {(seat.shield || seat.blind || seat.skip || seat.hand.length === 1) && <em>{seat.hand.length === 1 ? '¡UNA!' : seat.shield ? '🛡️ ESCUDO' : seat.blind ? '💿 A CIEGAS' : '⏭️ SE SALTA'}</em>}</div>
      </article>
    })}</div>
    <div className="seis-yeppo"><p>{last ? logLine(names, last) : 'Yeppo baraja.'}</p></div>
    <p className="seis-sr" aria-live="assertive">{mineTurn ? '¡Te toca!' : ''}</p>
    <div className="seis-board">
      <button type="button" className={`seis-deck seis-back${playTurn && !legal.length ? ' is-next' : ''}`} disabled={!playTurn || busy} onClick={() => void act('d')} aria-label={`Robar del mazo (${game.deck} cartas)`}><CardBack /><span>ROBAR</span><small>{game.deck}</small></button>
      <div className="seis-pile" data-dir={match.direction} style={{ ['--pile' as string]: COLOR_HEX[match.color] }}>
        {match.discard[2] !== undefined && <span className="seis-under u2"><Card id={match.discard[2]} /></span>}
        {match.discard[1] !== undefined && <span className="seis-under u1"><Card id={match.discard[1]} /></span>}
        {match.discard[0] !== undefined && <span className={`seis-top-card${cardOf(match.discard[0]).special ? ' is-special' : ''}`} key={match.discard[0]}><Card id={match.discard[0]} big /></span>}
        <p className="seis-color"><ColorPip color={match.color} />COLOR <b>{colorName(match.color)}</b>{match.lock ? <> · SOLO <b>{symbolName(match.lock).toUpperCase()}</b></> : null}</p>
      </div>
    </div>
    {guide && !(mineTurn && !['play', 'seis'].includes(game.phase)) && <p className={`seis-guide ${mineTurn ? 'go' : 'wait'}${mineTurn && left !== null && left <= 10 ? ' is-late' : ''}`}>{guide}</p>}
    {error && <p role="alert" className="seis-guide pick">{error}</p>}
    <div className="seis-zone">
      {sel && playTurn && <div className="seis-info"><Card id={selected!} /><div><b>{cardLabel(selected!)}</b><p>{sel.special ? SPECIAL_INFO[sel.special].text : `Carta normal. Encaja con color ${colorName(match.color)} o con el mismo símbolo.`}</p><button type="button" className="seis-call" onClick={() => tapCard(selected!)}>JUGAR ESTA CARTA</button></div></div>}
      {mineTurn && game.phase !== 'play' && <div className="seis-choices" role="group" aria-label={PHASE_HELP[game.phase] ?? 'Elige'}><p>{PHASE_HELP[game.phase] ?? 'Elige'}</p>{choices(match, action => void act(action))}</div>}
      {!ended && game.phase !== 'discard' && <div className="seis-hand" aria-label="Tu mano" style={{ ['--n' as string]: you.hand.length }}>{you.hand.map((id, k) => {
        const ok = playTurn && (blind || legal.includes(id))
        return <button key={id} type="button" className={`seis-play${ok ? ' is-ok' : ''}${selected === id ? ' is-sel' : ''}`} style={{ ['--k' as string]: k }} disabled={!ok || busy} aria-label={blind ? 'Carta oculta' : cardLabel(id)} aria-pressed={selected === id} onClick={() => tapCard(id)}>{blind ? <span className="seis-card seis-back"><CardBack /></span> : <Card id={id} />}</button>
      })}</div>}
      {!room.prize && <div className="seis-reacts" role="group" aria-label="Reacciones">{REACTIONS.map(emoji => <button key={emoji} type="button" aria-label={`Reaccionar con ${emoji}`} onClick={() => void react(emoji)}>{emoji}</button>)}</div>}
      {playTurn && <button type="button" className={`seis-draw${!legal.length ? ' is-next' : ''}`} disabled={busy} onClick={() => void act('d')}>ROBAR</button>}
      {ended && <div className="seis-over">
        {game.winner !== null ? <h2 style={{ color: PLAYER_COLOR[game.winner] }}>{game.winner === me ? '¡HAS GANADO!' : `¡${names[game.winner]} GANA!`}</h2> : <h2>MESA TERMINADA</h2>}
        <p>{game.winner === null ? 'Se ha ido la gente y la partida se queda aquí.' : game.capped ? 'Ya es de día: gana quien menos cartas arrastra.' : 'Se ha quedado sin cartas.'} {room.prize ? '' : ' Online · sin DANZPOINTS.'}</p>
        {room.prize && <p className="seis-prize-result" role="status">{room.award ? prizeLine(room.award.won, room.award.points, room.award.reason) : 'Apuntando el resultado…'}</p>}
        {scoreboard && <p className="seis-online-score" aria-label="Marcador de la sala">MARCADOR · {scoreboard}</p>}
        <ol className="seis-online-log" aria-label="Últimas jugadas">{game.log.slice(-5).map((entry, k) => <li key={k}>{logLine(names, entry)}</li>)}</ol>
        {room.prize ? <button type="button" className="seis-call" disabled={busy} onClick={() => { setRoom(null); void startPrize() }}>OTRA CON PREMIO</button> : room.host ? <button type="button" className="seis-call" disabled={busy || people.length < 2} onClick={() => void start()}>{people.length < 2 ? 'ESPERANDO A ALGUIEN PARA LA REVANCHA' : 'REVANCHA'}</button> : <p role="status">La revancha la lanza {people.find(player => player.host)?.alias ?? 'el anfitrión'}.</p>}
        {!room.prize && people.length < room.seats && <button type="button" onClick={() => void share()}>{copied ? '¡ENLACE COPIADO!' : '📲 INVITAR A OTRA PERSONA'}</button>}
        <button type="button" onClick={() => void leave()}>SALIR</button>
      </div>}
    </div>
    {reaction && <p className="seis-react-toast" key={reaction.key} role="status"><b>{reaction.alias}</b> <span>{reaction.react}</span></p>}
    {moment && <div className="seis-party" key={moment.key} aria-hidden="true" style={{ ['--pc' as string]: PLAYER_COLOR[moment.seat] ?? '#c8f04a' }}><i className="seis-beams" /><img src="/brand/danz-flower.svg" alt="" /><b>¡SEIS!</b><small>A {names[moment.seat]} LE QUEDA UNA</small></div>}
    {confirmLeave && <div className="seis-over" role="dialog" aria-modal="true" aria-label="Salir de la mesa">
      <h2>¿TE VAS?</h2>
      <p>Si vuelves al menú, sigues sentado: vuelve desde «Tus mesas» o con el código. Si abandonas, Yeppo juega por ti esta partida.</p>
      <button type="button" className="seis-call" autoFocus onClick={() => setConfirmLeave(false)}>SEGUIR JUGANDO</button>
      <button type="button" onClick={away}>VOLVER AL MENÚ</button>
      <button type="button" onClick={() => void leave()}>ABANDONAR LA MESA</button>
    </div>}
  </section>
}
