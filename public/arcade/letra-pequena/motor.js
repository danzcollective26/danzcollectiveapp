// Letra pequeña: reglas y rivales. Sin pantalla: todo lo visible pasa por `io`.
(() => {
const SHOPS = [null, 'Panadería', 'Pescadería', 'Heladería', 'Relojería', null, 'Floristería', 'Pizzería', null, 'Sombrerería', null, 'Zapatería', 'Palomitería', 'Joyería', 'Botica', null, 'Juguetería', null, 'Librería', 'Guitarrería'];
const ESP = { 0: 'salida', 5: 'calabozo', 8: 'callejon', 10: 'regalo', 15: 'comisaria', 17: 'callejon' };
const CHARS = {
  // los doce del colectivo: `col` marca de dónde salen los rivales
  juanfranela: { name: 'Juanfranela', color: '#5fc9f2', lie: .5, tic: 'se baja el gorro', col: 1 },
  chichabass: { name: 'Chicha-Bass', color: '#f0433a', lie: .35, tic: 'sonríe', col: 1 },
  jokannon: { name: 'Jokannon', color: '#ff8a1f', lie: .55, tic: 'le da vueltas al palillo', col: 1 },
  luismisil: { name: 'Luismísil', color: '#ff5fa8', lie: .65, tic: 'se baja las gafas', col: 1 },
  mike: { name: 'M$M', color: '#f2b91c', lie: .75, tic: 'tira una moneda al aire', col: 1 },
  ron007: { name: 'Ron007', color: '#2f62e0', lie: .6, tic: 'levanta la coleta', col: 1 },
  cosanostra: { name: 'Cosa Nostra', color: '#8a5a32', lie: .6, tic: 'se estira la barba', col: 1 },
  leonidas: { name: 'Leónidas', color: '#a3203a', lie: .4, tic: 'enseña un diente que brilla', col: 1 },
  bauldozer: { name: 'Bauldozer', color: '#cfe31c', lie: .3, tic: 'hace saltar el casco', col: 1 },
  tomyhawk: { name: 'Tomyhawk', color: '#2f9e44', lie: .45, tic: 'hace girar un hacha', col: 1 },
  monolito: { name: 'Monolito', color: '#4b4658', lie: .25, tic: 'junta las manos', col: 1 },
  alpixel: { name: 'Alpixel', color: '#8b5cf6', lie: .7, tic: 'se queda colgado', col: 1 },
  // los vecinos de siempre
  remedios: { name: 'Remedios', color: '#8b3fc0', lie: .7, tic: 'se toca las gafas' },
  kiko: { name: 'Kiko', color: '#e2382b', lie: .5, tic: 'sacude la cresta' },
  manolo: { name: 'Manolo', color: '#2467c9', lie: .28, tic: 'echa humo' },
  lola: { name: 'Lola', color: '#16995a', lie: .6, tic: 'mira a otro lado' },
  paca: { name: 'Paca', color: '#12a5a0', lie: .55, tic: 'hincha la papada' },
  nico: { name: 'Nico', color: '#e6b800', lie: .75, tic: 'dobla una oreja' },
  dolores: { name: 'Dolores', color: '#ea5b9d', lie: .4, tic: 'esconde el cuello' },
  bartolo: { name: 'Bartolo', color: '#e8702a', lie: .33, tic: 'guiña un ojo' }
};
// Cada tres rondas (dos en la partida corta) la ronda siguiente trae un suceso.
const SUCESOS = {
  huelga: { name: 'Huelga de policía', que: 'Chusco se ha tumbado. Esta ronda no patrulla ni detiene a quien pasa.' },
  sinceridad: { name: 'Inspección de precios', que: 'Esta ronda nadie puede mentir sobre lo que vende.' },
  rebajas: { name: 'Rebajas', que: 'Comprar tiendas y subir pisos cuesta 1 moneda.' },
  propina: { name: 'Llueven monedas', que: 'Todo el mundo recoge 2.' },
  doble: { name: 'Todo por las nubes', que: 'Las tiendas cobran el doble.' },
  platanos: { name: 'Plaga de plátanos', que: 'Han aparecido plátanos ante algunas tiendas.' }
};
// Jugarretas: se dice cuál llevas, la tengas o no. `n` = cuántas hay en el mazo.
const CARTAS = {
  mangar: { name: 'Mangar', n: 3, que: 'Le robas 4 monedas a un rival. La policía te busca.' },
  cascara: { name: 'Cáscara', n: 3, que: 'Pones un plátano ante tu mejor tienda. El próximo que pase resbala y se queda ahí.' },
  marron: { name: 'Marrón', n: 3, que: 'Le cargas el muerto a un rival: la policía le busca a él, y a ti ya no.' },
  liar: { name: 'Liar', n: 3, que: 'Te llevas a un rival a tu mejor tienda y le pides precio.' },
  cambiazo: { name: 'Cambiazo', n: 1, que: 'Cambias tu peor tienda por la mejor de un rival.' }
};
const N = 20, START = 12, PRICE = 3, FLOOR = 3, PASS = 4, GIFT = 3, ROUNDS = 12, MAXF = 3, ROBO = 4, MULTA = 3, CELDA = 5, POLI = 15, MAXM = 3, ALMA = 6;
function rnd(G) { // azar guardado con la partida: recargar no cambia los dados
  let t = G.seed = (G.seed + 0x6D2B79F5) >>> 0;
  t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61);
  return ((t ^ t >>> 14) >>> 0) / 4294967296;
}
const d6 = G => 1 + Math.floor(rnd(G) * 6);
const contrato = G => { const x = rnd(G); return x < .42 ? 1 : x < .76 ? 2 : 3; };
const MAZO = Object.entries(CARTAS).flatMap(([k, c]) => Array(c.n).fill(k)), roba = G => MAZO[Math.floor(rnd(G) * MAZO.length)];
const name = (G, p) => G.P[p].nick || CHARS[G.P[p].ch].name;
const coste = G => G.suceso === 'rebajas' ? 1 : PRICE, mult = G => G.suceso === 'doble' ? 2 : 1;
const ST = () => ({ cuela: 0, pica: 0, pilla: 0, cazado: 0, falsa: 0, farol: 0, celda: 0, robo: 0, tumba: 0, malo: 0 }); // lo que ha hecho cada cual, para premios y títulos
const alive = G => G.P.flatMap((q, i) => q.out ? [] : [i]);
const mine = (G, p) => G.S.flatMap((s, i) => s.o === p ? [i] : []);
const valor = (G, i) => PRICE + (G.S[i].f - 1) * FLOOR;
const total = (G, p) => G.P[p].out ? 0 : G.P[p].cash + mine(G, p).reduce((a, i) => a + valor(G, i), 0);
const vale = (G, i) => G.S[i].f; // las tiendas se comparan por pisos: el precio cambia en cada visita
const mejor = (G, p) => mine(G, p).sort((a, b) => vale(G, b) - vale(G, a))[0];
const peor = (G, p) => mine(G, p).sort((a, b) => vale(G, a) - vale(G, b))[0];
const alta = (G, p) => mine(G, p).sort((a, b) => G.S[b].f - G.S[a].f)[0]; // la mejor vista desde fuera: por pisos
const paraCascara = (G, p) => mine(G, p).filter(i => !G.S[i].c).sort((a, b) => vale(G, b) - vale(G, a))[0];
const siguiente = (G, p) => { for (let k = 1; k < 4; k++) if (!G.P[(p + k) % 4].out) return (p + k) % 4; };
const conVictima = c => c !== 'cascara';
function puede(G, p, c, q) { // ¿tiene sentido decir esa jugarreta?
  if (c === 'cascara') return paraCascara(G, p) != null;
  if (q == null) return alive(G).some(r => r !== p && puede(G, p, c, r));
  if (q === p || G.P[q].out) return false;
  if (c === 'mangar') return G.P[q].cash > 0;
  if (c === 'marron') return !G.P[q].bus && !G.P[q].preso;
  if (c === 'liar') return !G.P[q].preso && mine(G, p).length > 0;
  return mine(G, p).length > 0 && mine(G, q).length > 0;
}

function create(me, seed, tuto, largo = ROUNDS) { // `me`: un personaje, o la lista de personas que comparten el móvil
  const gente = Array.isArray(me) ? me : [{ ch: me }]; me = gente[0].ch;
  const G = { v: 2, seed: seed >>> 0, round: 1, turn: 0, tuto: tuto ? 3 : 0, P: [], S: [], rec: [], poli: POLI, over: null, R: largo, suceso: null, vistos: [], grupo: gente.length > 1 };
  const rest = Object.keys(CHARS).filter(c => CHARS[c].col && !gente.some(q => q.ch === c));
  for (let i = rest.length - 1; i > 0; i--) { const j = Math.floor(rnd(G) * (i + 1)); [rest[i], rest[j]] = [rest[j], rest[i]]; }
  if (tuto) { const k = rest.indexOf(me === 'chichabass' ? 'mike' : 'chichabass'); [rest[0], rest[k]] = [rest[k], rest[0]]; }
  G.P = [...gente, ...rest.map(ch => ({ ch }))].slice(0, 4).map(({ ch, nick, gorro }, i) => ({ ch, nick, gorro, bot: i >= gente.length, cash: START, pos: 0, out: false, bus: false, preso: false, mano: [roba(G), roba(G)] }));
  G.S = SHOPS.map(() => ({ o: -1, t: 1, f: 1, c: 0 })); G.rec = G.P.map(() => ({ seen: 0, lied: 0 })); G.st = G.P.map(ST); G.man = G.P.map(() => [0, 0, 0, 0]);
  const free = SHOPS.flatMap((s, i) => s && i !== 3 && i !== 6 ? [i] : []), give = (i, p) => { G.S[i].o = p; G.S[i].t = contrato(G); };
  if (tuto) { give(6, 0); G.S[6].t = 1; give(3, 1); G.S[3].t = 1; } // la primera partida enseña los dos duelos
  for (let k = 0; k < 2; k++) for (let p = 0; p < 4; p++) if (!(tuto && k === 0 && p < 2)) give(free.splice(Math.floor(rnd(G) * free.length), 1)[0], p);
  return G;
}

// ---------- rivales: nunca miran contratos ni cartas ajenas ----------
// La fama: cada mentira que se acaba sabiendo pesa el triple que una verdad. Quien empieza limpio cuela mucho; quien abusa, nada.
const fama = (G, o, base, k = 3) => (base * k + 3 * G.rec[o].lied) / (k + G.rec[o].seen + 2 * G.rec[o].lied);
const SOBRA = 2, PROPINA = 1; // dudar de quien dice la verdad cuesta 2 más; una mentira que cuela da 1 de la banca
function botPrecio(G, o, i) {
  const { t } = G.S[i]; if (t === 3 || rnd(G) > CHARS[G.P[o].ch].lie * (G.P[o].cash < 3 ? .5 : 1) * (fama(G, o, .24) > .5 ? .4 : 1)) return t; // con mala fama se corta un poco
  return t === 2 || rnd(G) < .5 ? 3 : 2;
}
// el corrillo: quien mira opina si la historia cuela; con ojeriza al que paga, aconseja mal a propósito
const opina = (G, v, p, o, i, c, tic) => botDuda(G, v, o, i, c, tic) !== G.man[v][p] >= 2.5;
const consejo = (G, p, votos) => votos.reduce((a, { v, t }) => a + (t ? .07 : -.07) * (G.man[p][v] >= 2.5 ? -.5 : 1), 0);
function botDuda(G, p, o, i, c, tic, votos = []) {
  let q = fama(G, o, c === 3 ? .28 : .2) + (tic ? .1 : 0) + (rnd(G) - .5) * .44 + consejo(G, p, votos); q += Math.min(.14, G.man[p][o] * .035); if (G.P[p].cash < c * G.S[i].f * mult(G) * 2) q -= .1; return q > .4;
}
// cuantas más jugarretas suelta alguien sin enseñar la carta, menos cuelan; sobre todo si repite la misma
const pesado = (G, o, c) => G.hab?.[o]?.[c] || 0;
const dudaCarta = (G, o, c, tic) => Math.min(.4, pesado(G, o, c) * .03 + Object.values(G.hab?.[o] || {}).reduce((x, y) => x + y, 0) * .04) + fama(G, o, c === 'cambiazo' ? .5 : .33, 4) + (tic ? .1 : 0) + (rnd(G) - .5) * .42 > .52;
function agrado(G, p, i) { // lo bien que le viene caer en la casilla i
  const s = G.S[i], q = G.P[p];
  if (ESP[i]) return i === POLI ? (q.bus ? -6 : 1) : i === 10 ? 3 : i === CELDA ? 0 : 1.5;
  if (s.o < 0) return q.cash >= coste(G) + 1 ? 3 : 0; if (s.o === p) return s.f < MAXF && q.cash >= coste(G) + 2 ? 3 : .5; return -2 * s.f;
}
function sospecha(G, o, i, tic, v) { // v = quien mira
  return .008 + (agrado(G, o, i) >= 3 ? .03 : 0) + Math.max(0, fama(G, o, .25) - .25) * .5 + (tic ? .12 : 0) + Math.min(.03, G.man[v][o] * .008) + (G.P[v].cash < MULTA ? -.1 : 0);
}
const distPoli = (G, p) => (G.P[p].pos - G.poli + N) % N; // casillas que le faltan al poli para alcanzarle
function botJugada(G, p) {
  const q = G.P[p], C = CHARS[q.ch], L = [];
  if (rnd(G) > .85) return null;
  for (const c in CARTAS) {
    const tengo = q.mano.includes(c); if (!tengo && rnd(G) > C.lie * .25) continue;
    for (const r of c === 'cascara' ? [null] : alive(G).filter(x => x !== p)) {
      if (!puede(G, p, c, r)) continue; let v = 0; const rico = r == null ? 0 : total(G, r) / 12;
      if (c === 'mangar') v = Math.min(ROBO, G.P[r].cash) + rico - (distPoli(G, p) < 7 ? 2 : .8);
      if (c === 'cascara') v = G.S[paraCascara(G, p)].f * 1.6 + .8;
      if (c === 'marron') v = (q.bus ? 4 : 0) + (distPoli(G, r) < 7 ? 2.6 : 1) + rico * .6;
      if (c === 'liar') { const s = G.S[mejor(G, p)]; v = Math.min(s.f * 2.2, G.P[r].cash + 3) + rico * .5; }
      if (c === 'cambiazo') v = (G.S[alta(G, r)].f - G.S[peor(G, p)].f) * 3.5 + rico * .5;
      if (r != null) v += G.man[p][r] * .5 + (total(G, r) >= Math.max(...alive(G).map(x => total(G, x))) ? 1.4 : 0); L.push({ c, q: r, v: v + rnd(G) * 2.5 - (tengo ? 0 : 1.2) });
    }
  }
  const b = L.sort((x, y) => y.v - x.v)[0]; return b && b.v > 2.2 ? b : null;
}
function botTruco(G, p) { // número que le conviene si decide trucar los dados
  if (rnd(G) > CHARS[G.P[p].ch].lie * .6) return 0;
  let b = 0, v = 1.5; for (let d = 2; d <= 12; d++) { const a = agrado(G, p, (G.P[p].pos + d) % N) + rnd(G); if (a > v) { v = a; b = d; } } return b;
}

async function run(G, io) {
  const P = G.P, S = G.S; G.R ??= ROUNDS; G.vistos ??= []; G.st ??= P.map(ST); G.man ??= P.map(() => [0, 0, 0, 0]); const st = G.st; for (const x of st) x.malo ??= 0;
  async function quema(b, q, k) { // un rival recuerda quién se la ha hecho
    if (q == null || b === q || !P[b].bot || P[b].out) return; const a = G.man[b][q]; G.man[b][q] = Math.min(6, a + k); if (a < 3 && G.man[b][q] >= 3 && !P[q].out) await io.mania(b, q);
  }
  const da = async (p, to, n) => { const c = Math.min(n, P[p].cash); P[p].cash -= c; if (to != null) P[to].cash += c; if (c) await io.money(p, to, c); return c; };
  async function pay(p, n, to) {
    let falta = n - await da(p, to, n);
    while (falta > 0) { // lo que falta se salda con tiendas, por lo que costaron; si sobra, devuelven el cambio
      const L = mine(G, p).sort((a, b) => valor(G, a) - valor(G, b)); if (!L.length) break;
      const i = L.find(i => valor(G, i) >= falta) ?? L.at(-1), sobra = Math.max(0, valor(G, i) - falta); falta -= valor(G, i);
      S[i].o = to; S[i].c = 0; await io.give(p, to, i, Math.min(sobra, P[to].cash)); if (sobra) await da(to, p, sobra);
    }
    if (falta <= 0) return;
    P[p].out = true; P[p].bus = P[p].preso = false; await io.out(p, to);
  }
  async function celda(p, por) { P[p].pos = CELDA; P[p].preso = true; P[p].bus = false; st[p].celda++; await io.celda(p, por); }
  const coge = p => P[p].mano.length < MAXM && !!P[p].mano.push(roba(G));
  const anota = (o, lie) => { G.rec[o].seen++; if (lie) G.rec[o].lied++; };
  async function busca(p) { if (!P[p].bus) { P[p].bus = true; await io.busca(p); } }

  // --- duelo de precios ---
  async function duel(p, o, i) {
    const s = S[i], lesson = G.tuto;
    s.t = lesson > 1 ? 1 : contrato(G); s.h = ((s.h ?? Math.floor(rnd(G) * 4)) + 1 + Math.floor(rnd(G) * 3)) % 4; // producto y precio nuevos en cada visita; nunca repite historia seguida
    s.x = null; let c = G.suceso === 'sinceridad' ? s.t : !P[o].bot ? await io.ask('claim', { p, o, i, lesson }) : lesson === 3 && !P[p].bot ? 3 : botPrecio(G, o, i);
    if (typeof c === 'object') { s.x = c.x; c = c.c; } c = Math.max(s.t, Math.min(3, c)); // `x`: lo que cuenta con sus palabras; vacío si lo dice en voz alta
    const lie = c > s.t, tic = P[o].bot && (lesson === 3 ? lie : rnd(G) < (lie ? .68 : .2)), n = c * s.f * mult(G);
    await io.claim(p, o, i, n, tic, c);
    const votos = []; if (c > 1 && !lesson && G.suceso !== 'sinceridad') {
      const L = alive(G).filter(v => v !== p && v !== o), H = L.filter(v => !P[v].bot);
      for (const v of L) if (P[v].bot) votos.push({ v, t: opina(G, v, p, o, i, c, tic) });
      if (H.length) (await io.corrillo(H, { p, o, i, tic }) || []).forEach((x, k) => x && votos.push({ v: H[k], t: x === 2 }));
      for (const x of votos) if (x.t !== lie) st[x.v].malo++;
      votos.sort((a, b) => a.v - b.v); if (votos.length) await io.votos(p, o, votos);
    }
    const no = c > 1 && G.suceso !== 'sinceridad' && (P[p].bot ? lesson !== 2 && botDuda(G, p, o, i, c, tic, votos) : await io.ask('doubt', { p, o, i, n, tic, lesson, votos }));
    if (!no) { if (lie) { st[o].cuela++; st[p].pica++; } await io.believe(p, o, i, n); await pay(p, n, o); if (c > 1) anota(o, lie); if (lie) { P[o].cash += PROPINA; await io.colada(p, o, i, PROPINA); } }
    else {
      anota(o, lie); if (lie) { st[p].pilla++; st[o].cazado++; } else st[p].falsa++; await io.reveal(p, o, i, { lie, claim: n, real: s.t * s.f * mult(G), t: s.t });
      if (lie) await pay(o, n, p); else await pay(p, n + SOBRA, o);
    }
    if (no && votos.length) { // se destapó: quien acertó gana 1 y quien aconsejó mal la pierde
      for (const x of votos) P[x.v].cash = Math.max(0, P[x.v].cash + (x.t === lie ? 1 : -1));
      await io.corro(p, o, votos, lie);
    }
    await io.endDuel(p); if (no) await (lie ? quema(p, o, 1.2) : quema(o, p, .8));
  }

  // --- jugarretas ---
  async function jugarreta(p, c, q) {
    const v = q ?? siguiente(G, p), tengo = P[p].mano.includes(c), tic = P[p].bot && rnd(G) < (tengo ? .2 : .68);
    await io.dice(p, v, c, q, tic);
    const no = P[v].bot ? dudaCarta(G, p, c, tic) : await io.ask('dudaCarta', { p, v, c, q, tic });
    if (tengo) P[p].mano.splice(P[p].mano.indexOf(c), 1); // un farol que cuela no gasta carta
    G.hab ??= P.map(() => ({})); G.hab[p][c] = no && tengo ? 0 : pesado(G, p, c) + 1;
    if (no) {
      anota(p, !tengo); if (tengo) st[v].falsa++; else { st[v].pilla++; st[p].cazado++; } await io.destapa(p, v, c, tengo);
      if (!tengo) { await da(p, v, MULTA); await io.finCareo(); await celda(p, v); return; }
      await da(v, p, MULTA);
    } else { if (!tengo) st[p].farol++; await io.cuela(p, v, c); }
    await io.finCareo();
    if (c === 'mangar') { await io.efecto(p, q, c); st[p].robo++; await da(q, p, ROBO); await busca(p); await quema(q, p, 1.6); }
    if (c === 'cascara') { const i = paraCascara(G, p); S[i].c = 1; S[i].q = p; await io.efecto(p, null, c, i); }
    if (c === 'marron') { await io.efecto(p, q, c); if (P[p].bus) { P[p].bus = false; await io.libre(p, 'marron'); } await busca(q); await quema(q, p, 1.2); }
    if (c === 'liar') { await quema(q, p, .6); const i = mejor(G, p); P[q].pos = i; await io.efecto(p, q, c, i); await duel(q, p, i); }
    if (c === 'cambiazo') { const a = peor(G, p), b = alta(G, q); [S[a].o, S[b].o] = [q, p]; S[a].c = S[b].c = 0; await io.efecto(p, q, c, a, b); await quema(q, p, 2.2); }
  }

  // --- movimiento ---
  async function anda(p, d) {
    for (let k = 0; k < d; k++) {
      P[p].pos = (P[p].pos + 1) % N; await io.step(p); const i = P[p].pos;
      if (i === 0) { P[p].cash += PASS; P[p].bus = false; const carta = coge(p); await io.pass(p, PASS, carta); }
      if (P[p].bus && i === G.poli && G.suceso !== 'huelga') { await io.pilla(p); await da(p, null, MULTA); await celda(p); return false; }
      if (S[i].c && S[i].o !== p) { // `q`: quién puso el plátano; -1 si fue un suceso
        const de = S[i].q ?? S[i].o; S[i].c = 0; if (de >= 0 && de !== p) st[de].tumba++;
        await io.resbala(p, i, de); if (de >= 0) await quema(p, de, .7); if (k < d - 1) return true;
      }
    }
    return true;
  }
  async function patrulla() { // al acabar la ronda el poli avanza y detiene a quien busca
    if (G.suceso === 'huelga') return io.siesta();
    const d = d6(G); await io.patrulla(d);
    for (let k = 0; k < d; k++) {
      G.poli = (G.poli + 1) % N; await io.pasoPoli();
      for (const p of alive(G)) if (P[p].bus && P[p].pos === G.poli) { await io.pilla(p); await da(p, null, MULTA); await celda(p); }
    }
    await io.finPatrulla();
  }
  async function suceso() { // sortea lo que pasa en la ronda siguiente
    G.suceso = null; if (G.round % (G.R > 6 ? 3 : 2) || G.round >= G.R) return;
    const L = Object.keys(SUCESOS).filter(k => !G.vistos.includes(k)), k = L[Math.floor(rnd(G) * L.length)]; G.vistos.push(k); let c = null;
    if (k === 'platanos') { c = S.flatMap((s, i) => s.o >= 0 && !s.c ? [i] : []); while (c.length > 3) c.splice(Math.floor(rnd(G) * c.length), 1); for (const i of c) { S[i].c = 1; S[i].q = -1; } }
    if (k === 'propina') for (const p of alive(G)) P[p].cash += 2;
    G.suceso = k; await io.suceso(k, c);
  }
  async function land(p) {
    const i = P[p].pos, s = S[i], e = ESP[i];
    if (e === 'regalo') { P[p].cash += GIFT; return io.gift(p, GIFT); }
    if (e === 'callejon') { if (coge(p)) return io.carta(p); P[p].cash += 2; return io.gift(p, 2); }
    if (e === 'comisaria') {
      if (P[p].bus) { await io.pilla(p); await da(p, null, MULTA); return celda(p); }
      const L = alive(G).filter(q => q !== p && !P[q].preso); if (!L.length) return;
      const q = P[p].bot ? L.sort((a, b) => (P[b].bus - P[a].bus) * 50 + total(G, b) - total(G, a) + (G.man[p][b] - G.man[p][a]) * 6)[0] : await io.ask('chivato', { p, L });
      await io.chivato(p, q); G.poli = P[q].pos; await io.saltaPoli();
      if (P[q].bus) { await io.pilla(q); await da(q, null, MULTA); await celda(q, p); } else await busca(q);
      await quema(q, p, 1.2); return;
    }
    if (e) return;
    if (s.o < 0) {
      const x = coste(G); if (P[p].cash < x) return io.say(p, 'poor', i);
      if (P[p].bot ? P[p].cash >= x + 1 : await io.ask('buy', { p, i })) { P[p].cash -= x; s.o = p; s.t = contrato(G); s.f = 1; await io.bought(p, i); }
    } else if (s.o === p) {
      if (s.f >= MAXF || P[p].cash < coste(G)) return io.say(p, 'home', i);
      if (P[p].bot ? P[p].cash >= coste(G) + 3 : await io.ask('floor', { p, i })) { P[p].cash -= coste(G); s.f++; await io.floor(p, i); }
    } else await duel(p, s.o, i);
  }
  // Quien se arruina vuelve como fantasma: cada turno fastidia a alguien, y con 6 monedas robadas resucita.
  async function fantasma(p) {
    const q = P[p], L = alive(G), T = S.flatMap((s, i) => s.o >= 0 && !s.c ? [i] : []); q.alma ??= 0;
    let a; if (q.bot) { const v = [...L].sort((a, b) => G.man[p][b] * 4 + total(G, b) / 4 - G.man[p][a] * 4 - total(G, a) / 4)[0]; a = rnd(G) < .65 || !T.length ? { k: 'susto', q: v } : rnd(G) < .5 && !P[v].bus && !P[v].preso ? { k: 'bulo', q: v } : { k: 'platano' }; } else a = await io.ask('fantasma', { p, L });
    if (a.k === 'platano' && !T.length || a.k === 'bulo' && (P[a.q].bus || P[a.q].preso)) a = { k: 'susto', q: a.q ?? L[0] };
    if (a.k === 'susto') { const k = Math.min(2, P[a.q].cash); await io.espanto(p, 'susto', a.q, k); P[a.q].cash -= k; q.alma += k; await io.alma(p, a.q, k); }
    if (a.k === 'bulo') { await io.espanto(p, 'bulo', a.q); await busca(a.q); }
    if (a.k === 'platano') { const i = T.sort((x, y) => S[y].f - S[x].f)[Math.floor(rnd(G) * Math.min(3, T.length))]; S[i].c = 1; S[i].q = p; await io.espanto(p, 'platano', null, 0, i); }
    if (q.alma >= ALMA) { q.out = false; q.pos = 0; q.cash = q.alma; q.alma = 0; await io.resucita(p); }
  }
  async function turno(p) {
    if (P[p].preso) {
      const paga = P[p].cash >= MULTA && (P[p].bot ? P[p].cash >= 8 : await io.ask('soborno', { p }));
      P[p].preso = false; if (!paga) return io.espera(p); await da(p, null, MULTA); await io.libre(p, 'soborno');
    }
    const guion = G.tuto && !P[p].out; let truco = 0;
    if (P[p].bot) {
      if (!guion) { const j = botJugada(G, p); if (j) await jugarreta(p, j.c, j.q); else truco = botTruco(G, p); }
      else if (G.tuto === 1) truco = 7;
    } else {
      let a = await io.ask('roll', { p, solo: !!guion });
      if (a.k === 'jugada' && (a.q != null || !conVictima(a.c)) && puede(G, p, a.c, a.q)) { await jugarreta(p, a.c, a.q); if (P[p].out || P[p].preso || fin()) return; a = await io.ask('roll', { p, solo: true }); }
      if (a.k === 'truco') truco = Math.max(2, Math.min(12, a.d));
    }
    if (P[p].out || P[p].preso || fin()) return;
    let x = d6(G), y = d6(G);
    if (truco) { x = Math.max(1, truco - 6) + Math.floor(rnd(G) * (Math.min(6, truco - 1) - Math.max(1, truco - 6) + 1)); y = truco - x; }
    if (G.tuto === 3) [x, y] = [1, 2]; if (G.tuto === 2) [x, y] = [4, 2];
    const tic = P[p].bot && !(G.tuto > 1) && (G.tuto === 1 || rnd(G) < (truco ? .68 : .06)), cae = (P[p].pos + x + y) % N;
    await io.roll(p, x, y, tic);
    let acusa = -1;
    if (!(G.tuto > 1)) {
      const ojos = alive(G).filter(v => v !== p && !P[v].bot); if (ojos.length) acusa = await io.vigila(p, tic, G.tuto === 1, ojos);
      if (acusa < 0) for (const v of alive(G)) if (v !== p && P[v].bot && rnd(G) < sospecha(G, p, cae, tic, v) * (P[p].bot ? .5 : 1)) { acusa = v; break; }
    }
    if (acusa >= 0) {
      anota(p, !!truco); if (truco) { st[acusa].pilla++; st[p].cazado++; } else st[acusa].falsa++; await io.acusa(p, acusa, !!truco);
      if (truco) { await da(p, acusa, MULTA); return celda(p, acusa); }
      await da(acusa, p, MULTA);
    }
    if (await anda(p, x + y)) await land(p);
  }
  const fin = () => alive(G).length < 2 || G.round > G.R;
  while (!fin()) {
    const p = G.turn;
    if (!P[p].out) { await io.save(); await io.turn(p); await turno(p); if (G.tuto) G.tuto--; } else { await io.save(); await io.turn(p); await fantasma(p); }
    if (fin()) break;
    G.turn = (p + 1) % 4; if (!G.turn) { await patrulla(); await suceso(); G.round++; G.man = G.man.map(L => L.map(x => x * .85)); }
  }
  G.over = [0, 1, 2, 3].sort((a, b) => total(G, b) - total(G, a) || G.P[b].cash - G.P[a].cash); // en empate, quien tiene más monedas sueltas
  await io.over(G.over); return G;
}
globalThis.Motor = { SOBRA, PROPINA, valor, ALMA, SUCESOS, coste, mult, SHOPS, ESP, CHARS, CARTAS, N, START, PRICE, FLOOR, PASS, ROUNDS, MAXF, MAXM, ROBO, MULTA, CELDA, pesado, create, run, name, alive, mine, total, puede, conVictima, mejor, peor, alta, paraCascara };
})();
