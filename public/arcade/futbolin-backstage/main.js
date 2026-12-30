import { Game, MARRONES, Bot, RODS, MINE, DIR, T, RITMO, AIM, REACH, pickRod, seatRods, slot } from './sim.js';
import { open as openTable, newCode, cleanCode, IN_CLAUDE } from './net.js';
import { makeTable } from './table.js';
import { BARES, stars } from './bares.js';
import { GENTE, TIROS, quien } from './gente.js';
import { unlock, play, roll, mute } from './son.js';
import { makeCopa } from './copa.js';
import { junto } from './torneo.js';
import { DIBUJOS } from './muneco.js';
import { NOMBRES, TIPOS } from './mesas.js';
import { COLORES, PRIMERO, MIA, kitDe, limpia, limpiaMesa, separa, sitio } from './equipo.js';
import { RETOS, nota, metas } from './retos.js';

const $ = (id) => document.getElementById(id), clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const kept = {}; // sigue funcionando aunque el navegador no deje guardar
const store = { get(k, d) { if (k in kept) return kept[k]; try { return localStorage.getItem('futbolin.' + k) ?? d; } catch { return d; } }, set(k, v) { kept[k] = String(v); try { localStorage.setItem('futbolin.' + k, v); } catch {} } };
const won = () => { let w = {}; try { w = JSON.parse(store.get('ronda', '{}')) || {}; } catch {} return Object.fromEntries(BARES.filter((b) => w[b.id] > 0).map((b) => [b.id, clamp(w[b.id] | 0, 1, 3)])); };
const unlocked = (i) => i === 0 || !!won()[BARES[i - 1].id];
// Plantilla: con quién puedes jugar. Empiezas con Juanfranela y Chicha-Bass; al resto los fichas ganándoles.
const crew = () => { let l = null; try { l = JSON.parse(store.get('gente', 'null')); } catch {} if (!Array.isArray(l)) { const w = won(); l = ['juanfranela', 'chicha', ...BARES.filter((b) => w[b.id]).map((b) => b.who[1])]; store.set('gente', JSON.stringify(l)); } l = l.filter((id) => GENTE.some((g) => g.id === id)); if (l.length < 2) { const w = won(); l = [...new Set(['juanfranela', 'chicha', ...BARES.filter((b) => w[b.id]).map((b) => b.who[1])])]; store.set('gente', JSON.stringify(l)); } return l; };
const miKit = () => limpia(store.get('kit', PRIMERO)) ?? PRIMERO, miMesa = () => limpiaMesa(store.get('mimesa', '4.4.0')), miEquipo = () => store.get('equipo', '').slice(0, 14);
const mesaMia = () => clamp(+store.get('mesa', 0) | 0, 0, MIA);
const mine1 = () => (crew().includes(store.get('yo', 'juanfranela')) ? store.get('yo', 'juanfranela') : 'juanfranela'), mate1 = () => { const c = store.get('pareja', 'chicha'); return crew().includes(c) && c !== mine1() ? c : crew().find((q) => q !== mine1()); };
window.G = Object.fromEntries(GENTE.map((g) => [g.id, g.look])); const table = await makeTable($('mesa'));
const LVL = { novato: 0, bar: 1, maestro: 2 };

let mode = 'menu', game = new Game(), cfg = { pairs: true, bar: null, mesa: 0 }, bots = [], hands = [], me = 0, seat = 1, swaps = 0;
let view = game.snapshot(), seen = null, muted = store.get('mudo', '0') === '1', paused = false, coach = 9, coachT = 0;
let chars = ['chicha', 'juanfranela', 'jokannon', 'bauldozer'], rec = [], goalAt = 0, skip = false, lastFx = [0, 0, 0, 0], lastF = '', hostAway = false, ctl = [], saved = new Map(), pic = '', introT = 0;
let app = null, net = null, lobby = null, code = '', guests = new Map(), lastSent = 0, heardHost = 0, snaps = [], offset = Infinity, ping = 0, want = null, again = 0, tor = null, copa = null; // tor: el partido de torneo que se está jugando

/* ---------- Sonido ---------- */
mute(muted); let barT = 0;
function sounds(v, now) {
  const e = v.e; if (seen) {
    if (e[0] !== seen[0]) { play(e[3] < 0.13 ? 'pisa' : 'golpe', 0.3 + 0.8 * e[3], 1, e[3]); if (e[3] > 0.55) table.burst(v.b[0], 0.02, v.b[1], 7, ['#fff2c0', '#ffc24a'], 0.5 + e[3] * 0.4, 0.3, true); }
    if (e[6] !== seen[6]) play('poste', 0.3 + 0.7 * e[5]); else if (e[1] !== seen[1]) play('banda', 0.2 + 0.7 * e[5], 1, 0.2 + e[5]);
    if (e[4] !== seen[4]) shout(v);
    if (e[2] !== seen[2]) { $('grito').hidden = true;
      goalAt = performance.now(); skip = false; play('gol', 1); navigator.vibrate?.([40, 60, 90]); setTimeout(() => (mode === 'duo' || v.c === me ? play('aplauso', 0.6) : play('vaso', 0.5)), 350);
      table.burst(clamp(v.b[0], -0.1, 0.1), 0.06, Math.sign(v.b[1]) * 0.55, 110, [kits[v.c].shirt, kits[v.c].alt, '#f3f0e8', '#d9ff6b'], 1.1, 2.4);
    }
  }
  const h = hands[0], q = h && h.cur >= 0 ? v.x[h.cur] : 0; if (h && h.cur === h.was && Math.abs(q - h.wx) > 0.02 && now - barT > 140) { barT = now; play('barra', 0.18); } if (h) { h.was = h.cur; h.wx = q; }
  roll(v.f === 'play' ? Math.hypot(v.b[2], v.b[3]) : 0, house()?.rules.ball); seen = e;
}
const pasa = (k) => view.m?.[0] === k || !!cfg.reto?.rules.fijo?.includes(k); // ¿está cayendo este marrón?
const house = () => cfg.bar ?? cfg.casa; // de qué bar son las reglas

