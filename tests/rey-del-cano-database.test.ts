import assert from 'node:assert/strict'
import { after, before, test } from 'node:test'
import { readFile } from 'node:fs/promises'
import { PGlite } from '@electric-sql/pglite'
import { pgcrypto } from '@electric-sql/pglite/contrib/pgcrypto'

// Liga de Rey del Caño: PostgreSQL real en memoria, sin red ni datos de nadie.
const db = new PGlite({ extensions: { pgcrypto } })
const band = JSON.stringify({ n: 'Prueba', j: [{}, {}, {}, {}] }), none = '[[0,0,0,0],[0,0,0,0]]'
type Cross = { id: number; j: number; a: number; b: number; fecha: string | null; revisar: boolean; sala?: string; propuesta?: string; aplazado?: boolean; res: Record<string, { ga: number; gb: number; m: string }> }
type View = { yo: number; pendiente?: boolean; liga: { estado: string } | null; equipos: { id: number; apodo: string }[]; cruces: Cross[]; pendientes: { id: number; apodo: string }[]; dudas: unknown[] }

async function as<T>(role: 'anon' | 'authenticated' | 'postgres', sql: string, args: unknown[] = []): Promise<T> {
  await db.exec(`set role ${role}`)
  try { return Object.values((await db.query(sql, args)).rows[0] as object)[0] as T } finally { await db.exec('reset role') }
}
const call = <T,>(fn: string, ...args: unknown[]) => as<T>('authenticated', `select public.${fn}(${args.map((_, i) => '$' + (i + 1)).join(',')})`, args)
const admin = (que = 'ver', id: number | null = null, data = {}) => as<View>('authenticated', 'select public.cano_admin($1,$2,$3)', [que, id, JSON.stringify(data)])
/** The same person always gets the same account: the app's session, as the database sees it. */
const accounts: Record<string, string> = {}
async function mine(who: string, ...args: unknown[]): Promise<string | null> {
  if (!accounts[who]) accounts[who] = (await db.query<{ id: string }>('insert into auth.users default values returning id')).rows[0].id
  await db.query(`select set_config('test.uid', $1, false)`, [accounts[who]])
  try { return await call<string | null>('cano_mia', ...args) } finally { await db.exec(`select set_config('test.uid', '', false)`) }
}
const view = (key: string) => call<View>('cano_liga', key)
const hours = (n: number) => new Date(Date.now() + n * 36e5).toISOString()
const keys: Record<string, string> = {}
const ids: Record<string, number> = {}

before(async () => {
  await db.exec(`create role anon; create role authenticated; create schema extensions; create schema danz_private;
    grant usage on schema extensions, public to anon, authenticated;
    create schema auth; create table auth.users (id uuid primary key default gen_random_uuid());
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('test.uid', true), '')::uuid $$;
    create table danz_private.quien_manda (si boolean); insert into danz_private.quien_manda values (true);
    create function danz_private.require_admin_scopes(p text[]) returns uuid language plpgsql stable security definer set search_path = '' as $$
      begin if not (select si from danz_private.quien_manda) then raise exception 'Administrative permission and MFA required' using errcode = '42501'; end if; return gen_random_uuid(); end $$;`)
  await db.exec(await readFile(new URL('../supabase/migrations/20261227190000_rey_del_cano_liga.sql', import.meta.url), 'utf8'))
  await db.exec(await readFile(new URL('../supabase/migrations/20261227220000_rey_del_cano_cuentas.sql', import.meta.url), 'utf8'))
})
after(() => db.close())
/** A fresh two-team league whose first round has already started. */
async function league(...names: string[]) {
  await db.exec('truncate cano.resultados, cano.partes, cano.intentos, cano.cruces, cano.ligas, cano.llaves, cano.equipos restart identity cascade')
  for (const n of names) keys[n] = (await mine(n, n, band))!
  for (const p of (await admin()).pendientes) { ids[p.apodo] = p.id; await admin('acepta', p.id) }
  await admin('empezar', null, { nombre: 'Liga' })
}
/** The single pairing, with who is A and who is B. */
async function pair() {
  await league('Ana', 'Leo')
  const c = (await view(keys.Ana)).cruces[0], [a, b] = c.a === ids.Ana ? ['Ana', 'Leo'] : ['Leo', 'Ana']
  return { id: c.id, a: keys[a], b: keys[b], now: async () => (await view(keys.Ana)).cruces[0] }
}
const expire = (id: number) => db.query(`update cano.cruces set limite = now() - interval '1 second', limite_directo = now() - interval '1 second' where id = $1`, [id])

