// Pantallas de torneo y clasificación.
import { nube } from './nube.js';
import * as T from './torneo.js';
import { BARES } from './bares.js';
import { newCode } from './net.js';
const $ = (id) => document.getElementById(id);
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
const NOPE = 'No se ha podido guardar. Hace falta conexión y permiso para participar en esta página.';
// h: { show, toast, face(id, color), store, alias(), mine(), play(partido), link(hash), mark(n) }
export function makeCopa(h) {
  let N = null, code = '', T0 = null, gente = [], res = {}, offs = [], listOff = null, busy = false, size = 4, lastKey = '', slow = 0, got = false, tableOff = null, lease = 0;
  const img = (id, team) => { const i = new Image(); i.src = h.face(id, team); i.alt = ''; return i; };
  const guard = async (f) => { if (busy) return false; busy = true; try { await f(); return true; } catch (e) { console.warn('nube', e?.code); h.toast(NOPE); return false; } finally { busy = false; } };
  const stop = () => { for (const f of offs) f(); offs = []; clearTimeout(slow); };
  const solo = () => { $('soloT').hidden = $('soloL').hidden = N.comun; };
  const nick = () => { for (const i of document.querySelectorAll('.apodo')) if (document.activeElement !== i) i.value = h.store.get('nombre', ''); };

  /* ---------- Lista ---------- */
  async function list() {
    h.show('torneos'); nick(); $('torL').replaceChildren(el('p', '', 'Buscando torneos…')); N = await nube(); solo(); listOff?.();
    const late = setTimeout(() => $('torL').replaceChildren(el('p', '', 'No llegan los torneos. Comprueba la conexión.')), 10000);
    listOff = N.db.collection('torneos').orderBy('t', 'desc').limit(12).onSnapshot((s) => {
      if (!s.metadata?.fromCache) clearTimeout(late); const l = s.docs.map((d) => [d.id, T.leeTorneo(d.data())]).filter(([id, t]) => t && /^[A-Z0-9]{5}$/.test(id));
      $('torL').replaceChildren(...(l.length ? l.map(([id, t]) => { const b = el('button', 'fila'); b.append(el('strong', '', t.n), el('i', '', t.st === 'abierto' ? 'Abierto' : 'En juego'), el('small', '', `${t.size} parejas, ${t.r ? 'reglas de cada sala' : 'reglas normales'}`)); b.onclick = () => open(id); return b; }) : [el('p', '', 'Todavía no hay ninguno. Crea el primero.')]));
    }, () => { clearTimeout(late); $('torL').replaceChildren(el('p', '', 'No llegan los torneos. Vuelve a entrar.')); });
  }
  async function create() {
    const id = newCode(), n = $('torN').value.trim().slice(0, 24) || 'Torneo de ' + h.alias(), t = Date.now();
    if (await guard(async () => { N = await nube(); await N.db.doc('torneos/' + id).set({ n, org: N.uid, size, r: +$('torR').value, st: 'abierto', t }); await N.db.doc(`torneos/${id}/gente/${N.uid}`).set({ n: h.alias(), c: h.mine(), p: 0, s: 1, t }); })) open(id);
  }

  /* ---------- Un torneo ---------- */
  async function open(id) {
    listOff?.(); listOff = null; if (id !== code || !offs.length) { stop(); code = id; T0 = null; gente = []; res = {}; lastKey = ''; got = false; }
    h.show('torneo'); nick(); paint(); if (offs.length) return;
    N = await nube(); if (code !== id || offs.length) return; solo();
    const dead = () => { stop(); h.toast('Se ha perdido la conexión con el torneo. Vuelve a entrar.'); };
    slow = setTimeout(() => { if (!got) $('torS').textContent = 'No llega el torneo. Comprueba la conexión.'; }, 10000);
    offs = [N.db.doc('torneos/' + id).onSnapshot((s) => { if (!s.exists && s.metadata?.fromCache) return; got = true; T0 = T.leeTorneo(s.data()); paint(); }, dead),
      N.db.collection(`torneos/${id}/gente`).onSnapshot((s) => { gente = T.leeGente(s.docs); paint(); }, dead),
      N.db.collection(`torneos/${id}/partidos`).onSnapshot((s) => { res = Object.fromEntries(s.docs.map((d) => [d.id, d.data()])); paint(); }, dead)];
  }
  const me = () => gente.find((q) => q.u === N?.uid);
  const join = (p, s) => guard(() => N.db.doc(`torneos/${code}/gente/${N.uid}`).set({ n: h.alias(), c: h.mine(), p, s, t: me()?.t || Date.now() }));
  const nameOf = (p) => p ? T.junto(p.n) : 'Por decidir';
  function paint() {
    if (document.body.dataset.panel !== 'torneo') return; const key = JSON.stringify([T0, gente, res, got, h.mine()]); if (key === lastKey) return; lastKey = key;
    const t = T0, boss = t && t.org === N?.uid; $('torT').textContent = t?.n ?? 'Torneo'; $('torC').textContent = code; $('torS').textContent = t ? '' : got ? 'No encuentro ese torneo. Comprueba el código.' : 'Entrando…';
    for (const q of ['torP', 'torK', 'torB', 'torJ', 'torW', 'torG', 'torA', 'torX', 'torNo']) $(q).hidden = true; if (!t) return;
    if (t.st === 'abierto') {
      const g = T.sitios(gente, t.size), mine = me(), n = g.flat().filter(Boolean).length; $('torK').hidden = !N.comun; $('torP').hidden = $('torNo').hidden = false;
      $('torS').textContent = `Elige pareja y puesto. ${n === 1 ? 'Hay 1 persona apuntada' : `Hay ${n} personas apuntadas`} de ${t.size * 2}. Los huecos los llena la gente de la gira.`;
      $('torP').replaceChildren(...g.map((p, i) => { const d = el('div', 'par'); d.append(el('small', '', 'Pareja ' + (i + 1)), ...[1, 0].map((s) => { const q = p[s], b = el('button'), w = el('span'); if (q) b.append(img(q.c, 0)); w.append(el('small', '', s ? 'Ataque' : 'Defensa'), el('b', '', q ? q.n : 'Libre')); b.append(w); b.disabled = !!q && q.u !== N.uid; b.setAttribute('aria-pressed', !!q && q.u === N.uid); b.onclick = () => { if (!q) join(i, s); }; return b; })); return d; }));
      $('torG').hidden = !boss; $('torG').disabled = !n; $('torA').hidden = !mine; if (!boss) $('torS').textContent += ' El sorteo lo hace quien creó el torneo.'; return;
    }
    const c = T.cuadro(t, code, res), win = T.campeon(t, c), next = T.mio(c, N.uid); let now = c.findIndex((r) => r.some((g) => g.w < 0)); if (now < 0) now = c.length - 1;
    $('torB').hidden = false; $('torB').replaceChildren(...c.map((row, r) => { const d = el('div', 'ronda'); d.append(el('h3', '', T.ronda(t.size, r)), el('small', '', BARES[row[0].mesa].name)); const box = el('div', 'cruces'); for (const g of row) { const q = el('div', 'cruce'); if (g === next) q.classList.add('tuyo'); for (const [k, p] of [[0, g.A], [1, g.B]]) { const l = el('div', g.w === k ? 'gana' : g.w >= 0 ? 'cae' : ''); if (p) l.append(img(p.c[0], k), img(p.c[1], k)); const nm = el('span', '', nameOf(p)); if (p?.u.includes(N.uid)) nm.classList.add('yo'); l.append(nm, el('b', '', g.s ? g.s[k] : '')); q.append(l); } box.append(q); } d.append(box); return d; }));
    requestAnimationFrame(() => { const x = $('torB').children[now]; if (x) $('torB').scrollLeft = x.offsetLeft - 8; });
    if (win) { $('torW').hidden = false; $('torWF').replaceChildren(img(win.c[0], 0), img(win.c[1], 0)); $('torWN').textContent = nameOf(win); $('torS').textContent = win.u.includes(N.uid) ? 'El torneo es vuestro. La ronda, también.' : 'Torneo terminado.'; }
    else if (next?.A && next?.B) { const mineA = next.A.u.includes(N.uid), foe = mineA ? next.B : next.A; $('torJ').hidden = false; $('torJ').textContent = `Jugar ${['la final', 'la semifinal', 'los cuartos'][c.length - 1 - next.r] ?? ''}`; $('torS').textContent = `Os toca contra ${nameOf(foe)} en ${BARES[next.mesa].name}${t.r ? ': ' + BARES[next.mesa].rule.filter((x) => !/perdiendo/.test(x)).join(' ') : ', a 5 goles.'}`; }
    else if (next) $('torS').textContent = 'Habéis pasado de ronda. Falta que acabe el otro partido.';
    else $('torS').textContent = t.pares.some((p) => p.u.includes(N.uid)) ? 'Estáis fuera de este torneo. Podéis seguir el cuadro desde aquí.' : 'Estás viendo el cuadro.';
    const stuck = boss && c.flat().find((g) => g.w < 0 && g.A && g.B && g !== next); $('torX').hidden = !stuck; if (stuck) { $('torX').dataset.m = stuck.m; $('torX').textContent = `Si no se presentan: decidir ${nameOf(stuck.A)} contra ${nameOf(stuck.B)}`; }
  }
  const cast = (g, side) => { const [A, B] = side ? [g.B, g.A] : [g.A, g.B], f = (k) => [...A[k], ...B[k]]; return { u: f('u'), n: f('n'), c: f('c'), foe: B }; };
  const game = (m) => T.cuadro(T0, code, res).flat().find((g) => g.m === m);
  async function playNext() {
    const g = T0 && T.mio(T.cuadro(T0, code, res), N.uid); if (!g?.A || !g.B || busy) return; const people = [...g.A.u, ...g.B.u].filter(Boolean).length, side = g.A.u.includes(N.uid) ? 0 : 1;
    const base = { code, m: g.m, mesa: g.mesa, r: T0.r, goals: g.goals, title: `${T.ronda(T0.size, g.r).replace('finales', 'final')}: ${T0.n}`, last: g.r === Math.log2(T0.size) - 1, people };
    if (people < 2) { const c = cast(g, side); return h.play({ ...base, ...c, side, seat: c.u.indexOf(N.uid), lvl: T.nivel(c.foe, g.r) }); }
    // Con más gente: quien llega antes abre la mesa (y la mantiene mientras siga ahí); el resto se une.
    const c = cast(g, 0); busy = true; let host = false;
    try { host = (await N.db.doc(`torneos/${code}/mesas/${g.m}`).acquire({ holder: N.uid, ttlMs: 25000 })).acquired; } catch { host = c.u.find(Boolean) === N.uid; } finally { busy = false; }
    clearInterval(lease); const spec = { ...base, ...c, side: 0, seat: c.u.indexOf(N.uid), online: true, host, table: T.mesaDe(code, g.m) };
    if (host) lease = setInterval(() => { if (h.current() !== spec) return clearInterval(lease); N.db.doc(`torneos/${code}/mesas/${g.m}`).acquire({ holder: N.uid, ttlMs: 25000 }).catch(() => {}); }, 10000);
    h.play(spec);
  }
  // Apunta el resultado (lo hace el móvil que ha calculado el partido)
  async function result(spec, score) {
    const s = spec.side ? [score[1], score[0]] : [...score], path = `torneos/${spec.code}/partidos/${spec.m}`, d = { s, w: s[0] > s[1] ? 0 : 1, by: N.uid, t: Date.now() };
    for (let k = 0; k < 4; k++) { try { if (!(await N.db.doc(path).get()).exists) await N.db.doc(path).set(d); return; } catch (e) { if (e?.code === 'invalid_argument') break; await new Promise((r) => setTimeout(r, 700 * (k + 1) + Math.random() * 400)); } } h.toast(NOPE);
  }

  /* ---------- Clasificación ---------- */
  async function rank() {
    h.show('liga'); $('ligaL').replaceChildren(el('p', '', 'Cargando…')); $('ligaM').textContent = new Date().toLocaleDateString('es', { month: 'long', year: 'numeric' }); N = await nube(); solo(); tableOff?.();
    const late = setTimeout(() => $('ligaL').replaceChildren(el('p', '', 'No llega la clasificación. Comprueba la conexión.')), 10000);
    tableOff = N.db.collection('liga').orderBy('t', 'desc').limit(300).onSnapshot((s) => {
      if (!s.metadata?.fromCache) clearTimeout(late); const l = T.tabla(s.docs.map((d) => T.leeFicha(d.id, d.data())));
      $('ligaL').replaceChildren(...(l.length ? l.map((f, i) => { const d = el('div', 'puesto'), dv = T.division(f.p), w = el('span'), sm = el('small', '', `${dv[1]}. Ganados ${f.g}, perdidos ${f.l}${f.x ? `, torneos ${f.x}` : ''}`); d.style.setProperty('--d', dv[2]); if (f.u === N.uid) d.classList.add('yo'); w.append(el('strong', '', f.n), sm); d.append(el('i', '', i + 1), img(f.c, 0), w, el('b', '', f.p)); return d; }) : [el('p', '', 'Este mes no ha puntuado nadie. Gana un partido online contra otra persona y estrenas la tabla.')]));
    }, () => { clearTimeout(late); $('ligaL').replaceChildren(el('p', '', 'No llega la clasificación. Vuelve a entrar.')); });
  }
  let chain = Promise.resolve();
  const score = (won, cup) => (chain = chain.then(async () => { // cada persona escribe solo su ficha
    try { const n = await nube(); if (!n.comun && !window.PRUEBA) return; const ref = n.db.doc('liga/' + n.uid), old = await ref.get(), a = T.leeFicha(n.uid, old.data()), b = T.suma(a, won, cup); await ref.set({ n: h.alias(), c: h.mine(), m: T.mes(), p: b.p, g: b.g, l: b.l, x: b.x, k: b.k, t: Date.now() }); const up = T.division(b.p)[1] !== T.division(a.p)[1]; h.mark(b.p - a.p, b.p, up ? T.division(b.p)[1] : ''); } catch (e) { console.warn('liga', e?.code); }
  }));

  /* ---------- Botones ---------- */
  $('torneoB').onclick = () => { h.wake(); list(); }; $('ligaB').onclick = () => { h.wake(); rank(); }; $('torCrea').onclick = create; $('torJ').onclick = () => { h.wake(); playNext(); };
  $('torG').onclick = () => guard(async () => { if (!gente.length) return; await N.db.doc('torneos/' + code).update({ st: 'jugando', pares: T.sorteo(gente, T0.size, code) }); });
  $('torA').onclick = () => guard(() => N.db.doc(`torneos/${code}/gente/${N.uid}`).delete()); $('torV').onclick = () => { stop(); list(); };
  let sure = 0; $('torX').onclick = () => { const b = $('torX'); if (Date.now() - sure > 4000) { sure = Date.now(); b.textContent = 'Toca otra vez y lo decide la máquina'; setTimeout(() => { lastKey = ''; paint(); }, 4100); return; } const g = game(b.dataset.m); if (g?.A && g.B) guard(() => { const s = T.azar(code, g.m, g.A, g.B, g.goals, g.lead); return N.db.doc(`torneos/${code}/partidos/${g.m}`).set({ s, w: s[0] > s[1] ? 0 : 1, by: N.uid, t: Date.now() }); }); };
  $('torZ').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b) return; size = +b.value; for (const q of $('torZ').children) q.setAttribute('aria-pressed', q === b); });
  $('torCopia').onclick = async () => { const u = h.link('T-' + code); try { await navigator.clipboard.writeText(u); $('torCopia').textContent = 'Copiado'; setTimeout(() => ($('torCopia').textContent = 'Copiar enlace'), 1800); } catch { h.toast(u, 9000); } };
  for (const i of document.querySelectorAll('.apodo')) i.addEventListener('input', () => { h.store.set('nombre', i.value.trim().slice(0, 14)); $('nombre').value = i.value.trim().slice(0, 14); });
  for (const i of document.querySelectorAll('.apodo')) i.addEventListener('change', () => { const m = me(); if (T0?.st === 'abierto' && m && m.n !== h.alias()) join(m.p, m.s); });
  return { list, open, rank, result, score, stop, leave() { listOff?.(); tableOff?.(); listOff = tableOff = null; }, get uid() { return N?.uid; } };
}
