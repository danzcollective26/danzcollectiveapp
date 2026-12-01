import { useEffect, useRef, useState } from 'react'
import ArcadeMenu from '../ArcadeMenu'
import SelectionReel from '../SelectionReel'
import { useAuth } from '../../auth/AuthProvider'
import { useIdentity } from '../../auth/useIdentity'
import { apply, cardLabel, cardOf, colorName, COLORS, createMatch, humanWon, legalPlays, needsHuman, personaOf, QUICK_MS, seatName, stepAi, timeUp, symbolName, SYMBOLS, type Level, type SeisState } from './engine.ts'
import { chooseSeisBack, readSeisProgress, recordSeisResult, unlockedBacks } from './progress.ts'
import YeppoMascot from '../../yeppo/YeppoMascot'
import { SPECIAL_INFO, SymbolArt } from './cardInfo'
import './seis.css'

const LENGTHS = [{ id: 'full', name: 'MESA COMPLETA', note: 'Hasta que alguien se quede sin cartas.' }, { id: 'quick', name: 'RÁPIDA · 3 MIN', note: 'Al acabar el tiempo gana quien tenga menos cartas. Solo práctica.' }]
const LEVELS: { id: Level; name: string; note: string }[] = [
  { id: 'facil', name: 'FÁCIL', note: 'Juega casi al azar y a veces se olvida el SEIS.' },
  { id: 'normal', name: 'NORMAL', note: 'Prioriza números altos y cartas especiales.' },
  { id: 'dificil', name: 'DIFÍCIL', note: 'Guarda las fuertes y aprieta cuando te queda poco.' },
]
const RIVALS = [
  { id: '1', name: '1 RIVAL', note: 'Una mesa corta.' },
  { id: '2', name: '2 RIVALES', note: 'Más jaleo, mismas reglas.' },
  { id: '3', name: '3 RIVALES', note: 'La mesa llena.' },
]
const PRIZES = [
  { id: 'local', name: 'PRÁCTICA', note: 'En este navegador. No suma DANZPOINTS.' },
  { id: 'ranked', name: 'CON PREMIO', note: 'El servidor rejuega la partida y decide los puntos.' },
]