test('outsiders cannot touch the tables, the inner functions or the administration', async () => {
  for (const role of ['anon', 'authenticated'] as const) {
    for (const t of ['equipos', 'llaves', 'ligas', 'cruces', 'intentos', 'partes', 'resultados']) await assert.rejects(as(role, `select count(*) from cano.${t}`), /permission denied/)
    await assert.rejects(as(role, 'select cano.vista(1)'), /permission denied/)
  }
  await assert.rejects(as('anon', 'select public.cano_admin()'), /permission denied/)
  await db.exec('update danz_private.quien_manda set si = false')
  await assert.rejects(admin(), /MFA required/)
  await db.exec('update danz_private.quien_manda set si = true')
  assert.equal(await call('cano_liga', 'nada'), null)
})

test('one team per app account: no PIN, pending until accepted, unique nicknames', async () => {
  await db.exec('truncate cano.equipos cascade')
  await assert.rejects(call('cano_mia', 'Nadie', band), /Entra con tu cuenta/)
  await assert.rejects(as('anon', 'select public.cano_mia($1,$2)', ['Nadie', band]), /permission denied/)
  for (const [fn, n] of [['cano_apunta($1,$2,$3)', ['Ana', '1234', band]], ['cano_entra($1,$2)', ['Ana', '1234']]] as const) for (const role of ['anon', 'authenticated'] as const) await assert.rejects(as(role, `select public.${fn}`, [...n]), /permission denied/)
  await assert.rejects(as('anon', `select public.cano_liga('x')`), /permission denied/)
  assert.equal(await mine('rayo'), null, 'no team yet')
  const key = (await mine('rayo', '  El   Rayo ', band))!
  assert.equal((await view(key)).pendiente, true)
  assert.equal((await view(key)).equipos, undefined, 'a pending team sees nobody')
  await assert.rejects(mine('otro', 'el rayo', band), /ya está cogido/)
  await assert.rejects(mine('otro', '<b>', band), /apodo/)
  await assert.rejects(mine('otro', 'Raro', '{"j":[1]}'), /no se puede enviar/)
  const second = (await mine('rayo', 'Otro nombre', band))!
  assert.notEqual(second, key); assert.equal((await db.query('select 1 from cano.equipos')).rows.length, 1, 'the same account never gets a second team')
  const p = (await admin()).pendientes[0]
  assert.equal(p.apodo, 'El Rayo'); assert.equal(JSON.stringify(await admin()).includes(accounts.rayo), false, 'the account is never shown')
  await admin('acepta', p.id)
  assert.deepEqual((await view(key)).equipos.map(e => e.apodo), ['El Rayo'])
  assert.equal((await view((await mine('rayo'))!)).yo, p.id, 'another phone gets in with the account alone')
  await admin('fuera', p.id)
  await assert.rejects(mine('rayo'), /fuera de la liga/)
})