/* ---------- Mandos: el mango mueve la barra, el botón chuta ---------- */
class Hand {
  constructor(team, rods, box) {
    this.team = team; this.rods = rods; this.box = box; this.cur = -1; this.x = {}; this.k = {}; this.p = 0.6; this.keys = new Set();
    this.o = 0; this.d = null; this.sw = 0; this.drag = null; this.load = null; this.aim = 0; this.moved = 0; this.kicks = 0; this.charged = 0;
    this.knob = box.querySelector('.mango'); this.track = box.querySelector('.guia'); this.btn = box.querySelector('.chuta'); this.last = null; this.ob = box.querySelector('.ord');
  }
  F() { return DIR[mode === 'duo' ? 0 : me]; } // desde qué lado se mira la mesa
  axis(dx, dy) { return (pasa('reves') ? 1 : -1) * this.F() * (table.portrait ? dx : dy); } // píxeles -> a lo ancho de la mesa
  push(d) { const r = this.cur; if (r < 0) return; const m = RODS[r].max; this.x[r] = clamp((this.x[r] ?? view.x[r]) + d, -m, m); this.moved += Math.abs(d); if (this.load && Math.abs(d) > 0.0005) this.drags = true; }
  // muñeco más cercano a la bola: [separación, cuánto le queda la bola por delante]
  near() { const r = this.cur, b = view.b; if (r < 0) return [9, 9]; let best = 9; for (const o of RODS[r].off) { const d = b[0] - o - (this.x[r] ?? view.x[r]); if (Math.abs(d) < Math.abs(best)) best = d; } return [best, (b[1] - RODS[r].z) * DIR[this.team]]; }
  press() { if (!this.load) this.load = { t: performance.now() }; this.aim = 0; this.drags = false; }
  special() { if ((view.h?.[this.seat] ?? 0) < 1) return; this.o++; this.load ??= { t: performance.now() - 700 }; this.release(); this.p = 1; } // prepara el tiro y chuta al momento
  release() {
    if (!this.load) return; const held = (performance.now() - this.load.t) / 1000; this.load = null;
    const [off, d] = this.near(); if (d > -0.045 && d < 0.1 && Math.abs(off) < 0.045) this.push(off); // con la bola al alcance, le da de lleno
    this.d = held < 0.18 && !this.aim ? null : this.aim; this.p = held < 0.18 ? 0.42 : Math.min(1, 0.5 + (held - 0.18) * 1.5); this.k[this.cur] = (this.k[this.cur] ?? 0) + 1; this.kicks++; if (held > 0.35) this.charged++;
    navigator.vibrate?.(12);
  }
  power() { return this.load ? clamp((performance.now() - this.load.t) / 510, 0, 1) : 0; }
  slot(dt) {
    let n = this.load && this.cur >= 0 && Math.abs(view.b[1] - RODS[this.cur].z) < 0.13 ? this.cur : pickRod(this.team, view.b[1], view.b[3], this.cur, this.rods);
    const now = performance.now(); if (n !== this.cur && this.cur >= 0 && now - this.sw < 250 && Math.abs(view.b[1] - RODS[n].z) > 0.09) n = this.cur; // sin cambios nerviosos de barra
    if (n !== this.cur) { this.cur = n; this.x = {}; this.sw = now; this.knob.classList.add('salta'); clearTimeout(this.st); this.st = setTimeout(() => this.knob.classList.remove('salta'), 150); }
    const K = this.keys; if (K.size) this.push(this.axis((K.has('ArrowRight') || K.has('d')) - (K.has('ArrowLeft') || K.has('a')), (K.has('ArrowDown') || K.has('s')) - (K.has('ArrowUp') || K.has('w'))) * dt * 0.75);
    this.x[n] ??= view.x[n]; let x = this.x[n]; const [off, d] = this.near(), b = view.b;
    if (this.load && d > -0.045 && d < 0.1 && Math.abs(off) < REACH.off) x += this.drags ? 0 : off;
    else if (d > -0.02 && d < 0.1 && Math.abs(off) < 0.026 && Math.hypot(b[2], b[3]) < 1.6) x += off * 0.6; // un poco de imán
    return slot(n, x, this.power() > 0.2 ? -1.15 : 0, this.k[n] ?? 0, this.p, this.o, this.load ? 1 : 0, this.d);
  }
  shot() { // flecha de tiro mientras se carga
    const [off, d] = this.near(); if (this.power() <= 0.12 || d < -0.045 || d > 0.1 || Math.abs(off) > 0.045 || view.f !== 'play') return null;
    return { x: Math.tan(this.aim * AIM), z: DIR[this.team], p: this.power() };
  }
  get seat() { return this.team === me && mode !== 'duo' ? seat : this.team * 2 + 1; }
  paint() {
    const s = this.seat, full = (view.h?.[s] ?? 0) >= 1 && view.f === 'play', od = TIROS[quien(chars[s]).ord]; if (this.ob.hidden === full) { this.ob.hidden = !full; this.ob.style.setProperty('--c', od.color); this.ob.querySelector('span').textContent = od.name; if (full) { play('moneda', 0.35, 1.3); if (store.get('tutor3', '') !== '1' && mode === 'local') { store.set('tutor3', '1'); toast(`¡Tiro especial listo! Toca «${od.name}». ${od.say}`, 6500); } } }
    if (this.cur < 0) return; const x = (this.x[this.cur] ?? view.x[this.cur]) / RODS[this.cur].max, flip = this.box.classList.contains('giro') ? -1 : 1, p = -this.F() * x * flip, key = p.toFixed(3) + this.power().toFixed(2) + table.portrait;
    if (key === this.last) return; this.last = key; const r = table.portrait ? this.track.clientWidth - this.knob.offsetWidth : this.track.clientHeight - this.knob.offsetHeight;
    this.knob.style.transform = table.portrait ? `translateX(${(p * r) / 2}px)` : `translateY(${(p * r) / 2}px)`; this.btn.style.setProperty('--p', this.power()); this.btn.classList.toggle('dale', this.power() > 0);
  }
}
const live = (h) => h && mode !== 'menu';
for (const box of document.querySelectorAll('.mando')) {
  const h = () => hands.find((q) => q?.box === box), track = box.querySelector('.guia'), btn = box.querySelector('.chuta'); let id = null, px = 0, py = 0, bid = null, bx = 0, by = 0;
  track.addEventListener('pointerdown', (e) => { e.preventDefault(); unlock(); id = e.pointerId; px = e.clientX; py = e.clientY; try { track.setPointerCapture(id); } catch {} });
  track.addEventListener('pointermove', (e) => { const q = h(); if (e.pointerId !== id || !live(q) || q.cur < 0) return; const r = table.portrait ? track.clientWidth - q.knob.offsetWidth : track.clientHeight - q.knob.offsetHeight; q.push((q.axis(e.clientX - px, e.clientY - py) * 2 * RODS[q.cur].max * 1.15) / Math.max(60, r)); px = e.clientX; py = e.clientY; });
  btn.addEventListener('pointerdown', (e) => { e.preventDefault(); unlock(); bid = e.pointerId; bx = e.clientX; by = e.clientY; try { btn.setPointerCapture(bid); } catch {} if (live(h())) h().press(); });
  box.querySelector('.ord').addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); const q = h(); if (live(q)) { q.special(); navigator.vibrate?.(30); } });
  btn.addEventListener('pointermove', (e) => { const q = h(); if (e.pointerId !== bid || !q?.load) return; const d = q.axis(e.clientX - bx, e.clientY - by); q.aim = Math.abs(d) < 10 ? 0 : clamp((d - Math.sign(d) * 10) / 55, -1, 1); });
  for (const t of ['pointerup', 'pointercancel']) { track.addEventListener(t, (e) => { if (e.pointerId === id) id = null; }); btn.addEventListener(t, (e) => { if (e.pointerId === bid) { bid = null; h()?.release(); } }); }
}
// También se puede arrastrar sobre la mesa; con ratón, moverlo desliza y el botón chuta.
const cv = $('mesa'), owner = (e) => (mode === 'duo' ? hands[(table.portrait ? e.clientY < innerHeight / 2 : e.clientX > innerWidth / 2) ? 1 : 0] : hands[0]), fingers = new Map();
cv.addEventListener('pointerdown', (e) => { e.preventDefault(); unlock(); if (view.f === 'gol' && (mode === 'local' || mode === 'duo') && performance.now() - goalAt > 700) { game.t = Math.min(game.t, 0.05); skip = true; } const h = owner(e); if (!live(h)) return; if (e.pointerType === 'mouse') return h.press(); try { cv.setPointerCapture(e.pointerId); } catch {} fingers.set(e.pointerId, { h, x: e.clientX, y: e.clientY }); });
cv.addEventListener('pointermove', (e) => { if (e.pointerType === 'mouse') { const h = owner(e); if (live(h)) h.push(h.axis(e.movementX, e.movementY) * table.pxWorld * 1.1); return; } const q = fingers.get(e.pointerId); if (!q) return; q.h.push(q.h.axis(e.clientX - q.x, e.clientY - q.y) * table.pxWorld * 1.15); q.x = e.clientX; q.y = e.clientY; });
for (const t of ['pointerup', 'pointercancel']) cv.addEventListener(t, (e) => { if (e.pointerType === 'mouse') hands.forEach((h) => h?.release()); fingers.delete(e.pointerId); });
document.addEventListener('contextmenu', (e) => { if (e.target.tagName !== 'INPUT') e.preventDefault(); });
const keyOf = (e) => (e.key.length === 1 ? e.key.toLowerCase() : e.key);
addEventListener('keydown', (e) => { const h = hands[0], k = keyOf(e); if (!live(h) || document.body.dataset.panel || /INPUT|SELECT/.test(e.target.tagName)) return; if (k === 'e' || k === 'Enter') { if (!e.repeat) h.special(); } else if (k === ' ') { e.preventDefault(); if (!e.repeat) h.press(); } else if (k.startsWith('Arrow') || 'wasd'.includes(k)) { e.preventDefault(); h.keys.add(k); } });
addEventListener('keyup', (e) => { const h = hands[0]; if (!h) return; const k = keyOf(e); if (k === ' ') h.release(); h.keys.delete(k); });
addEventListener('blur', () => hands.forEach((h) => { if (h) { h.keys.clear(); h.load = null; } }));

