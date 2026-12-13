import assert from 'node:assert/strict'
import { after, afterEach, before, beforeEach, test } from 'node:test'
import { readdir, readFile } from 'node:fs/promises'
import { PGlite } from '@electric-sql/pglite'

// Salas online (SEIS): código para unirse, manos privadas, turnos validados en el servidor.
const db = new PGlite()
const A = '10000000-0000-4000-8000-000000000001'
const B = '10000000-0000-4000-8000-000000000002'
const C = '10000000-0000-4000-8000-000000000003'
const read = (path: string) => readFile(new URL(`../${path}`, import.meta.url), 'utf8')

type Seat = { seat: number; bot: boolean; cards: number }
type Game = { phase: string; actor: number | null; hand: number[]; legal: number[]; wish: number[]; strobe: unknown[]; seats: Seat[]; winner: number | null; current: number; log: { seat: number; a: string }[] }
type Room = { id: string; code: string; status: string; version: number; me: number | null; host: boolean; players: { alias: string; seat: number | null; me: boolean }[]; game_state: Game | null }

before(async () => {
  await db.exec(await read('supabase/tests/platform.sql'))
  await db.exec('alter table auth.users add column email text, add column email_confirmed_at timestamptz')
  await db.exec("create function auth.jwt() returns jsonb language sql stable as $$select coalesce(nullif(current_setting('request.jwt.claims',true),''),'{}')::jsonb$$")
  await db.exec(await read('supabase/tests/baseline.sql'))
  const files = await readdir(new URL('../supabase/migrations', import.meta.url))
  for (const suffix of ['_danz_private_gallery_client_access.sql', '_danz_event_passport.sql', '_danz_admin_events_codes.sql', '_danzpoints_event_pilot.sql']) {
    await db.exec(await read(`supabase/migrations/${files.find(file => file.endsWith(suffix))}`))
  }
  await db.exec(await read('supabase/tests/data.sql'))
  await db.exec(`insert into auth.users(id) values ('${C}')`)
  await db.exec('create schema cron; create function cron.schedule(text,text,text) returns bigint language sql as $$select 1::bigint$$')
  const snake = await read(`supabase/migrations/${files.find(file => file.endsWith('_danz_snake_competition.sql'))}`)
  await db.exec(snake.replace('create extension if not exists pg_cron;', '-- cron fixture'))
  await db.exec(await read(`supabase/migrations/${files.find(file => file.endsWith('_danz_snake_podium_identity.sql'))}`))
  await db.exec(await read(`supabase/migrations/${files.find(file => file.endsWith('_danz_seis.sql'))}`))
  await db.exec(await read(`supabase/migrations/${files.find(file => file.endsWith('_danz_game_rooms.sql'))}`))
})
beforeEach(async () => { await db.exec('begin') })
afterEach(async () => { await db.exec('rollback') })
after(async () => { await db.close() })

async function as<T>(id: string | null, fn: () => Promise<T>, role = 'authenticated') {
  await db.exec(`set local role ${role}`)
  await db.query("select set_config('request.jwt.claim.sub',$1,true), set_config('request.jwt.claims',$2,true)", [id ?? '', JSON.stringify({ sub: id, aal: 'aal1', is_anonymous: false })])
  let failed: unknown = null
  try { return await fn() } catch (error) { failed = error; throw error } finally { if (!failed) await db.exec('reset role') }
}
async function fails(id: string | null, sql: string, args: unknown[], code: string, role = 'authenticated') {
  await as(id, async () => {
    await db.exec('savepoint fails')
    try { await assert.rejects(() => db.query(sql, args), (error: { code?: string }) => error.code === code) } finally { await db.exec('rollback to savepoint fails; release savepoint fails') }
  }, role)
}
const one = async <T>(id: string, sql: string, args: unknown[] = []) => as(id, async () => (await db.query<{ v: T }>(sql, args)).rows[0].v)
const view = (id: string, room: string) => one<Room>(id, 'select public.danz_room_view($1) v', [room])

function choose(game: Game) {
  const others = game.seats.map(seat => seat.seat).filter(seat => seat !== game.actor)
  switch (game.phase) {
    case 'play': return game.legal[0] !== undefined ? `p${game.legal[0]}` : 'd'
    case 'seis': return 's'
    case 'color': return 'c1'
    case 'demand': return 'y-'
    case 'panas-who': return `a${others[0]}`
    case 'panas-how': return 'm1'
    case 'wishlist': return 'w0'
    case 'order': return 'o0'
    case 'resaca': return 'r0'
    case 'discard': return `q${game.hand[0]}`
    case 'strobe': return 'l0'
    case 'give': return 'g-'
    case 'yeppo': return 'e1'
    case 'boon': return 'b0'
    default: return 'd'
  }
}
async function openTable(seats = 2, bots = false) {
  const made = await one<{ id: string; code: string }>(A, 'select public.danz_room_create($1,$2,$3,$4) v', ['seis', seats, bots, 'Ana'])
  assert.match(made.code, /^[A-HJ-NP-Z2-9]{5}$/)
  const joined = await one<{ id: string }>(B, 'select public.danz_room_join($1,$2) v', [made.code.toLowerCase(), 'Bea'])
  assert.equal(joined.id, made.id)
  return made
}