test('the calendar pairs everybody once, one match per round, Sundays at 22:00 in Madrid', async () => {
  for (const n of [2, 5, 6]) {
    const names = ['Uno', 'Dos', 'Tres', 'Cuatro', 'Cinco', 'Seis'].slice(0, n); await league(...names)
    const { cruces } = await view(keys.Uno)
    assert.equal(cruces.length, n * (n - 1) / 2)
    assert.equal(new Set(cruces.map(c => [c.a, c.b].sort().join())).size, cruces.length)
    const rounds = Math.max(...cruces.map(c => c.j)); assert.equal(rounds, n % 2 ? n : n - 1)
    for (let j = 1; j <= rounds; j++) { const l = cruces.filter(c => c.j === j).flatMap(c => [c.a, c.b]); assert.equal(new Set(l).size, l.length) }
  }
  const { rows } = await db.query<{ d: string; first: boolean }>(`select distinct to_char(limite at time zone 'Europe/Madrid', 'ID HH24:MI') d, bool_and(limite - inicio >= interval '5 days') over () first from cano.cruces`)
  assert.deepEqual(rows, [{ d: '7 22:00', first: true }])
  await assert.rejects(admin('empezar'), /Ya hay una liga/)
})

test('each first and second leg counts once, belongs to its player and allows one retry', async () => {
  const p = await pair()
  await assert.rejects(call('cano_resultado', p.a, p.id, 3, 1, none), /no estaba empezado/)
  assert.equal(await call('cano_empieza', p.a, p.id), 2)
  await assert.rejects(call('cano_resultado', p.a, p.id, 3, 1, none), /no estaba empezado/, 'nobody wins in two seconds')
  await db.exec(`update cano.intentos set desde = now() - interval '2 minutes'`)
  await assert.rejects(call('cano_resultado', p.a, p.id, 2, 2, none), /no puede ser/)
  await assert.rejects(call('cano_resultado', p.a, p.id, 3, 1, '[[4,0,0,0],[0,0,0,0]]'), /no puede ser/)
  await call('cano_resultado', p.a, p.id, 3, 1, '[[2,1,0,0],[0,0,0,1]]')
  await call('cano_resultado', p.a, p.id, 9, 0, none)
  assert.deepEqual({ ...(await p.now()).res.ida, g: 0 }, { ga: 3, gb: 1, m: 'jugado', g: 0 }, 'the second try does not replace the first')
  await assert.rejects(call('cano_empieza', p.a, p.id), /ya está jugado/)
  assert.equal(await call('cano_empieza', p.b, p.id), 2)
  assert.equal(await call('cano_empieza', p.b, p.id), 1)
  assert.equal(await call('cano_empieza', p.b, p.id), 0)
  assert.deepEqual((await p.now()).res.vuelta.m, 'sin jugar')
  await league('Ana', 'Leo', 'Eva', 'Bea')
  const other = (await view(keys.Ana)).cruces.find(c => c.j === 1 && c.a !== ids.Ana && c.b !== ids.Ana)!
  await assert.rejects(call('cano_empieza', keys.Ana, other.id), /no es tuyo/)
  await assert.rejects(call('cano_empieza', keys.Ana, (await view(keys.Ana)).cruces.find(c => c.j === 2 && (c.a === ids.Ana || c.b === ids.Ana))!.id), /todavía no ha empezado/)
})

test('a match started before the deadline still counts when it ends just after', async () => {
  const p = await pair(); await call('cano_empieza', p.a, p.id)
  await db.exec(`update cano.intentos set desde = now() - interval '2 minutes'`); await expire(p.id)
  assert.equal((await p.now()).res.ida.m, 'sin jugar')
  await call('cano_resultado', p.a, p.id, 2, 0, none)
  assert.equal((await p.now()).res.ida.m, 'jugado')
})

test('dates: propose, accept, swap by agreement and postpone alone only once', async () => {
  const p = await pair(), d1 = hours(24), d2 = hours(30)
  await assert.rejects(call('cano_fecha', p.a, p.id, 'propon', hours(24 * 30)), /se sale del plazo/)
  await call('cano_fecha', p.a, p.id, 'propon', d1)
  await assert.rejects(call('cano_fecha', p.a, p.id, 'acepta'), /ninguna fecha/, 'you cannot accept your own date')
  await call('cano_fecha', p.b, p.id, 'acepta')
  assert.equal(new Date((await p.now()).fecha!).toISOString(), d1)
  await call('cano_fecha', p.b, p.id, 'propon', d2)
  assert.equal(new Date((await p.now()).fecha!).toISOString(), d1, 'the agreed date stands until the other accepts')
  await call('cano_fecha', p.a, p.id, 'acepta')
  assert.equal(new Date((await p.now()).fecha!).toISOString(), d2)
  await call('cano_fecha', p.a, p.id, 'aplaza', hours(100))
  assert.equal((await p.now()).fecha, null)
  await assert.rejects(call('cano_fecha', p.a, p.id, 'aplaza', hours(110)), /Ya has gastado/)
  const extra = await db.query<{ ok: boolean }>(`select limite_directo = limite + interval '7 days' ok from cano.cruces`); assert.equal(extra.rows[0].ok, true)
})