/* ---------- Pantallas ---------- */
const show = (id) => { for (const s of document.querySelectorAll('.panel')) s.hidden = s.id !== id; document.body.dataset.panel = id || ''; };
function toast(t, ms = 4500) { const e = $('toast'); e.textContent = t; e.hidden = false; clearTimeout(toast.t); toast.t = setTimeout(() => (e.hidden = true), ms); }
function layout() {
  const p = innerHeight >= innerWidth, duo = mode === 'duo'; document.body.dataset.modo = mode; $('mando1').hidden = !duo; $('mando0').hidden = mode === 'menu'; hands.forEach((h) => { if (h) h.last = null; });
  table.view(me, mode === 'menu' ? 'menu' : duo, mode === 'menu' ? { top: p ? innerHeight * 0.13 : 6, bottom: p ? innerHeight * 0.5 : 6, side: p ? -innerWidth * 0.12 : 10 } : p ? (duo ? { top: 116, bottom: 116, side: 4 } : { top: 84, bottom: 166, side: 4 }) : { top: 42, bottom: 4, side: 128 });
}
let rsz = 0; addEventListener('resize', () => { clearTimeout(rsz); rsz = setTimeout(layout, 120); });
addEventListener('click', (e) => { if (mode !== 'menu') e.target.closest?.('button')?.blur(); });
const yo = () => $('nombre').value.trim().slice(0, 14) || 'Tú';
const alias = () => (yo() === 'Tú' ? 'Invitado' : yo()); // cómo te ven los demás
const names = (a, b) => { $('n0').textContent = a; $('n1').textContent = b; };
const place = (s) => (s & 1 ? 'ataque' : 'defensa');
let kits = [kitDe(PRIMERO), BARES[0].mesa.kit], mesaI = 0;
const laMesa = (i) => sitio(i, lobby?.mx ?? miMesa(), lobby ? lobby.mn : miEquipo());
function visten() { // tu camiseta en tu lado; enfrente, la de quien juegue o la de la casa
  const casa = laMesa(mesaI).mesa.kit, de = (a, b, d) => kitDe(lobby?.seats[a]?.k ?? lobby?.seats[b]?.k) ?? d; kits = separa(...(lobby ? [de(1, 0, kitDe('0.6.4.4')), de(3, 2, casa)] : [kitDe(miKit()), casa]));
  table.visten(...kits); kits.forEach((k, t) => { document.body.style.setProperty('--t' + t, k.shirt); document.body.style.setProperty('--x' + t, claro(k.shirt) ? '#101011' : '#fff'); });
}
const claro = (h) => { const [r, g, b] = [1, 3, 5].map((k) => parseInt(h.slice(k, k + 2), 16)); return r * 0.3 + g * 0.6 + b * 0.1 > 140; };
function dress(i) { mesaI = i; const b = laMesa(i); table.setTheme(b.mesa, b.name); visten(); }
const faceOf = (id, team) => table.face(quien(id).look, kits[team]), mia = (id) => table.face(quien(id).look, kitDe(miKit()));
function faces() { // caras en los muñecos y en el marcador
  const l = cfg.pairs ? [...chars] : [chars[1], chars[1], chars[3], chars[3]]; if (cfg.pairs && swaps & 1) { [l[0], l[1]] = [l[1], l[0]]; [l[2], l[3]] = [l[3], l[2]]; }
  table.people(l.map((id) => quien(id).look));
  for (const t of [0, 1]) $('c' + t).replaceChildren(...(cfg.pairs ? [1, 0] : [1]).map((a) => { const s = t * 2 + a, d = document.createElement('span'), i = new Image(); i.src = faceOf(chars[s], t); i.alt = ''; d.className = 'cara' + (s === seat && mode !== 'duo' ? ' soy' : ''); d.dataset.s = s; d.style.setProperty('--c', TIROS[quien(chars[s]).ord].color); d.append(i); return d; }));
}
function shout(v) { // alguien saca su tiro especial
  const all = [0, 1, 2, 3], t = all.find((k) => v.q?.[k] && String(v.q[k]) !== String(lastFx[k])) ?? all.find((k) => v.q?.[k]); if (t === undefined || !TIROS[v.q[t][0]]) return; const o = TIROS[v.q[t][0]], e = $('grito');
  e.style.setProperty('--c', o.color); $('gritoN').textContent = quien(chars[v.q[t][1]]).name; $('gritoO').textContent = o.name; e.hidden = true; void e.offsetWidth; e.hidden = false; clearTimeout(shout.t); shout.t = setTimeout(() => (e.hidden = true), 1300); play(v.q[t][0] === 'banda' ? 'banda2' : v.q[t][0], 0.95); navigator.vibrate?.([20, 30, 60]);
}
function tease(v) { // pique tras el gol
  const seats = cfg.pairs ? [0, 1, 2, 3] : [1, 3], pool = seats.filter((s) => s !== seat || mode === 'duo'), s = pool[(Math.random() * pool.length) | 0], c = quien(chars[s]), e = $('pique'); e.dataset.t = s >> 1; $('piqueN').textContent = c.name; const mine = s >> 1 === v.c, how = { own: mine ? '¡En propia! Muchas gracias.' : '¡Que esa es la nuestra!', gk: mine ? '¡De portero! A tu casa.' : 'De portero... Qué vergüenza.', def: mine ? '¡Desde atrás, sin pedir permiso!' : 'Desde su casa nos la han metido.' }[v.u]; $('piqueT').textContent = how && Math.random() < 0.7 ? how : mine ? c.good : c.bad; e.hidden = false; clearTimeout(tease.t); tease.t = setTimeout(() => (e.hidden = true), 2600);
}
function versus() {
  const card = (s) => { const c = quien(chars[s]), d = document.createElement('div'), i = new Image(), b = document.createElement('b'), o = document.createElement('small'); i.src = faceOf(chars[s], s >> 1); i.alt = ''; b.textContent = s === seat && mode !== 'duo' && yo() !== 'Tú' ? yo() : c.name; o.textContent = TIROS[c.ord].name; o.style.color = TIROS[c.ord].color; d.append(i, b, o); return d; }, on = cfg.pairs ? [1, 0] : [1];
  $('vs1').replaceChildren(...on.map((a) => card(2 + a))); $('vs0').replaceChildren(...on.map(card)); $('vsT').textContent = cfg.reto?.name ?? cfg.bar?.name ?? laMesa(cfg.mesa).name; $('vs').hidden = false; play('rasgueo', 0.8); introT = performance.now() + 2700; if (mode !== 'guest') game.t = 3.3;
}

// Reparto de barras: mi mano, y máquinas donde no haya nadie. `swaps` cambia los puestos (regla de La Peña).
function deal() {
  const f = (s) => (cfg.pairs && swaps & 1 ? s ^ 1 : s), box = $('mando0'), lvl = (s) => (cfg.lvl ? (s >> 1 ? cfg.lvl : 1) : cfg.bar ? (s >> 1 ? cfg.bar.lvl : 1 + GENTE.findIndex((g) => g.id === chars[s]) / 45) : s >> 1 === me || mode !== 'local' ? 1 : LVL[store.get('nivel', 'bar')] ?? 1);
  bots = [null, null, null, null];
  if (mode === 'menu') { for (const s of [0, 1, 2, 3]) bots[s] = new Bot(s >> 1, 1, seatRods(s, true)); hands = []; return; }
  if (mode === 'duo') { hands = [new Hand(0, MINE[0], box), new Hand(1, MINE[1], $('mando1'))]; return; }
  hands = [new Hand(me, seatRods(f(seat), cfg.pairs), box)];
  if (mode === 'guest') return;
  for (const s of cfg.pairs ? [0, 1, 2, 3] : [1, 3]) if (s !== seat) bots[s] = new Bot(s >> 1, lvl(s), seatRods(f(s), cfg.pairs));
}
const rulesOf = (c) => (c.reto ? c.reto.rules : c.bar ? c.bar.rules : c.casa ? { ...c.casa.rules, start: undefined } : c.marron ? { marron: 7 } : {}), ordsOf = (c) => (c.ley ? [] : chars.map((id) => quien(id).ord));
const extra = (r, mesa, g) => ({ casa: r === 1 ? laMesa(mesa) : null, ley: r === 2, marron: r === 3, goals: r === 1 ? laMesa(mesa).goals : g }); // reglas: 0 normales, 1 las de la sala, 2 sin tiros especiales, 3 marrones
function begin(m, c, s, who) {
  mode = m; cfg = c; chars = who; rec = []; goalAt = 0; lastF = ''; marN = 0; $('marron').hidden = true; $('pique').hidden = $('grito').hidden = true; seat = s; me = m === 'duo' ? 0 : s >> 1; swaps = 0; seen = null; snaps = []; offset = Infinity; paused = false; again = 0;
  game = new Game({ goals: c.goals, rules: rulesOf(c), pairs: c.pairs, ords: ordsOf(c), pause: 4.4 }); view = game.snapshot(); dress(c.mesa); faces(); deal(); show(''); $('fin').dataset.done = ''; layout(); play('moneda', 0.6);
  ctl = []; hostAway = false; coach = m !== 'duo' && store.get('tutor4', '') !== '1' ? 0 : 9; coachT = 0; $('puesto').textContent = c.pairs && m !== 'duo' ? 'Llevas la ' + (s & 1 ? 'delantera' : 'defensa') : '';
  if (coach > 2 || m !== 'local') versus();
}
function menu() {
  if (net && lobby && mode2 === 'host') { const n = net; n.send({ t: performance.now(), bye: 1 }); setTimeout(() => n.close(), 400); } else net?.close(); // avisa a los demás de que la mesa se cierra
  net = null; lobby = null; tor = null; copa?.leave(); guests.clear(); saved.clear(); mode = 'menu'; me = 0; seat = 1; swaps = 0; cfg = { pairs: true, bar: null }; chars = [mate1(), mine1(), 'jokannon', 'bauldozer']; game = new Game({ goals: 99 }); view = game.snapshot(); seen = null; coach = 9; deal();
  $('aviso').hidden = $('gol').hidden = $('ayuda').hidden = $('vs').hidden = $('pique').hidden = $('grito').hidden = $('marron').hidden = true; dress(mesaMia()); faces(); show('menu'); layout(); try { if (location.hash) history.replaceState(null, '', location.pathname + location.search); } catch {}
}