export default function SeisGame({ onBack }: { onBack: () => void }) {
  const auth = useAuth()
  const identity = useIdentity()
  const [page, setPage] = useState('play')
  const [rivals, setRivals] = useState('1')
  const [level, setLevel] = useState<Level>('normal')
  const [prize, setPrize] = useState('local')
  const [length, setLength] = useState('full')
  const [quickLeft, setQuickLeft] = useState<number | null>(null)
  const [progress, setProgress] = useState(readSeisProgress)
  const [match, setMatch] = useState<SeisState | null>(null)
  const [paused, setPaused] = useState(false)
  const [notice, setNotice] = useState('')
  const [serverNote, setServerNote] = useState('')
  const [reduced, setReduced] = useState(false)
  const [selected, setSelected] = useState<number | null>(null)
  const [tutorial, setTutorial] = useState<number | null>(() => { try { return localStorage.getItem('danz-seis-tutorial-v1') ? null : 0 } catch { return null } })
  const closeTutorial = () => { setTutorial(null); try { localStorage.setItem('danz-seis-tutorial-v1', '1') } catch { /* optional */ } }
  const actions = useRef<string[]>([])
  const ticket = useRef<{ id: string } | null>(null)
  const recorded = useRef('')
  const live = useRef<SeisState | null>(null)
  const alive = useRef(true)
  live.current = match

  useEffect(() => { alive.current = true; return () => { alive.current = false } }, [])
  useEffect(() => {
    const media = window.matchMedia('(prefers-reduced-motion: reduce)')
    const sync = () => setReduced(media.matches)
    sync(); media.addEventListener('change', sync)
    return () => media.removeEventListener('change', sync)
  }, [])
  useEffect(() => {
    const hide = () => { if (document.hidden) setPaused(true) }
    document.addEventListener('visibilitychange', hide)
    return () => document.removeEventListener('visibilitychange', hide)
  }, [])
  useEffect(() => {
    if (!match || paused || tutorial !== null || match.phase === 'over' || needsHuman(match)) return
    const timer = window.setTimeout(() => setMatch(current => current && current.phase !== 'over' && !needsHuman(current) ? stepAi(current) : current), reduced ? 0 : 420)
    return () => window.clearTimeout(timer)
  }, [match, paused, tutorial, reduced])
  useEffect(() => {
    if (!match || match.phase !== 'over') return
    const key = `${match.rng}:${match.step}:${match.winner}`
    if (recorded.current === key) return
    recorded.current = key
    setProgress(recordSeisResult(humanWon(match), match.perfect))
  }, [match])
  useEffect(() => {
    const current = ticket.current
    if (!match || match.phase !== 'over' || !current || !auth.client) return
    const log = actions.current.join(',')
    const abort = new AbortController()
    void (async () => {
      try {
        const response = await auth.client!.rpc('danz_seis_submit', { p_id: current.id, p_actions: log }).abortSignal(abort.signal)
        const value = object(response.data)
        if (response.error || value.saved !== true || !Number.isSafeInteger(value.points)) throw new Error('invalid')
        if (alive.current) setServerNote(value.won === true ? `El servidor ha validado la victoria: ${value.points} DANZPOINTS (${String(value.reason)}).` : 'El servidor ha revisado la partida y no concede puntos.')
      } catch {
        if (abort.signal.aborted || !alive.current) return
        setServerNote('La partida ha terminado aquí. El servidor no ha concedido puntos.')
      }
    })()
    return () => abort.abort()
  }, [match, auth.client])

  // SE1 quick game: the countdown stops while paused, in the tutorial or once the table is over.
  useEffect(() => {
    if (!match || quickLeft === null || paused || tutorial !== null || match.phase === 'over') return
    const id = window.setInterval(() => setQuickLeft(left => {
      if (left === null) return left
      const next = left - 250
      if (next <= 0) { setMatch(current => current ? timeUp(current) : current); return 0 }
      return next
    }), 250)
    return () => window.clearInterval(id)
  }, [match?.phase, quickLeft === null, paused, tutorial])

  async function start() {
    const opponents = Number(rivals)
    setNotice(''); setServerNote(''); actions.current = []; ticket.current = null; recorded.current = ''; setPaused(false)
    setQuickLeft(prize === 'local' && length === 'quick' ? QUICK_MS : null)
    if (prize === 'local') {
      setMatch(createMatch(1 + Math.floor(Math.random() * 2147483646), opponents, level))
      return
    }
    if (!auth.user || !identity.data?.verified || !auth.client) {
      setNotice('Para el premio hacen falta correo confirmado e Instagram verificado. La práctica sigue abierta.')
      return
    }
    const id = crypto.randomUUID()
    const alias = `DANZER-${auth.user.id.slice(0, 4).toUpperCase()}`
    const response = await auth.client.rpc('danz_seis_start', { p_id: id, p_opponents: opponents, p_level: level, p_alias: alias })
    const value = object(response.data)
    const seed = Number(value.seed)
    if (response.error || value.id !== id || !Number.isSafeInteger(seed) || seed < 1 || value.level !== level || Number(value.opponents) !== opponents) {
      setNotice(response.error?.code === '42501' ? 'Confirma el correo y verifica Instagram para optar al premio.' : 'No se ha podido preparar la partida puntuable.')
      return
    }
    ticket.current = { id }
    setMatch(createMatch(seed, opponents, level))
  }

  function act(action: string) {
    const current = live.current
    if (!current || !needsHuman(current)) return
    const next = apply(current, action)
    if (!next.ok) return
    if (ticket.current) actions.current.push(action)
    live.current = next.state
    setMatch(next.state)
  }

  if (!match) return <ArcadeMenu title="SEIS" eyebrow="DE LA MAÑANA, QUÉ JALEO" art="/arcade/seis-mark.svg" accent="#d9ff6b" tabs={[{ id: 'play', label: 'JUGAR' }, { id: 'settings', label: 'DORSO' }, { id: 'help', label: 'CÓMO JUGAR' }]} page={page} onPage={setPage} onBack={onBack} action={{ label: 'JUGAR AHORA', onClick: () => void start() }} footer={prize === 'ranked' ? '10 PUNTOS SI EL SERVIDOR VALIDA LA VICTORIA' : 'PRÁCTICA LOCAL · SIN DANZPOINTS'}>
    {page === 'play' && <div className="menu-setup-stack">
      <SelectionReel label="Rivales" choices={RIVALS} value={rivals} onChange={setRivals}><div className="console-mode-icon">6</div></SelectionReel>
      <SelectionReel label="Nivel de la IA" choices={LEVELS} value={level} onChange={id => setLevel(id as Level)} />
      <SelectionReel label="Premio" choices={PRIZES} value={prize} onChange={setPrize} />
      {prize === 'local' && <SelectionReel label="Duración" choices={LENGTHS} value={length} onChange={setLength} />}
      <p className="seis-note">Victorias en este navegador: {progress.wins}. Racha: {progress.streak}. SEIS perfectos: {progress.perfect}.</p>
      {notice && <p role="alert">{notice}</p>}
    </div>}
    {page === 'settings' && <div className="menu-settings" role="group" aria-label="Dorso de carta">{unlockedBacks(progress).map(item => <button key={item.id} type="button" aria-pressed={progress.back === item.id} onClick={() => setProgress(chooseSeisBack(item.id))}>{item.name}</button>)}<small>Los dorsos se desbloquean a la 1, 3 y 7 victorias locales. No cambian las reglas ni los puntos.</small></div>}
    {page === 'help' && <div className="menu-help"><h2>QUÉDATE SIN CARTAS.</h2><p>Juega una carta del mismo color o del mismo símbolo. Si no puedes, roba una: si encaja, sale sola.</p><p>Con una carta hay que decir <b>SEIS</b> antes del turno siguiente. Si no, robas dos.</p><p>Las especiales salen sobre cualquier color, menos Jack gordo: solo sobre un Jack o si no tienes otra jugada.</p><small>Yeppo vacila y, a veces, tapa un marrón. La práctica no suma DANZPOINTS. En el modo con premio el servidor reparte la semilla y rejuega tus decisiones.</small></div>}
  </ArcadeMenu>

  const you = match.players[0]
  const legal = legalPlays(match)
  const blind = you.blind && match.phase === 'play'
  const yourTurn = match.phase === 'play' && match.current === 0
  const guide = match.phase === 'over' ? null
    : match.phase === 'seis' ? { tone: 'hot', text: '¡Te queda UNA carta! Pulsa ¡SEIS! o robarás dos.' }
    : match.current !== 0 ? { tone: 'wait', text: `Turno de ${seatName(match.current)}…` }
    : match.phase !== 'play' ? { tone: 'pick', text: PHASE_HELP[match.phase] ?? 'Elige una opción.' }
    : blind ? { tone: 'pick', text: 'Vinilo rallado: juegas a ciegas. Toca una carta o roba.' }
    : legal.length ? { tone: 'go', text: `Tu turno: juega una carta resaltada (color ${colorName(match.color)}${match.lock ? ` · tiene que ser ${symbolName(match.lock)}` : ' o mismo símbolo'}). Toca para ver qué hace.` }
    : { tone: 'pick', text: 'No tienes jugada. Pulsa ROBAR: si la que robas encaja, sale sola.' }
  const tapCard = (id: number) => {
    if (!yourTurn || (!blind && !legal.includes(id))) return
    if (blind || selected === id) { setSelected(null); act(`p${id}`) } else setSelected(id)
  }
  const sel = selected !== null && you.hand.includes(selected) ? cardOf(selected) : null
  return <section className="seis-table" data-back={progress.back} aria-label="Partida de SEIS" onKeyDown={event => { if (event.key === 'Escape') { event.preventDefault(); setPaused(true) } }}>
    <header className="seis-top"><div><small>DE LA MAÑANA, QUÉ JALEO</small><h1>SEIS</h1></div>{quickLeft !== null && <span className={`seis-clock${quickLeft <= 30000 ? ' is-low' : ''}`} aria-label="Tiempo de la partida rápida">{Math.floor(Math.ceil(quickLeft / 1000) / 60)}:{String(Math.ceil(quickLeft / 1000) % 60).padStart(2, '0')}</span>}<div><button type="button" aria-label="Cómo se juega" onClick={() => { setPaused(true); setTutorial(0) }}>?</button><button type="button" onClick={() => setPaused(true)}>PAUSA</button><button type="button" onClick={onBack}>SALIR</button></div></header>
    <div className="seis-rivals">{match.players.slice(1).map((seat, index) => {
      const seatIndex = index + 1, active = match.current === seatIndex && match.phase !== 'over'
      return <article key={seatName(seatIndex)} className={`seis-rival${active ? ' is-turn' : ''}`} style={{ ['--rc' as string]: RIVAL_COLOR[index] }}>
        <span className="seis-rface" aria-hidden="true">{personaOf(seatIndex) ? <img src={`/arcade/seis/av-${personaOf(seatIndex)!.style}.webp`} alt="" width="44" height="44" /> : seatName(seatIndex).split(' ').map(w => w[0]).join('').slice(0, 2)}</span>
        <div><strong>{seatName(seatIndex)}</strong><small className="seis-persona">{personaOf(seatIndex)?.tag}</small><span className="seis-fan" aria-label={`${seat.hand.length} cartas`}>{Array.from({ length: Math.min(seat.hand.length, 9) }, (_, k) => <i key={k} className="seis-back" style={{ ['--k' as string]: k }} />)}<b>{seat.hand.length}</b></span>
        {(seat.shield || seat.blind || seat.skip || seat.hand.length === 1) && <em>{seat.hand.length === 1 ? '¡UNA!' : seat.shield ? '🛡️ ESCUDO' : seat.blind ? '💿 A CIEGAS' : '⏭️ SE SALTA'}</em>}</div>
      </article>
    })}</div>
    <div className="seis-yeppo" role="status"><span className="seis-yeppo-face" aria-hidden="true"><YeppoMascot expression="wink" /></span><p>{match.log.at(-1) ?? 'Yeppo baraja.'}</p></div>
    <div className="seis-board">
      <button type="button" className={`seis-deck seis-back${yourTurn && !legal.length ? ' is-next' : ''}`} disabled={!yourTurn} onClick={() => act('d')} aria-label={`Robar del mazo (${match.deck.length} cartas)`}><span>ROBAR</span><small>{match.deck.length}</small></button>
      <div className="seis-pile" style={{ ['--pile' as string]: COLOR_HEX[match.color] }}>
        {match.discard[2] !== undefined && <span className="seis-under u2"><Card id={match.discard[2]} /></span>}
        {match.discard[1] !== undefined && <span className="seis-under u1"><Card id={match.discard[1]} /></span>}
        {match.discard[0] !== undefined && <span className="seis-top-card" key={match.discard[0]}><Card id={match.discard[0]} big /></span>}
        <p className="seis-color">COLOR <b>{colorName(match.color)}</b>{match.lock ? <> · SOLO <b>{symbolName(match.lock).toUpperCase()}</b></> : null}</p>
      </div>
    </div>
    {guide && <p className={`seis-guide ${guide.tone}`}>{guide.text}</p>}
    <div className="seis-zone">
      {sel && yourTurn && <div className="seis-info"><Card id={selected!} /><div><b>{cardLabel(selected!)}</b><p>{sel.special ? SPECIAL_INFO[sel.special].text : `Carta normal. Encaja con color ${colorName(match.color)} o con el mismo símbolo.`}</p><button type="button" className="seis-call" onClick={() => tapCard(selected!)}>JUGAR ESTA CARTA</button></div></div>}
      {match.phase !== 'play' && match.phase !== 'over' && match.phase !== 'discard' && <div className="seis-choices" role="group" aria-label={PHASE_HELP[match.phase] ?? 'Elige'}><p>{PHASE_HELP[match.phase] ?? 'Elige'}</p>{choices(match, act)}</div>}
      {match.phase !== 'over' && match.phase !== 'discard' && <div className="seis-hand" aria-label="Tu mano" style={{ ['--n' as string]: you.hand.length }}>{you.hand.map((id, k) => {
        const ok = yourTurn && (blind || legal.includes(id))
        return <button key={id} type="button" className={`seis-play${ok ? ' is-ok' : ''}${selected === id ? ' is-sel' : ''}`} style={{ ['--k' as string]: k }} disabled={!ok} aria-label={blind ? 'Carta oculta' : cardLabel(id)} aria-pressed={selected === id} onClick={() => tapCard(id)}>{blind ? <span className="seis-card seis-back" /> : <Card id={id} />}</button>
      })}</div>}
      {match.phase === 'play' && match.current === 0 && <button type="button" className={`seis-draw${!legal.length ? ' is-next' : ''}`} onClick={() => act('d')}>ROBAR</button>}
      {match.phase === 'discard' && <div className="seis-choices">{choices(match, act)}</div>}
      {match.phase === 'over' && <div className="seis-over"><h2>{humanWon(match) ? 'MANO VACÍA' : 'OTRA MESA'}</h2><p>{humanWon(match) ? (match.perfect ? 'SEIS dicho y ganado.' : 'Te has quedado sin cartas.') : `${seatName(match.winner ?? 1)} cierra la mano.`}</p><p>{serverNote || (ticket.current ? 'Comprobando la partida en el servidor…' : 'Práctica local. No suma DANZPOINTS.')}</p><button type="button" className="seis-call" onClick={() => setMatch(null)}>OTRA PARTIDA</button><button type="button" onClick={onBack}>SALIR</button></div>}
    </div>
    {paused && match.phase !== 'over' && tutorial === null && <div className="seis-over"><h2>PAUSA</h2><p>La mesa espera. Al volver de otra aplicación también se para.</p><button type="button" className="seis-call" onClick={() => setPaused(false)}>SEGUIR</button><button type="button" onClick={onBack}>SALIR</button></div>}
    {tutorial !== null && <div className="seis-over seis-tutorial" role="dialog" aria-modal="true" aria-label="Cómo se juega"><p className="seis-tut-icon" aria-hidden="true">{TUTORIAL[tutorial].icon}</p><h2>{TUTORIAL[tutorial].title}</h2><p>{TUTORIAL[tutorial].text}</p>{tutorial < TUTORIAL.length - 1 ? <button type="button" className="seis-call" onClick={() => setTutorial(tutorial + 1)}>SIGUIENTE →</button> : <button type="button" className="seis-call" onClick={() => { closeTutorial(); setPaused(false) }}>¡A JUGAR!</button>}<button type="button" onClick={() => { closeTutorial(); setPaused(false) }}>SALTAR</button></div>}
  </section>
}