test('if both proposed and never agreed, the game sets the date one day before the end', async () => {
  const p = await pair(); await call('cano_fecha', p.a, p.id, 'propon', hours(20)); await call('cano_fecha', p.b, p.id, 'propon', hours(22))
  await db.exec(`update cano.cruces set limite_directo = now() + interval '23 hours'`)
  assert.ok((await p.now()).fecha)
})

test('who does not turn up loses 3-0 when time runs out; nobody turning up gives nothing', async () => {
  const cases: [string, (p: Awaited<ReturnType<typeof pair>>) => Promise<unknown>, object][] = [
    ['only A came at the agreed time', async p => { await db.exec(`update cano.cruces set fecha = now()`); await call('cano_presente', p.a, p.id) }, { ga: 3, gb: 0, m: 'no vino' }],
    ['only B came', async p => { await db.exec(`update cano.cruces set fecha = now()`); await call('cano_presente', p.b, p.id) }, { ga: 0, gb: 3, m: 'no vino' }],
    ['A was there but at another hour', async p => { await db.exec(`update cano.cruces set fecha = now() - interval '5 hours'`); await call('cano_presente', p.a, p.id) }, { ga: 0, gb: 0, m: 'nadie' }],
    ['B proposed and A never answered', async p => call('cano_fecha', p.b, p.id, 'propon', hours(5)), { ga: 0, gb: 3, m: 'no vino' }],
    ['nobody did anything', async () => 0, { ga: 0, gb: 0, m: 'nadie' }],
  ]
  for (const [name, setup, want] of cases) {
    const p = await pair(); await setup(p); await expire(p.id)
    const { ga, gb, m } = (await p.now()).res.directo; assert.deepEqual({ ga, gb, m }, want, name)
    assert.equal((await view(p.a)).liga!.estado, 'acabada')
  }
})

test('a live result needs both phones to agree; if they differ, the administrator decides', async () => {
  let p = await pair()
  const first = await call<{ sala: string; rival: boolean }>('cano_presente', p.a, p.id), second = await call<{ sala: string; rival: boolean }>('cano_presente', p.b, p.id)
  assert.equal(first.rival, false); assert.equal(second.rival, true); assert.equal(first.sala, second.sala)
  assert.equal(JSON.stringify(await view(p.a)).includes(first.sala), false, 'the room is not in the public view')
  await call('cano_directo', p.a, p.id, 4, 2, none); assert.equal((await p.now()).res.directo, undefined)
  await call('cano_directo', p.b, p.id, 4, 2, none); assert.equal((await p.now()).res.directo.ga, 4)
  p = await pair(); await call('cano_presente', p.a, p.id); await call('cano_presente', p.b, p.id)
  await call('cano_directo', p.a, p.id, 4, 2, none); await call('cano_directo', p.b, p.id, 2, 4, none)
  assert.equal((await p.now()).revisar, true); assert.equal((await admin()).dudas.length, 1)
  await admin('decide', p.id, { ga: 1, gb: 2 }); assert.equal((await p.now()).res.directo.m, 'decidido'); assert.equal((await admin()).dudas.length, 0)
  p = await pair(); await call('cano_presente', p.a, p.id); await assert.rejects(call('cano_directo', p.a, p.id, 4, 2, none), /Falta tu rival/)
})