/* ---------- Ronda de bares ---------- */
let barI = 0;
const star = (n) => '★'.repeat(n) + '☆'.repeat(3 - n);
function round() {
  const w = won(); $('total').textContent = Object.values(w).reduce((a, c) => a + c, 0) + ' de ' + BARES.length * 3 + ' estrellas';
  $('bares').replaceChildren(...BARES.map((b, i) => {
    const q = document.createElement('button'), open = unlocked(i); q.className = 'bar'; q.disabled = !open; q.style.setProperty('--c', b.mesa.c); q.style.setProperty('--k', b.mesa.a);
    const t = document.createElement('strong'), r = document.createElement('small'), s = document.createElement('i'); t.textContent = b.name; r.textContent = open ? b.rule[0] : 'Gana en ' + BARES[i - 1].name + ' para entrar'; s.textContent = open ? star(w[b.id] || 0) : 'Cerrado'; q.append(t, s, r); q.onclick = () => barPanel(i); return q;
  }));
  show('ronda');
}
function barPanel(i) {
  barI = i; const b = BARES[i]; dress(i); $('barT').textContent = b.name; $('barS').textContent = b.say; 
  $('barW').replaceChildren(...b.who.map((id) => { const c = quien(id), d = document.createElement('div'), im = new Image(), t = document.createElement('span'), n = document.createElement('b'), o = document.createElement('small'); im.src = table.face(c.look, b.mesa.kit); im.alt = ''; n.textContent = c.name; o.textContent = TIROS[c.ord].name; o.style.color = TIROS[c.ord].color; t.append(n, o); d.append(im, t); return d; })); strips();
  $('barR').replaceChildren(...b.rule.map((t) => { const l = document.createElement('li'); l.textContent = t; return l; })); show('bar');
}
function playBar(i = barI) { const b = BARES[i]; barI = i; unlock(); const [s, l] = us(b.who); begin('local', { pairs: true, bar: b, mesa: i, goals: b.goals }, s, l); names(we(), [l[2], l[3]].map((id) => quien(id).name).join(' y ')); }
const we = () => `${yo() === 'Tú' ? quien(mine1()).name : yo()} y ${quien(mate1()).name}`;
function us(foes, sitioF) { const s = sitioF ?? (store.get('puesto', '1') === '0' ? 0 : 1), l = [null, null, ...foes]; l[s] = mine1(); l[1 - s] = mate1(); for (const k of [2, 3]) if (l.indexOf(l[k]) < k) l[k] = GENTE.find((g) => !l.includes(g.id)).id; return [s, l]; } // si has fichado a alguien de la casa, juega otro por él
// Tiras de caras para elegir quién eres y quién es tu pareja
function strips() {
  for (const el of document.querySelectorAll('.tira')) {
    const k = el.dataset.k, now = k === 'yo' ? mine1() : mate1();
    el.replaceChildren(...crew().map((id) => { const b = document.createElement('button'), i = new Image(); b.type = 'button'; i.src = mia(id); i.alt = quien(id).name; b.append(i); b.setAttribute('aria-pressed', id === now); b.onclick = () => { if (k === 'yo' && id === mate1()) store.set('pareja', mine1()); if (k === 'pareja' && id === mine1()) store.set('yo', mate1()); store.set(k, id); strips(); if (lobby && mode2 === 'host') { const p = lobby.seats.find((q) => q?.i === 'host'); if (p) p.c = mine1(); } }; return b; }));
    const c = quien(now), o = TIROS[c.ord], d = el.nextElementSibling; d.replaceChildren(); const b = document.createElement('b'); b.textContent = `${c.name}: ${o.name}. `; b.style.color = o.color; d.append(b, o.say);
  }
}

let marN = 0, bum = 0;
function marrones() { // aviso grande cuando cae y cuenta atrás mientras dura
  const m = view.m, M = m && MARRONES[m[0]]; if (M && m[4] && m[4] !== marN) { marN = m[4]; $('marronN').textContent = M.name; $('marronT').textContent = M.say; const e = $('cae'); $('caeN').textContent = M.name; $('caeT').textContent = M.say; e.hidden = true; void e.offsetWidth; e.hidden = false; clearTimeout(marrones.t); marrones.t = setTimeout(() => (e.hidden = true), 1900); play('marron', 0.9); navigator.vibrate?.([30, 40, 30, 40, 80]); table.jolt(); }
  if (pasa('bombo') && view.f === 'play' && performance.now() - bum > 940) { bum = performance.now(); play('bombo', 0.8); }
  const on = !!(M && m[1] > 0 && view.f !== 'fin'); if ($('marron').hidden === on) $('marron').hidden = !on; if (on) { $('marronS').textContent = m[1]; $('marron').style.setProperty('--k', m[1] / M.t); } else if (!m) marN = 0;
}
/* ---------- Desafíos ---------- */
let retoI = 0; const hechos = () => { let w = {}; try { w = JSON.parse(store.get('retos', '{}')) || {}; } catch {} return Object.fromEntries(RETOS.filter((r) => w[r.id] > 0).map((r) => [r.id, clamp(w[r.id] | 0, 1, 3)])); };
function retos() {
  const w = hechos(); $('totalR').textContent = `${Object.values(w).reduce((a, c) => a + c, 0)} de ${RETOS.length * 3} estrellas`;
  $('retosL').replaceChildren(...RETOS.map((r, i) => { const q = document.createElement('button'), t = document.createElement('strong'), s = document.createElement('i'), d = document.createElement('small'), b = BARES[r.mesa]; q.className = 'bar'; q.style.setProperty('--c', b.mesa.c); q.style.setProperty('--k', b.mesa.a); t.textContent = r.name; s.textContent = star(w[r.id] || 0); d.textContent = r.say; q.append(t, s, d); q.onclick = () => retoPanel(i); return q; })); show('retos');
}
function retoPanel(i) { retoI = i; const r = RETOS[i], k = hechos()[r.id] || 0; dress(r.mesa); $('retoT').textContent = r.name; $('retoS').textContent = r.say; $('retoM').replaceChildren(...metas(r).map((t, j) => { const l = document.createElement('li'), s = document.createElement('i'); s.textContent = j < k ? '★' : '☆'; l.append(s, ' ' + t); return l; })); show('reto'); }
function playReto(i = retoI) { const r = RETOS[(retoI = i)]; unlock(); const [s, l] = r.solo1 ? [1, [mine1(), mine1(), r.who[0], r.who[1]]] : us(r.who, r.seat); begin('local', { pairs: !r.solo1, bar: null, reto: r, lvl: r.lvl, mesa: r.mesa, goals: r.goals }, s, l); names(r.solo1 ? (yo() === 'Tú' ? quien(mine1()).name : yo()) : we(), r.rules.nadie ? 'Nadie' : r.solo1 ? quien(l[3]).name : [l[2], l[3]].map((id) => quien(id).name).join(' y ')); }
/* ---------- Tu equipo ---------- */
function taller() {
  const k = miKit().split('.').map(Number), m = miMesa().split('.').map(Number), save = () => { store.set('kit', k.join('.')); store.set('mimesa', m.join('.')); mesas(); taller(); };
  const de = (i, v) => { const q = [...k]; q[i] = v; return kitDe(q.join('.')); }, boton = (on, f, name) => { const b = document.createElement('button'); b.type = 'button'; b.setAttribute('aria-pressed', on); b.setAttribute('aria-label', name); b.title = name; b.onclick = f; return b; };
  $('eqDib').replaceChildren(...DIBUJOS.map(([, n], i) => { const b = boton(k[0] === i, () => { k[0] = i; save(); }, n), im = new Image(); im.src = table.face(quien('segurata').look, de(0, i), 'pecho'); im.alt = ''; b.append(im); return b; }));
  for (const [id, i] of [['eqA', 1], ['eqB', 2], ['eqC', 3]]) $(id).replaceChildren(...COLORES.map(([c, n], j) => { const b = boton(k[i] === j, () => { k[i] = j; save(); }, n); b.style.setProperty('--c', c); return b; }));
  $('eqTinte').replaceChildren(...[['', 'Sin tinte'], ...COLORES].map(([c, n], j) => { const b = boton(m[2] === j, () => { m[2] = j; save(); }, n); b.style.setProperty('--c', c || 'transparent'); if (!j) b.textContent = 'No'; return b; }));
  $('eqCuerpo').replaceChildren(...TIPOS.map((t, i) => new Option(BARES.find((b) => b.mesa.tipo === t).name, i, false, m[0] === i))); $('eqSuelo').replaceChildren(...TIPOS.map((t, i) => new Option(NOMBRES[t], i, false, m[1] === i))); $('eqCuerpo').onchange = (e) => { m[0] = +e.target.value; save(); }; $('eqSuelo').onchange = (e) => { m[1] = +e.target.value; save(); };
  const kit = kitDe(k.join('.')); $('eqYo').src = table.face(quien(mine1()).look, kit, 'cuerpo'); $('eqEsp').src = table.face(quien(mine1()).look, kit, 'espalda'); if ($('equipo').hidden) { $('eqN').value = miEquipo(); show('equipo'); pesta('ropa'); } dress(MIA);
}
function pesta(t) { $('equipo').dataset.t = t; for (const b of $('eqTab').children) b.setAttribute('aria-pressed', b.value === t); const p = innerHeight >= innerWidth; if (t === 'mesa') table.view(0, false, p ? { top: 14, bottom: innerHeight - $('eqTab').getBoundingClientRect().top + 8, side: 30 } : { top: 14, bottom: 14, side: innerWidth * 0.24 }); else layout(); } // en la pestaña de la mesa se ve desde arriba
$('eqTab').onclick = (e) => { const b = e.target.closest('button'); if (b) pesta(b.value); };
function hud() {
  marrones();
  $('s0').textContent = view.s[0]; $('s1').textContent = view.s[1]; $('d0').textContent = view.s[0]; $('d1').textContent = view.s[1];
  $('reloj').textContent = view.o ? 'Gol de oro' : house()?.rules.clock ? `${Math.floor(view.k / 60)}:${String(view.k % 60).padStart(2, '0')}` : '';
  for (const e of document.querySelectorAll('.cara')) { const h = view.h?.[e.dataset.s] ?? 0; e.style.setProperty('--h', h); e.classList.toggle('lleno', h >= 1); }
  if (view.f !== lastF) { if (lastF === 'gol' && view.f === 'saque') tease(view); lastF = view.f; } if (!$('vs').hidden && performance.now() > introT) $('vs').hidden = true;
  const goal = view.f === 'gol' && performance.now() - goalAt < 900; if ($('gol').hidden === goal) { $('gol').hidden = !goal; $('gol').dataset.t = view.c; $('golx').textContent = [{ own: 'En propia', gk: 'De portero', def: 'De defensa', mid: 'De media', fwd: view.y >= 0 ? 'De ' + quien(chars[view.y]).name : '' }[view.u], view.v > 1 ? `Vale ${view.v}` : view.v === 0 ? 'Ese no cuenta' : ''].filter(Boolean).join('. '); }
  if (mode !== 'guest' && view.z !== swaps && view.f === 'saque') { swaps = view.z; faces(); deal(); layout(); const s = seat ^ (swaps & 1); toast('¡Cambio de puesto! Ahora juegas en ' + place(s), 2600); $('puesto').textContent = 'Llevas la ' + (s & 1 ? 'delantera' : 'defensa'); }
  if (view.f === 'fin') { if ($('fin').hidden && !$('fin').dataset.done) finish(); } else if (!$('fin').hidden) { show(''); $('fin').dataset.done = ''; }
}
const rivals = () => (mode === 'host' || mode === 'guest') && !!lobby && [0, 1, 2, 3].some((s) => s >> 1 !== me && lobby.seats[s]); // ¿hay alguna persona enfrente?
function finish() {
  $('fin').dataset.done = '1'; const n = [$('n0').textContent, $('n1').textContent], mine = view.w === me, [a, c] = me ? [view.s[1], view.s[0]] : view.s; let sub = `${view.s[0]} a ${view.s[1]}`;
  play(mine || mode === 'duo' ? 'gana' : 'pierde', 0.9); $('finT').textContent = mode === 'duo' ? `Gana ${n[view.w]}` : mine ? (cfg.pairs ? '¡Habéis ganado!' : '¡Has ganado!') : 'PARTY OVER'; if (!mine && mode !== 'duo') sub += `. Gana${/ y |^Los |s$/.test(n[view.w]) ? 'n' : ''} ${n[view.w]}`;
  $('finE').textContent = ''; $('sigue').hidden = true; $('otra').textContent = 'Revancha';
  $('otra').hidden = !!tor; $('finP').hidden = true;
  if (tor) { const t = tor; $('finE').textContent = mine && t.last ? '🏆' : ''; if (mine && t.last) $('finT').textContent = '¡La copa es vuestra!'; sub += mine ? (t.last ? `. Os lleváis «${t.title.split(': ').slice(1).join(': ')}».` : '. Pasáis de ronda.') : '. Fuera del torneo.'; if (mode !== 'guest') copa.result(t, view.s); }
  if (rivals()) copa.score(mine, mine && !!tor?.last);
  if (cfg.reto) {
    const r = cfg.reto, k = nota(r, a, c, mine), w = hechos(); if (k > (w[r.id] || 0)) { w[r.id] = k; store.set('retos', JSON.stringify(w)); } $('finT').textContent = k ? ['', 'Superado', '¡Muy bien!', '¡Perfecto!'][k] : 'PARTY OVER'; $('finE').textContent = star(k); $('otra').textContent = 'Repetir'; $('sigue').hidden = !k || retoI >= RETOS.length - 1;
    sub = { goles: `${a} ${a === 1 ? 'gol' : 'goles'}.`, aguanta: c ? `Han entrado ${c}.` : 'No ha entrado nadie.', dif: `${view.s[0]} a ${view.s[1]}.`, gana: `${view.s[0]} a ${view.s[1]}.` }[r.mide]; if (k < 3) sub += ` Para ${k ? 'la siguiente' : 'la primera'} estrella: ${metas(r)[k].toLowerCase()}.`;
  }
  if (cfg.bar) {
    if (mine) { const k = stars(a, c, cfg.bar), w = won(); w[cfg.bar.id] = Math.max(k, w[cfg.bar.id] || 0); store.set('ronda', JSON.stringify(w)); $('finE').textContent = star(k); $('sigue').hidden = barI >= BARES.length - 1; $('otra').textContent = 'Repetir'; if (k === 3) sub += `. ${cfg.bar.who.map((id) => quien(id).name).join(' y ')} se quedan a recoger cables.`; if (barI === BARES.length - 1) sub += ' Gira completa: el escenario es vuestro.'; }
    else sub += '. Os toca cargar la furgoneta.';
  }
  const free = cfg.bar && mine ? cfg.bar.who.filter((id) => !crew().includes(id)) : []; $('ficha').hidden = !free.length; $('sigue').disabled = !!free.length;
  $('fichaL').replaceChildren(...free.map((id) => { const c = quien(id), o = TIROS[c.ord], q = document.createElement('button'), i = new Image(), n = document.createElement('b'), t = document.createElement('small'); i.src = mia(id); i.alt = ''; n.textContent = c.name; t.textContent = o.name; t.style.color = o.color; q.append(i, n, t); q.onclick = () => { store.set('gente', JSON.stringify([...crew(), id])); store.set('pareja', id); $('ficha').hidden = true; $('sigue').disabled = false; toast(`${c.name} se viene contigo. ${o.name}: ${o.say}`, 5000); play('aplauso', 0.5); }; return q; }));
  $('finS').textContent = sub; $('finB').hidden = !cfg.bar && !tor && !cfg.reto; $('finB').textContent = tor ? 'Volver al torneo' : cfg.reto ? 'Desafíos' : 'La gira'; $('finB').className = tor ? 'main' : ''; show('fin');
}