const RIVAL_COLOR = ['#d9ff6b', '#ff789f', '#ba9efa']
const COLOR_HEX: Record<string, string> = { negro: '#3a3a40', lima: '#d9ff6b', rosa: '#ff789f', violeta: '#ba9efa', agua: '#8dd8c8' }
const PHASE_HELP: Record<string, string> = {
  color: 'Elige el color que manda ahora.', demand: 'Si quieres, exige un símbolo o número (o ninguno).',
  'panas-who': '¿Con quién haces panas?', 'panas-how': '¿Protección mutua o intercambio de carta?',
  wishlist: 'Wishlist: quédate una de estas tres.', order: 'Ordena las que vuelven al mazo.',
  resaca: 'Estás de resaca: elige cómo pasarla.', discard: 'Descarta una carta.', strobe: 'Luz estrobo: quédate con una de las enseñadas.',
  give: '¿Te la quedas o se la das a alguien?', yeppo: 'Yeppo te ayuda: ¿escudo o robar y jugar?', boon: 'Flor negra: ¿escudo o consejo?',
}
const TUTORIAL = [
  { icon: '🃏', title: 'QUÉDATE SIN CARTAS', text: 'Juega una carta del mismo COLOR o del mismo SÍMBOLO que la de la mesa. Las que puedes jugar salen resaltadas. Si no tienes ninguna, ROBA.' },
  { icon: '✨', title: 'LAS ESPECIALES LA LÍAN', text: 'Toca una carta para ver qué hace y vuelve a tocarla para jugarla. Panas, Drop, Resaca, Vinilo rallado… cada una tiene su truco.' },
  { icon: '6️⃣', title: 'GRITA ¡SEIS!', text: 'Cuando te quede UNA carta, pulsa ¡SEIS! antes de que pase el turno. Si te lo callas, robas dos y Yeppo te vacila.' },
] as const