test('a friend joins with the code, each phone sees only its own hand and the turn order is enforced', async () => {
  const room = await openTable()
  await fails(B, 'select public.danz_room_start($1)', [room.id], '42501')
  const started = await one<Room>(A, 'select public.danz_room_start($1) v', [room.id])
  assert.equal(started.status, 'playing')
  const a = await view(A, room.id), b = await view(B, room.id)
  assert.equal(a.game_state!.hand.length + b.game_state!.hand.length, 14)
  assert.deepEqual(a.game_state!.seats.map(seat => seat.cards), [7, 7])
  assert.equal(JSON.stringify(a).includes(JSON.stringify(b.game_state!.hand)), false, 'A no recibe la mano de B')
  assert.equal(a.players.length, 2)
  const actor = a.game_state!.actor === a.me ? A : B
  const waiting = actor === A ? B : A
  const turn = actor === A ? a : b
  await fails(waiting, 'select public.danz_room_act($1,$2,$3)', [room.id, turn.version, choose(turn.game_state!)], '22023')
  await fails(actor, 'select public.danz_room_act($1,$2,$3)', [room.id, turn.version - 1, choose(turn.game_state!)], '40001')
  await fails(actor, 'select public.danz_room_act($1,$2,$3)', [room.id, turn.version, 'p999'], '22023')
  await fails(C, 'select public.danz_room_view($1)', [room.id], '42501')
  await fails(null, "select public.danz_room_create('seis',2,false,'Anon')", [], '42501', 'anon')
  const pulses = await as(C, async () => (await db.query('select * from public.danz_room_pulse where room_id=$1', [room.id])).rows)
  assert.equal(pulses.length, 0, 'quien no está en la sala no ve su señal')
  const mine = await as(B, async () => (await db.query<{ version: number }>('select version from public.danz_room_pulse where room_id=$1', [room.id])).rows)
  assert.equal(mine[0].version, turn.version)
})

test('two people play a whole SEIS table online until someone empties the hand', async () => {
  const room = await openTable(3, true)
  const firstSeat = (await one<Room>(A, 'select public.danz_room_start($1) v', [room.id])).me
  let moves = 0
  for (; moves < 900; moves += 1) {
    const a = await view(A, room.id)
    if (a.status !== 'playing') break
    const who = a.game_state!.actor === a.me ? A : B
    const mine = who === A ? a : await view(B, room.id)
    await one<Room>(who, 'select public.danz_room_act($1,$2,$3) v', [room.id, mine.version, choose(mine.game_state!)])
  }
  const end = await view(B, room.id)
  assert.equal(end.status, 'over')
  assert.equal(end.game_state!.phase, 'over')
  assert.equal(end.game_state!.seats.length, 3)
  assert.equal(end.game_state!.seats[2].bot, true)
  assert.notEqual(end.game_state!.winner, null)
  assert.ok(end.game_state!.log.length > 0)
  // Revancha: empieza otra persona.
  const again = await one<Room>(A, 'select public.danz_room_start($1) v', [room.id])
  assert.equal(again.status, 'playing')
  assert.notEqual(again.me, firstSeat, 'en la revancha se gira la mesa')
})

test('a late player is played for by the server, and leaving hands the seat to Yeppo', async () => {
  const room = await openTable()
  await one<Room>(A, 'select public.danz_room_start($1) v', [room.id])
  const before = await view(A, room.id)
  const early = await one<Room>(A, 'select public.danz_room_nudge($1) v', [room.id])
  assert.equal(early.version, before.version, 'antes del plazo no pasa nada')
  await db.query("update danz_private.game_rooms set deadline = clock_timestamp() - interval '1 second' where id=$1", [room.id])
  const nudged = await one<Room>(B, 'select public.danz_room_nudge($1) v', [room.id])
  assert.equal(nudged.version, before.version + 1)
  assert.equal(nudged.game_state!.log[0].seat, before.game_state!.actor)
  await as(B, () => db.query('select public.danz_room_leave($1)', [room.id]))
  const after = await view(A, room.id)
  assert.equal(after.players.length, 1)
  assert.equal(after.status, 'over')
  await fails(B, 'select public.danz_room_view($1)', [room.id], '42501')
})

test('a full room and a started room refuse newcomers', async () => {
  const room = await openTable()
  await fails(C, 'select public.danz_room_join($1,$2)', [room.code, 'Cris'], '53400')
  await fails(C, 'select public.danz_room_join($1,$2)', ['ZZZZZ', 'Cris'], 'P0002')
  await fails(C, 'select public.danz_room_join($1,$2)', [room.code, '<x>'], '22023')
  const big = await one<{ id: string; code: string }>(A, 'select public.danz_room_create($1,$2,$3,$4) v', ['seis', 4, false, 'Ana'])
  await one(B, 'select public.danz_room_join($1,$2) v', [big.code, 'Bea'])
  await one(A, 'select public.danz_room_start($1) v', [big.id])
  await fails(C, 'select public.danz_room_join($1,$2)', [big.code, 'Cris'], '55000')
  const rooms = await one<{ code: string }[]>(B, 'select public.danz_room_mine() v')
  assert.equal(rooms.length, 2)
})