/* ---------- Aprender jugando ---------- */
function teach(dt) {
  const h = hands[0], e = $('ayuda'); if (coach > 2 || !h) { e.hidden = true; return; } coachT += dt;
  const stop = () => { if (mode === 'local' && game.phase === 'saque') game.t = 1.3; }; // en local la bola espera a que aprendas
  if (coach === 0) { stop(); if (h.moved > 0.03) { coach = 1; h.kicks = 0; } }
  else if (coach === 1) { stop(); if (h.kicks) { coach = 2; coachT = 0; h.charged = 0; } }
  else if (h.charged || coachT > 45) { coach = 9; store.set('tutor4', '1'); toast('La barra cambia sola con la bola: lleva siempre la que brilla.', 6000); }
  e.textContent = [table.portrait ? 'Arrastra el mango a los lados (o la propia mesa): mueve tu barra iluminada.' : 'Arrastra el mango arriba y abajo: mueve tu barra iluminada.', 'Muy bien. Ahora toca CHUTA.', 'Con la bola cerca, mantén CHUTA para pisarla. Arrastra a un lado para apuntar y suelta.'][coach] ?? ''; e.hidden = coach > 2; $('mando0').dataset.paso = coach;
}

/* ---------- Online ---------- */
const LINK = document.querySelector('meta[name=enlace]')?.content, enlace = (h) => app?.enlace ? app.enlace(h) : (IN_CLAUDE ? LINK || '' : location.origin + location.pathname) + '#' + h, url = () => enlace(code);
const WHY = { full: 'Esa mesa ya está completa.', none: 'No encuentro esa mesa. Comprueba el código y que esté abierta.', net: 'No hay conexión con el servidor de partidas. Prueba otra vez.', off: IN_CLAUDE ? 'Aquí no se puede jugar online. Abre la página con tu cuenta de Claude.' : 'Este navegador no permite la conexión directa.' };
const num = (v, d = 0) => (Number.isFinite(v) ? v : d), str = (v) => String(v ?? '').slice(0, 14) || 'Invitado';
const open4 = () => (lobby.pairs ? [1, 0, 3, 2] : [1, 3]);
function paintLobby() {
  const host = mode2 === 'host'; $('codigo').textContent = code; $('enlace').value = url(); $('compartir').hidden = !!tor; $('esperaT').textContent = tor ? tor.title : 'Mesa online'; $('esperaY').hidden = $('esperaN').hidden = !!tor; $('anfitrion').hidden = !host || !!tor; $('empezar').hidden = !host; $('esperaS').textContent = !lobby ? 'Entrando en la mesa…' : host ? 'Pasa el enlace o el código. Los huecos vacíos los juega la máquina.' : 'Elige sitio. Empieza quien ha abierto la mesa.';
  if (tor && lobby) { const f = tor.u.filter((u, s) => u && !lobby.seats[s]).length; $('esperaS').textContent = !host ? 'Ya estás en la mesa. Empieza quien la ha abierto.' : f ? `Falta${f > 1 ? 'n' : ''} ${f} por llegar. Si empiezas ya, la máquina juega por quien falte hasta que entre.` : 'Está todo el mundo. ¡A jugar!'; }
  $('sitios').hidden = !lobby; if (!lobby) return; $('sitios').dataset.pares = lobby.pairs; const mineId = host ? 'host' : net?.me?.();
  for (const b of $('sitios').querySelectorAll('button')) { const s = +b.value, p = lobby.seats[s]; b.hidden = !lobby.pairs && !(s & 1); b.querySelector('small').textContent = lobby.pairs ? (s & 1 ? 'Ataque' : 'Defensa') : s >> 1 ? 'Visitante' : 'Local'; b.querySelector('span').textContent = p ? p.n : tor ? tor.n[s] : 'Libre'; b.classList.toggle('falta', !!tor && !p); const im = b.querySelector('img'), who = p?.c ?? tor?.c[s]; im.hidden = !who; if (who) im.src = table.face(quien(who).look, kitDe(p?.k) ?? kits[s >> 1]); b.setAttribute('aria-pressed', !!p && p.i === mineId); b.disabled = !!tor || (!!p && p.i !== mineId); }
  if (host) $('empezar').disabled = !lobby.pairs && !lobby.seats[3];
}
let mode2 = '', lobbyKey = '';
function sit(id, name, s) { // mueve a alguien a un sitio libre
  const from = lobby.seats.findIndex((p) => p && p.i === id), to = s ?? open4().find((q) => !lobby.seats[q]); if (to === undefined || (lobby.seats[to] && to !== from)) return; if (from >= 0) lobby.seats[from] = null; lobby.seats[to] = { i: id, n: name, c: id === 'host' ? mine1() : guests.get(id)?.c ?? 'juanfranela', k: id === 'host' ? miKit() : guests.get(id)?.kit };
}
async function online(host, c, T = null) {
  tor = T; net?.close(); net = null; guests.clear(); code = c; mode2 = host ? 'host' : 'guest'; want = null; ping = 0; mode = 'menu'; lobbyKey = '';
  saved.clear(); hostAway = false; lobby = host ? { r: 0, pairs: true, goals: 7, mesa: mesaMia(), mx: miMesa(), mn: miEquipo(), seats: [null, { i: 'host', n: alias(), c: mine1(), k: miKit() }, null, null], on: false } : null; if (host && T) { lobby.r = T.r; lobby.goals = T.goals; lobby.mesa = T.mesa; lobby.seats = [null, null, null, null]; lobby.seats[T.seat] = { i: 'host', n: T.n[T.seat], c: T.c[T.seat], k: miKit() }; } if (host) dress(lobby.mesa); heardHost = performance.now(); paintLobby(); strips(); show('espera');
  const mine = { close() {} }; net = mine; const ok = () => net === mine || (n && net === n); let n = null;
  n = await openTable(code, host, {
    join(id) { if (!ok()) return; if (host) guests.set(id, { heard: performance.now(), slot: null, seen: null }); },
    leave(id) { if (ok() && host) gone(id); },
    data(id, d) { if (!ok() || !d || typeof d !== 'object') return; (host ? fromGuest : fromHost)(id, d); },
    fail(w) { if (!ok()) return; menu(); toast(WHY[w] || WHY.net); },
  });
  if (net === mine) { net = n; if (n) paintLobby(); } else n?.close();
}
function gone(id) { const g = guests.get(id); guests.delete(id); const s = lobby.seats.findIndex((p) => p?.i === id); if (s >= 0 && g?.u && lobby.on) saved.set(g.u, s); if (s >= 0) { lobby.seats[s] = null; if (mode === 'host') teamNames(); } if (mode === 'menu') paintLobby(); }
function fromGuest(id, d) {
  let g = guests.get(id); if (!g) guests.set(id, (g = { slot: null })); g.heard = performance.now(); if (!g.u && d.u) { g.u = String(d.u).slice(0, 20); for (const [k, o] of guests) if (k !== id && o.u === g.u) gone(k); } g.name = str(d.n); g.c = quien(d.c).id; g.kit = limpia(d.e) ?? undefined; if (d.t) g.echo = [num(d.t), g.heard];
  if (tor) { const at = tor.u.indexOf(String(d.k ?? '')); if (d.k && at >= 0 && !lobby.seats[at]) { lobby.seats[at] = { i: id, n: tor.n[at], c: tor.c[at], k: g.kit }; if (mode === 'host') teamNames(); } g.name = lobby.seats.find((p) => p?.i === id)?.n ?? g.name; }
  let s = lobby.seats.findIndex((p) => p?.i === id); if (tor && s < 0) return; if (s < 0) { const mineS = saved.get(g.u), free = open4().filter((q) => !lobby.seats[q]); sit(id, g.name, mineS !== undefined && free.includes(mineS) ? mineS : free.find((q) => ![...saved.values()].includes(q)) ?? free[0]); saved.delete(g.u); s = lobby.seats.findIndex((p) => p?.i === id); if (mode === 'host') teamNames(); } else if (lobby.seats[s].n !== g.name) { lobby.seats[s].n = g.name; if (mode === 'host') teamNames(); }
  if (s >= 0 && !lobby.on && !tor) { lobby.seats[s].c = g.c; lobby.seats[s].k = g.kit; }
  if (!tor && !lobby.on && Array.isArray(d.w) && d.w[1] !== g.w) { g.w = d.w[1]; if (open4().includes(d.w[0])) sit(id, g.name, d.w[0]); }
  g.slot = d.i && s >= 0 && seatRods(s, lobby.pairs).includes(d.i.r) ? slot(d.i.r, num(d.i.x), num(d.i.a), num(d.i.k), num(d.i.p, 0.6), num(d.i.o), d.i.h ? 1 : 0, Number.isFinite(d.i.d) ? d.i.d : null) : null;
  if (g.q === undefined) g.q = num(d.q); else if (num(d.q) !== g.q) { g.q = num(d.q); if (game.phase === 'fin' && !tor) game.reset(); }
  if (document.hidden) talk(g.heard, true); // con la página tapada no hay fotogramas: contesta al momento
}
function readLobby(l) {
  if (!l || !Array.isArray(l.s)) return null;
  return { r: clamp(num(l.r) | 0, 0, 3), away: !!l.a, pairs: !!l.p, goals: clamp(num(l.g, 7) | 0, 1, 20), mesa: clamp(num(l.m) | 0, 0, MIA), mx: limpiaMesa(l.x), mn: String(l.e ?? '').slice(0, 14), on: !!l.o, seats: [0, 1, 2, 3].map((k) => (l.s[k] ? { i: String(l.s[k].i), n: str(l.s[k].n), c: quien(l.s[k].c).id, k: limpia(l.s[k].k) ?? undefined } : null)) };
}
function fromHost(_, d) { if (d?.bye) { menu(); toast('Quien abrió la mesa la ha cerrado.'); return; }
  const l = readLobby(d.l); if (!l) return; const now = performance.now(); heardHost = now; hostAway = l.away; l.away = false; const mineAt = l.seats.findIndex((p) => p?.i === net?.me?.()), key = JSON.stringify(l) + mineAt; lobby = l;
  if (key !== lobbyKey) { lobbyKey = key; if (mode === 'menu') dress(l.mesa); if (!l.on && mode === 'guest') { mode = 'menu'; me = 0; cfg = { pairs: true }; game = new Game({ goals: 99 }); deal(); layout(); show('espera'); } if (mode === 'guest') teamNames(); else paintLobby(); }
  if (mineAt < 0) { if (d.full?.includes?.(net?.me?.())) { menu(); toast(WHY.full); } return; }
  if (l.on && (mode !== 'guest' || seat !== mineAt)) { begin('guest', { pairs: l.pairs, bar: null, mesa: l.mesa, ...extra(l.r, l.mesa, l.goals) }, mineAt, cast()); teamNames(); }
  const s = d.s; if (mode !== 'guest' || !s || ![s.b, s.x, s.a, s.s, s.e].every(Array.isArray) || s.x.length !== 8 || s.a.length !== 8 || s.b.length !== 4 || !Number.isFinite(d.t)) return;
  if (snaps.length && d.t <= snaps.at(-1).t) return; if (![...s.b, ...s.x, ...s.a, ...s.s, ...s.e].every(Number.isFinite) || s.e.length !== 7 || !['saque', 'play', 'gol', 'fin'].includes(s.f)) return;
  s.h = [0, 1, 2, 3].map((k) => clamp(num(s.h?.[k]), 0, 1)); s.q = [0, 1, 2, 3].map((k) => (Array.isArray(s.q?.[k]) && TIROS[s.q[k][0]] ? [s.q[k][0], k] : 0)); s.m = Array.isArray(s.m) && Object.hasOwn(MARRONES, s.m[0]) ? [s.m[0], clamp(num(s.m[1]), 0, 60), clamp(num(s.m[2]), -0.3, 0.3), clamp(num(s.m[3]), -0.5, 0.5), num(s.m[4])] : 0; s.c = s.c === 1 ? 1 : 0; s.w = s.w === 1 ? 1 : s.w === 0 ? 0 : -1; s.g = clamp(num(s.g, 7) | 0, 1, 20); s.y = clamp(num(s.y, -1) | 0, -1, 3); s.v = num(s.v, 1); s.k = num(s.k); s.z = num(s.z); s.l = clamp(num(s.l), 0, 1);
  { const o = now - d.t; offset = o < offset ? o : offset + Math.min(2, (o - offset) * 0.02); } snaps.push({ t: d.t, s }); if (snaps.length > 20) snaps.shift();
  const p = d.p?.[net?.me?.()]; if (p) ping = ping * 0.8 + Math.max(0, now - num(p[0]) - num(p[1])) * 0.2;
}
const cast = () => { const l = (tor?.c ?? ['chicha', 'juanfranela', 'jokannon', 'bauldozer']).map((d, s) => lobby.seats[s]?.c ?? d); return l; };
let vestidos = '';
function teamNames() { const l = cast(), ks = l.join() + lobby.seats.map((p) => p?.k).join(); if (ks !== vestidos || l.join() !== chars.join()) { vestidos = ks; chars = l; game.ords = ordsOf(cfg); visten(); faces(); } const n = (s) => lobby.seats[s]?.n ?? (tor ? tor.n[s] : 'Máquina'), t = (k) => (lobby.pairs ? junto([n(k * 2 + 1), n(k * 2)]) : n(k * 2 + 1)); names(t(0), t(1)); }
const pack = () => ({ r: lobby.r, a: document.hidden ? 1 : 0, p: lobby.pairs ? 1 : 0, g: lobby.goals, m: lobby.mesa, x: lobby.mx, e: lobby.mn, o: lobby.on ? 1 : 0, s: lobby.seats });
const TOKEN = (() => { try { let t = sessionStorage.getItem('futbolin.u'); if (!t) sessionStorage.setItem('futbolin.u', (t = newCode() + newCode())); return t; } catch { return newCode() + newCode(); } })(); // para recuperar tu sitio si recargas
function talk(now, force) { // unas 30 veces por segundo en juego, 6 en la sala
  if (!net?.send || (force ? now - lastSent < 100 : now - lastSent < (mode === 'menu' ? 160 : 30))) return; lastSent = now; const t = Math.round(now * 10) / 10;
  if (mode2 === 'guest') return net.send({ t, u: TOKEN, k: tor ? tor.u[tor.seat] : undefined, n: alias(), c: mine1(), e: miKit(), w: want, i: mode === 'guest' ? hands[0].out : null, q: again });
  if (!lobby) return; const p = {}, seated = lobby.seats.map((q) => q?.i); for (const [id, g] of guests) if (g.echo) p[id] = [g.echo[0], Math.round((now - g.echo[1]) * 10) / 10];
  net.send({ t, l: pack(), s: mode === 'host' ? view : undefined, p, full: open4().every((q) => lobby.seats[q]) ? [...guests.keys()].filter((id) => !seated.includes(id)) : [] });
}
function interpolate(now) {
  if (!snaps.length) return view; const t = now - offset - 60; let i = snaps.length - 1; while (i > 0 && snaps[i].t > t) i--;
  const A = snaps[i], B = snaps[i + 1], v = { ...A.s, x: [...A.s.x], a: [...A.s.a], b: [...A.s.b] };
  if (B && B.s.f === A.s.f) { const k = clamp((t - A.t) / (B.t - A.t), 0, 1), mix = (p, q) => p.map((n, j) => n + (q[j] - n) * k); v.x = mix(A.s.x, B.s.x); v.a = mix(A.s.a, B.s.a); v.b = mix(A.s.b, B.s.b); }
  else if (!B && A.s.f === 'play') { const k = clamp((t - A.t) / 1000, 0, 0.08) * RITMO; v.b[0] = clamp(v.b[0] + v.b[2] * k, -T.W + T.R, T.W - T.R); v.b[1] += v.b[3] * k; }
  return v;
}
// Quien se une ve moverse su barra al instante, sin esperar a la red.
const local = { r: -1, x: 0, a: 0, k: 0, kt: 0 };
function predict(s, dt) {
  if (local.r !== s.r) Object.assign(local, { r: s.r, x: view.x[s.r], a: view.a[s.r], k: s.k, kt: 0 });
  if (s.k !== local.k) { local.k = s.k; local.kt = local.a < -0.8 ? 0.15 : 0.21; }
  local.x += clamp(s.x - local.x, -T.SLIDE * dt, T.SLIDE * dt); local.kt = Math.max(0, local.kt - dt);
  const ta = local.kt > 0.15 ? -1.15 : local.kt > 0.04 ? 1.15 : local.kt > 0 ? 0 : s.a, w = local.kt > 0.15 ? 40 : 26; local.a += clamp(ta - local.a, -w * dt, w * dt); view.x[s.r] = local.x; view.a[s.r] = local.a;
}