function Card({ id, big = false }: { id: number; big?: boolean }) {
  const card = cardOf(id)
  const info = card.special ? SPECIAL_INFO[card.special] : null
  return <span className={`seis-card${big ? ' big' : ''}${card.special ? ' special' : ''}`} data-color={card.color ?? 'comodin'}>
    <small className="corner">{card.special ? info!.icon : card.symbol}</small>
    <span className="face">{card.special ? <><span className="sp-icon">{info!.icon}</span><b className="sp-name">{specialShort(card.special)}</b></> : <SymbolArt symbol={card.symbol ?? ''} size={big ? 54 : 36} />}</span>
    <small className="corner end">{card.color ? colorName(card.color) : 'COMODÍN'}</small>
  </span>
}
function specialShort(special: string) {
  if (special === 'flor-negra') return 'FLOR NEGRA'
  if (special === 'flor-blanca') return 'FLOR BLANCA'
  if (special === 'jack-cruzado') return 'JACK CRUZADO'
  if (special === 'jack-gordo') return 'JACK GORDO'
  if (special === 'doble-jack') return 'DOBLE JACK'
  if (special === 'panas-fuerte') return 'PANAS FUERTE'
  if (special === 'vinilo-rallado') return 'VINILO RALLADO'
  if (special === 'luz-estrobo') return 'LUZ ESTROBO'
  return special.toUpperCase()
}
function choices(match: SeisState, act: (action: string) => void) {
  if (match.phase === 'color') return COLORS.map((color, index) => <button key={color} type="button" className={`seis-c-${color}`} onClick={() => act(`c${index}`)}>{colorName(color)}</button>)
  if (match.phase === 'demand') return <>{SYMBOLS.map(symbol => <button key={symbol} type="button" onClick={() => act(`y${symbol === 'flor' ? 'f' : symbol === 'vinilo' ? 'v' : symbol === 'jack' ? 'j' : 'l'}`)}>{symbolName(symbol)}</button>)}{'0123456789'.split('').map(number => <button key={number} type="button" onClick={() => act(`y${number}`)}>{number}</button>)}<button type="button" onClick={() => act('y-')}>NINGUNO</button></>
  if (match.phase === 'panas-who') return match.players.map((_, index) => index === match.current ? null : <button key={index} type="button" onClick={() => act(`a${index}`)}>{seatName(index)}</button>)
  if (match.phase === 'panas-how') return <><button type="button" onClick={() => act('m0')}>PROTECCIÓN</button><button type="button" onClick={() => act('m1')}>INTERCAMBIAR</button></>
  if (match.phase === 'wishlist') return match.wish.map((id, index) => <button key={id} type="button" className="seis-choice" aria-label={`Quedarme ${cardLabel(id)}`} onClick={() => act(`w${index}`)}><Card id={id} /></button>)
  if (match.phase === 'order') return <><button type="button" onClick={() => act('o0')}>ARRIBA {cardLabel(match.wish[0])}</button><button type="button" onClick={() => act('o1')}>ARRIBA {cardLabel(match.wish[1])}</button></>
  if (match.phase === 'resaca') return <><button type="button" onClick={() => act('r0')}>DESCARTAR UNA</button><button type="button" onClick={() => act('r1')}>ROBAR DOS Y ELEGIR</button></>
  if (match.phase === 'discard') return match.players[match.current].hand.map(id => <button key={id} type="button" className="seis-choice" aria-label={`Descartar ${cardLabel(id)}`} onClick={() => act(`q${id}`)}><Card id={id} /></button>)
  if (match.phase === 'strobe') return match.strobe.map((item, index) => <button key={`${item.player}-${item.card}`} type="button" className="seis-choice" aria-label={`Elegir ${cardLabel(item.card)} de ${seatName(item.player)}`} onClick={() => act(`l${index}`)}><Card id={item.card} /></button>)
  if (match.phase === 'give') return <><button type="button" onClick={() => act('g-')}>QUEDÁRMELA</button>{match.players.map((_, index) => index === match.current ? null : <button key={index} type="button" onClick={() => act(`g${index}`)}>DAR A {seatName(index)}</button>)}</>
  if (match.phase === 'yeppo') return <><button type="button" onClick={() => act('e0')}>ESCUDO</button><button type="button" onClick={() => act('e1')}>ROBAR Y JUGAR</button></>
  if (match.phase === 'boon') return <><button type="button" onClick={() => act('b0')}>ESCUDO</button><button type="button" onClick={() => act('b1')}>CONSEJO</button></>
  if (match.phase === 'seis') return <><button type="button" className="seis-call" onClick={() => act('s')}>DECIR SEIS</button><button type="button" onClick={() => act('n')}>ME LO CALLO</button></>
  return null
}
function object(value: unknown) {
  return value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {}
}