/* ---------- Bucle ---------- */
let last = performance.now(), night = 0;
const stopped = () => (mode === 'local' && document.body.dataset.panel === 'pausa') || (mode === 'duo' && (document.body.dataset.panel === 'pausa' || !table.portrait));
let bad = 0;
function frame(now) {
  requestAnimationFrame(frame); if (now - last < (mode === 'menu' ? 30 : 9.5)) return; // 30 por segundo en el menú; en pantallas de 120 Hz, 60
  try { turn(now); bad = 0; } catch (e) { console.error(e); if (++bad > 60) { bad = 0; menu(); toast('Algo ha fallado y hemos vuelto al menú.'); } }
}
// Al salir de la página (por ejemplo, a mandar el enlace) la mesa sigue abierta
document.addEventListener('visibilitychange', () => {
  hands.forEach((h) => { if (h) h.load = null; }); if (net) talk(performance.now(), true);
  if (document.hidden) { roll(0); if ((mode === 'local' || mode === 'duo') && view.f !== 'fin' && !document.body.dataset.panel) show('pausa'); } else { heardHost = Math.max(heardHost, performance.now() - 5000); for (const g of guests.values()) g.heard = performance.now(); unlock(); }
});
setInterval(() => { if (document.hidden && net && mode2 === 'host') talk(performance.now(), true); }, 1000);
function turn(now) {
  const dt = Math.min(0.1, (now - last) / 1000); last = now; let active = [], aim = null;
  if (mode === 'guest') {
    paused = hostAway || now - heardHost > 2000; view = interpolate(now); const h = hands[0]; h.out = h.slot(dt); active = [h.cur]; aim = h.shot(); predict(h.out, dt);
  } else {
    hands.forEach((h, i) => { const s = mode === 'duo' ? i * 2 + 1 : seat; h.out = h.slot(dt); game.input[s] = [h.out]; active[i] = h.cur; aim ??= h.shot(); });
    paused = false;
    for (const s of [0, 1, 2, 3]) {
      const g = mode === 'host' && lobby.seats[s] && lobby.seats[s].i !== 'host' ? guests.get(lobby.seats[s].i) : null, there = !!g && now - g.heard < 2500; if (ctl[s] !== undefined && ctl[s] !== there) game.handover(s); ctl[s] = there;
      if (there) game.input[s] = g.slot ? [g.slot] : []; else if (mode === 'host' && !cfg.pairs && s === 3 && seat !== 3 || (mode === 'host' && !cfg.pairs && s === 1 && seat !== 1)) { paused = true; game.input[s] = []; }
      else if (bots[s]) game.input[s] = bots[s].update(game, Math.max(dt, 0.001)); else if (s !== seat && mode !== 'duo') game.input[s] = [];
    }
    for (const b of bots) if (b) b.dark = night > 0.5; if (!paused && !stopped()) game.step(dt * RITMO); view = game.snapshot();
  }
  if (coach < 3 && mode !== 'menu') teach(dt);
  $('aviso').hidden = !paused || mode === 'menu'; $('aviso').textContent = hostAway ? 'Quien abrió la mesa ha salido un momento. La partida os espera.' : 'Esperando al otro jugador…'; $('ms').textContent = mode === 'guest' && ping ? Math.round(ping) + ' ms' : '';
  if (mode2 === 'guest' && net && !document.hidden && now - heardHost > (hostAway ? 180000 : mode === 'guest' || lobby ? 45000 : 40000)) { const w = mode === 'guest' ? 'Se ha perdido la conexión con la mesa.' : lobby ? WHY.net : WHY.none; menu(); toast(w); }
  if (mode2 === 'host' && net && lobby) for (const [id, g] of guests) if (now - g.heard > 8000) gone(id); // se fue sin avisar
  if (net) talk(now); if (mode2 === 'host' && mode === 'menu' && lobby) { const k = JSON.stringify(lobby); if (k !== lobbyKey) { lobbyKey = k; paintLobby(); } }
  // La Pista: apagones de unos segundos
  const out = cfg.reto?.dark || pasa('apagon') || (house()?.dark && view.f === 'play' && (now / 1000) % 9 > 5.6); night += ((out ? 1 : 0) - night) * Math.min(1, dt * 14);
  if (mode !== 'menu') { sounds(view, now); hud(); hands.forEach((h) => h.paint()); }
  if (mode !== 'menu' && (view.f === 'play' || (view.f === 'gol' && now - goalAt < 350)) && !stopped()) { rec.push({ t: now, l: view.l, b: view.b, x: [...view.x], a: [...view.a] }); while (rec.length > 2 && now - rec[0].t > 2600) rec.shift(); }
  let shown = view, replay = null; const rt = goalAt + 900;
  if (mode !== 'menu' && view.f === 'gol' && !skip && now > rt && rec.length > 8) { const t = goalAt - 1300 + (now - rt) * 0.48, i = rec.findIndex((q) => q.t >= t); if (i > 0) { const A = rec[i - 1], B = rec[i], k = (t - A.t) / Math.max(1, B.t - A.t), mix = (p, q) => p.map((n, j) => n + (q[j] - n) * k); shown = { ...view, f: 'play', l: A.l, b: mix(A.b, B.b), x: mix(A.x, B.x), a: mix(A.a, B.a) }; replay = { f: DIR[view.c] }; } }
  document.body.classList.toggle('repe', !!replay); lastFx = view.q ?? [0, 0, 0, 0];
  table.draw(shown, now, { active: mode === 'menu' || replay ? [] : active, aim, dark: replay ? 0 : night, mareo: pasa('resaca') ? 1 : 0, tail: [, '#ff5a2c', '#c86bff', '#4affa1', '#6fd0ff', '#ffd24a'][view.j] ?? '#fff6da', replay });
  if (table.postcard !== pic) { pic = table.postcard; document.body.style.setProperty('--foto', `url(${pic})`); }
}

/* ---------- Botones ---------- */
const pick = (box, key, def, then) => { const b = $(box), set = () => b.querySelectorAll('button').forEach((q) => q.setAttribute('aria-pressed', q.value === String(store.get(key, def)))); b.addEventListener('click', (e) => { const q = e.target.closest('button'); if (q) { store.set(key, q.value); set(); then?.(q.value); } }); set(); };
pick('nivel', 'nivel', 'bar'); pick('puestos', 'puesto', '1'); pick('formato', 'formato', 'pares');
$('nombre').value = store.get('nombre', ''); $('nombre').addEventListener('input', () => { store.set('nombre', $('nombre').value.trim().slice(0, 14)); });
$('carrera').onclick = () => { unlock(); round(); };
$('rapida').onclick = () => { unlock(); strips(); show('rapidaP'); };
const foes = () => { const l = GENTE.map((g) => g.id).filter((id) => id !== mine1() && id !== mate1()).sort(() => Math.random() - 0.5); return l.slice(0, 2); };
for (const k of ['reglasR', 'reglasL']) { $(k).value = store.get('reglas', '0'); $(k).onchange = () => { store.set('reglas', $(k).value); if (lobby && mode2 === 'host') lobby.r = +$(k).value; }; }
$('nombre2').value = $('nombre').value; $('nombre2').oninput = () => { $('nombre').value = $('nombre2').value; store.set('nombre', alias() === 'Invitado' ? '' : alias()); if (lobby && mode2 === 'host') { const p = lobby.seats.find((q) => q?.i === 'host'); if (p) p.n = alias(); } };
const rapido = (reglas) => { unlock(); const p = store.get('formato', 'pares') === 'pares'; begin('local', { pairs: p, bar: null, mesa: mesaMia(), ...extra(reglas, mesaMia(), 5) }, ...(p ? us(foes()) : [1, [mine1(), mine1(), ...foes()]])); names(p ? we() : yo() === 'Tú' ? quien(mine1()).name : yo(), { novato: 'Novatos', bar: 'Los de la sala', maestro: 'Maestros' }[store.get('nivel', 'bar')]); };
$('jugarR').onclick = () => rapido(+store.get('reglas', 0)); $('marronB').onclick = () => rapido(3); $('onlineB').onclick = () => { unlock(); show('onlineP'); };
$('duo').onclick = () => { unlock(); begin('duo', { pairs: false, bar: null, mesa: mesaMia(), ...extra(+store.get('reglas', 0) === 3 ? 3 : 0, 0, 5) }, 1, ['juanfranela', 'juanfranela', 'chicha', 'chicha']); names('Local', 'Visitante'); };
$('jugarB').onclick = () => playBar(); $('retosB').onclick = $('aRetos').onclick = () => { unlock(); retos(); }; $('jugarD').onclick = () => playReto(); $('equipoB').onclick = () => { unlock(); taller(); }; $('eqN').oninput = () => { store.set('equipo', $('eqN').value.trim().slice(0, 14)); mesas(); }; $('eqMesa').onclick = () => { store.set('mesa', MIA); mesas(); toast('Hecho: tu mesa sale en partida rápida, online y dos en un móvil.'); };
$('crear').onclick = () => { unlock(); $('nombre2').value = $('nombre').value; online(true, newCode()); if (lobby) lobby.r = +store.get('reglas', 0); for (const q of $('modoL').querySelectorAll('button')) q.setAttribute('aria-pressed', q.value === 'pares'); };
$('unir').onsubmit = (e) => { e.preventDefault(); unlock(); if (torCode($('cod').value)) return copa.open(torCode($('cod').value)); const c = cleanCode($('cod').value); if (c.length === 5) online(false, c); else toast('El código tiene 5 letras o números.'); };
$('sitios').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b || !lobby || tor) return; if (mode2 === 'host') { sit('host', alias(), +b.value); paintLobby(); } else want = [+b.value, (want?.[1] ?? 0) + 1]; });
$('modoL').addEventListener('click', (e) => { const b = e.target.closest('button'); if (!b || !lobby) return; lobby.pairs = b.value === 'pares'; for (const q of $('modoL').querySelectorAll('button')) q.setAttribute('aria-pressed', q === b); if (!lobby.pairs) { const all = lobby.seats.filter(Boolean).sort((p, q) => (q.i === 'host') - (p.i === 'host')); lobby.seats = [null, all[0] ?? null, null, all[1] ?? null]; if (all.length > 2) toast('Uno contra uno: los demás se quedan mirando.'); } paintLobby(); });
$('empezar').onclick = () => { unlock(); lobby.on = true; const s = lobby.seats.findIndex((p) => p?.i === 'host'); begin('host', { pairs: lobby.pairs, bar: null, mesa: lobby.mesa, ...extra(lobby.r, lobby.mesa, lobby.goals) }, s, cast()); teamNames(); };
for (const id of ['mesaL', 'mesaR']) { const q = $(id); q.addEventListener('change', () => { store.set('mesa', q.value); if (lobby) lobby.mesa = +q.value; dress(+q.value); }); }
const mesas = () => { for (const id of ['mesaL', 'mesaR']) { $(id).replaceChildren(...BARES.map((b, i) => { const o = document.createElement('option'); o.value = i; o.textContent = unlocked(i) || won()[b.id] ? b.name : b.name + ' (gánala en la gira)'; o.disabled = !unlocked(i); return o; }), new Option(miEquipo() ? `Mesa de ${miEquipo()}` : 'Mesa propia', MIA)); $(id).value = store.get('mesa', 0); } }; mesas();
$('copiar').onclick = async () => { try { await navigator.clipboard.writeText(url()); $('copiar').textContent = 'Copiado'; setTimeout(() => ($('copiar').textContent = 'Copiar enlace'), 1800); } catch { $('enlace').focus(); $('enlace').select(); } };
if (navigator.share && !IN_CLAUDE) { $('enviar').hidden = false; $('enviar').onclick = () => app?.invita ? app.invita(code) : navigator.share({ title: 'Futbolín Backstage', text: '¿Un futbolín? Entra a mi mesa:', url: url() }).catch(() => {}); }
$('otra').onclick = () => { if (mode === 'guest') { again++; $('finS').textContent = 'Pidiendo la revancha…'; } else if (cfg.reto) playReto(); else if (cfg.bar) playBar(); else { game.reset(); } };
$('sigue').onclick = () => { const r = cfg.reto; menu(); if (r) retoPanel(retoI + 1); else barPanel(barI + 1); }; $('finB').onclick = () => { const c = tor?.code, r = cfg.reto; menu(); if (c) copa.open(c); else if (r) retos(); else round(); };
$('salirJ').onclick = () => { $('pausaS').textContent = mode === 'host' ? 'Si dejas la mesa, la partida se acaba para todos.' : mode === 'guest' ? 'La partida sigue mientras decides.' : ''; if (rivals() && view.s[0] + view.s[1] > 0 && view.f !== 'fin' && !tor) $('pausaS').textContent += ' Si te vas ahora, cuenta como derrota.'; show('pausa'); }; $('volver').onclick = () => show('');
for (const b of document.querySelectorAll('.salir')) b.onclick = () => { const c = b.closest('#fin') ? '' : tor?.code; if (!tor && rivals() && view.f !== 'fin' && view.s[0] + view.s[1] > 0) copa.score(false); menu(); mesas(); if (c) copa.open(c); }; $('aRonda').onclick = round;
const sayMute = () => { $('mudo').setAttribute('aria-pressed', muted); $('mudo').textContent = muted ? 'Sin sonido' : 'Sonido'; }; $('mudo').onclick = () => { muted = !muted; store.set('mudo', muted ? '1' : '0'); mute(muted); sayMute(); }; sayMute();
// Dentro de otra app: quien nos abre conecta su puente y decide qué pasa al salir
let alSalir = null, citado = false; const atras = () => { const p = document.body.dataset.panel; if (mode !== 'menu') { if (p === 'pausa') show(''); else if (p === 'fin') menu(); else $('salirJ').click(); return true; } if (p && p !== 'menu') { menu(); return true; } return false; };
const conecta = (puente, salir) => { const n = String(puente?.nombre ?? '').slice(0, 14); if (n && !store.get('nombre', '')) { store.set('nombre', n); $('nombre').value = $('nombre2').value = n; } alSalir = salir ?? null; $('fuera').hidden = !alSalir; if (puente) app = puente; const c = puente?.cita; if (c && !citado) { citado = true; entra(c); } }; $('fuera').onclick = () => alSalir?.();
window.futbolin = { conecta, atras, get game() { return game; }, get view() { return view; }, get mode() { return mode; }, get ping() { return ping; }, get hands() { return hands; }, get lobby() { return lobby; }, get seat() { return seat; }, get chars() { return chars; }, get tor() { return tor; }, get copa() { return copa; }, table };
const torCode = (v) => String(v).split(/#|[?&]sala=/).pop().trim().match(/^T-([A-Z0-9]{5})$/i)?.[1].toUpperCase();
copa = makeCopa({ show, toast, store, alias, mine: mine1, wake: unlock, current: () => tor, face: (id, t) => table.face(quien(id).look, t ? kits[1] : kitDe(miKit())), link: enlace,
  mark(n, p, up) { $('finP').hidden = false; $('finP').textContent = `+${n} ${n === 1 ? 'punto' : 'puntos'}. Llevas ${p} este mes.${up ? ` ¡Subes a ${up}!` : ''}`; },
  play(t) { if (t.online) return online(t.host, t.table, t); begin('local', { pairs: true, bar: null, mesa: t.mesa, lvl: t.lvl, ...extra(t.r, t.mesa, t.goals) }, t.seat, t.c); tor = t; names(junto([t.n[1], t.n[0]]), junto([t.n[3], t.n[2]])); } });
const invited = cleanCode(location.hash.slice(1)), entra = (h) => { const t = torCode(h); if (t) { menu(); return copa.open(t); } const c = cleanCode(h); if (c.length === 5) online(false, c); }, enter = () => entra(location.hash);
const torIn = torCode(location.hash); menu(); if (torIn) copa.open(torIn); else if (invited.length === 5) online(false, invited); addEventListener('hashchange', enter);
document.fonts?.load('400 40px "Bowlby One"').then(() => { if (mode === 'menu') { dress(mesaMia()); } }).catch(() => {});
$('carga').remove(); window.futbolinListo?.(window.futbolin); try { if (parent !== window) parent.futbolinListo?.(window.futbolin); } catch { /* nos abre otra web */ } requestAnimationFrame(frame);
