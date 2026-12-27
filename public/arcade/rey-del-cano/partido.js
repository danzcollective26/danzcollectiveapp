// Lógica del partido: no sabe nada de gráficos. x = largo de la cancha, z = ancho, y = altura.
// El equipo 0 (la persona) siempre ataca hacia +x.
const L = 15, W = 8.5, GW = 2, GH = 2.15, BR = .2;
const lim = (v, a, b) => v < a ? a : v > b ? b : v;
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const azar = (a, b) => a + Math.random() * (b - a);
const giro = (a, b, k) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return a + d * k; };
const TRUCOS = {
  ruleta: { n: '¡Ruleta!', dur: .55, inm: .5, pts: 100 }, elastica: { n: '¡Elástica!', dur: .4, inm: .38, pts: 120 },
  cano: { n: '¡CAÑO!', dur: .5, inm: .5, pts: 250 }, sombrero: { n: '¡Sombrero!', dur: .62, inm: .6, pts: 220 },
  pisada: { n: '¡Pisada!', dur: .4, inm: .36, pts: 80 }, bici: { n: 'Bicicleta', dur: .5, inm: .2, pts: 25 },
  malabar: { n: 'Malabares', dur: .95, inm: 0, pts: 60 }, firma: { n: '¡Truco de firma!', dur: .95, inm: .6, pts: 300 },
};
// El de firma son dos trucos seguidos: qué se está viendo en cada momento. Se recarga en RECARGA segundos.
const RECARGA = 25, pasoFirma = (f, k) => k < .45 ? [f.a, k / .45] : [f.b, (k - .45) / .55];
// Por dónde va el balón en cada truco: ángulo añadido, distancia al pie y altura.
function rutaBalon(st, k, lado, r) {
  const s = Math.sin(k * Math.PI), o = Math.sin(k * Math.PI * 2);
  switch (st) {
    case 'ruleta': return [k * Math.PI * 2, r, BR];
    case 'elastica': return [o * .9 * lado, r, BR];
    case 'cano': return [0, .58 + s * 1.5, BR];
    case 'sombrero': return [0, .5 + s * 1.3, BR + s * 2.3];
    case 'pisada': return [0, .58 - s * .5, BR];
    case 'malabar': return [0, .42, .45 + Math.abs(Math.sin(k * Math.PI * 3)) * 1.1];
    case 'amago': return [o * .5 * lado, .55, BR];
    case 'tacon': return [0, -.4 + k * 1.2, BR + s * 2.5]; // de atrás adelante, por encima de la cabeza
    case 'mortal': return [0, .3 + s * .25, BR + s * 1.5];
    case 'baile': return [Math.sin(k * Math.PI * 4) * .8 * lado, .5, BR];
    default: return [0, r, BR];
  }
}

// Poderes que el portero usa bajo palos; con cualquier otro, tira de Muro.
const PARADORES = ['gigante', 'corten', 'capas'], DEFIENDEN = ['hielo', 'terremoto', 'iman', 'nana', 'turbo', 'hilo', 'bajonazo', 'soborno', 'corten', 'patada', 'lag', 'capas'];

class Partido {
  constructor(a, b, niv, aviso, o = {}) {
    this.bandas = [a, b]; this.aviso = aviso || (() => {}); this.auto = !!o.auto;
    // Cada equipo puede llevarlo una persona: hum dice cuáles y mandos guarda lo que pulsa cada una.
    this.hum = [!o.auto, !!o.dos]; this.mandos = [0, 1].map(() => ({ in: { x: 0, z: 0 }, carga: -1, buf: null, cdCambio: 0, ctrl: null })); this.tantos = o.tantos || [[0, 0, 0, 0], [0, 0, 0, 0]];
    this.niv = [nivel(o.auto ? niv : 1.4), nivel(o.dos ? 1.4 : niv)];
    this.goles = o.goles || [0, 0]; this.flow = o.flow || [0, 0]; this.pts = o.pts || [0, 0];
    this.t = o.t ?? 150; this.meta = o.meta ?? 5; this.regla = o.regla || ''; this.muro = [0, 0]; this.dura = 0; this.mitad = this.t / 2; this.metaPts = 3000; if (this.regla === 'oro') this.oro = true; if (o.oro) this.oro = true;
    this.pod = [1, 1]; this.podT = [0, 1].map(() => azar(4, this.mitad * .8)); this.seg = false; this.muroX = [0, 0]; // un poder por parte y equipo
    this.usados = [[], []];
    this.turno = 0; this.stats = { tiros: [0, 0], roturas: [0, 0], paradas: [0, 0], robos: [0, 0], canos: [0, 0], supers: [0, 0], voleas: [0, 0] }; this.vida2 = !!o.vida2;
    this.b = { x: 0, y: BR, z: 0, vx: 0, vy: 0, vz: 0, due: null, ult: 0, recep: null, tiro: null, pase: false };
    this.js = [];
    [a, b].forEach((q, eq) => q.jugadores.forEach((d, i) => this.js.push({
      eq, i, d, por: i === 0, s: eq ? -1 : 1, x: 0, z: 0, vx: 0, vz: 0, ang: 0, st: '', st2: '', k: 0, dur: 1, cd: 0, cdT: 0, cdH: 0, turbo: 0, cohete: 0, gigante: 0, mazo: 0, oculto: 0, m: d.m || {}, firma: i === 1 ? firmaDe(d.look) : null, tF: -99, lento: 0, rosca: 0, inm: 0, nop: 0, fase: 0, piensa: 0, mx: 0, mz: 0, pega: 0, tx: 0, tz: 0, lado: 1 })));
    this.colocar(o.saca ?? 0);
  }
  // El mando del equipo 0, que es el que usa la pantalla.
  get in() { return this.mandos[0].in; } set in(v) { this.mandos[0].in = v; }
  get carga() { return this.mandos[0].carga; } set carga(v) { this.mandos[0].carga = v; }
  get buf() { return this.mandos[0].buf; } set buf(v) { this.mandos[0].buf = v; }
  get cdCambio() { return this.mandos[0].cdCambio; } set cdCambio(v) { this.mandos[0].cdCambio = v; }
  get ctrl() { return this.mandos[0].ctrl; } set ctrl(v) { this.mandos[0].ctrl = v; }
  suelta() { for (const m of this.mandos) { m.carga = -1; m.buf = null; } }
  eq(e) { return this.js.filter(p => p.eq === e); }
  campo(e) { return this.js.filter(p => p.eq === e && !p.por); }
  colocar(saca) {
    for (const p of this.js) {
      const f = [[-14.2, 0], [-1.6, 0], [-5.5, -3.8], [-5.5, 3.8]][p.i];
      p.x = f[0] * p.s; p.z = f[1]; if (p.i === 1 && p.eq === saca) p.x = -.6 * p.s; if (p.i === 1 && p.eq !== saca) p.x = -4 * p.s;
      p.vx = p.vz = 0; p.ang = Math.atan2(p.s, 0); p.st = ''; p.inm = p.cd = p.cdT = p.nop = 0; p.k = 0;
    }
    Object.assign(this.b, { x: 0, y: BR, z: 0, vx: 0, vy: 0, vz: 0, tiro: null, recep: null, pase: false });
    this.suelta();
    this.dar(this.js.find(p => p.eq === saca && p.i === 1), true);
    this.mandos[1 - saca].ctrl = this.js[(1 - saca) * 4 + 1];
    this.fase = 'saque'; this.tf = 1.1;
  }
  estado(p, st, dur) { p.st = st; p.dur = dur * (p.d.tipo === 'gato' && (st === 'roto' || st === 'caido') ? .5 : 1); p.k = 0; }
  dar(p, mudo) {
    const b = this.b, cambia = b.ult !== p.eq;
    b.due = p; b.ult = p.eq; b.recep = null; b.tiro = null; b.pase = false; b.vx = b.vy = b.vz = 0;
    p.piensa = azar(.1, .3); p.pega = 0;
    if (!p.por) this.mandos[p.eq].ctrl = p;
    if (cambia) Object.assign(this.mandos[1 - p.eq], { carga: -1, buf: null, ctrl: this.cerca(1 - p.eq, b) });
    if (!mudo) this.aviso(p.por ? 'captura' : 'control', p);
  }
  cerca(e, q, menos) { let m = null, d = 1e9; for (const p of this.campo(e)) if (p !== menos) { const v = dist(p, q) + (p.st === 'roto' || p.st === 'caido' ? 3 : 0); if (v < d) d = v, m = p; } return m; }
  ataco(e = 0) { const b = this.b; return b.due ? b.due.eq === e : !(b.pase && b.ult === 1 - e); }

  // ---------- órdenes de la persona ----------
  btnPase(e = 0) {
    if (this.fase !== 'juego') return; const m = this.mandos[e];
    if (this.ataco(e)) { if (this.b.due === m.ctrl && this.libre(m.ctrl)) this.pasar(m.ctrl, m.in.x, m.in.z); }
    else { const n = this.cerca(e, this.b.due || this.b, m.ctrl); if (n) { m.ctrl = n; m.cdCambio = 1.2; this.aviso('cambio', n); } }
  }
  btnTiroAbajo(e = 0) {
    if (this.fase !== 'juego') return; const m = this.mandos[e];
    if (this.ataco(e)) m.carga = 0; else this.robar(m.ctrl);
  }
  btnTiroArriba(e = 0) {
    const m = this.mandos[e]; if (m.carga < 0) return; const c = m.carga; m.carga = -1;
    if (this.fase !== 'juego' || !this.ataco(e)) return;
    if (this.b.due === m.ctrl && this.libre(m.ctrl)) this.tirar(m.ctrl, c, m.in.x, m.in.z);
    else if (!this.b.due || this.b.due === m.ctrl) m.buf = { t: .55, c };
  }
  btnTruco(e = 0) {
    if (this.fase !== 'juego') return; const m = this.mandos[e];
    if (this.ataco(e)) this.truco(m.ctrl, m.in.x, m.in.z); else this.barrer(m.ctrl, m.in.x, m.in.z);
  }
  // Quién usaría el poder si se pulsa ahora: con el rival encima de la portería, el portero; si no, quien se controla.
  quien(e = 0) { const b = this.b, o = b.due, por = this.js[e * 4]; return b.tiro && b.tiro.eq !== e || o && o.eq !== e && Math.hypot(o.x - por.x, o.z) < 6.5 ? por : this.mandos[e].ctrl; }
  poderDe(p) { return p.por && !PARADORES.includes(p.d.hab) ? 'muro' : p.d.hab; }
  btnHab(e = 0) { if (this.fase !== 'juego') return; const p = this.quien(e); if (!this.habilidad(p)) this.aviso(this.pod[e] ? 'lejos' : 'sinpoder', p); }
  // Poder especial. Cada equipo tiene uno por parte: el que no se gasta en la primera se guarda.
  habilidad(p) {
    if (!p || this.pod[p.eq] < 1 || p.st === 'roto' || p.st === 'caido') return false; const b = this.b, h = this.poderDe(p), riv = this.campo(1 - p.eq), cer = r => riv.filter(q => dist(q, p) < r).sort((a, c) => dist(a, p) - dist(c, p));
    const suelta = (vx, vz) => { b.due = null; b.tiro = null; b.recep = null; b.pase = false; b.vx = vx; b.vz = vz; b.vy = 2; }; let toca = [];
    if (h === 'turbo') p.turbo = 3; else if (h === 'fantasma') p.inm = Math.max(p.inm, 2); else if (h === 'rosca') p.rosca = 6; else if (h === 'muro') this.muro[p.eq] = 6; else if (h === 'pique') this.puntos(p, 80, 40);
    else if (h === 'nana') { toca = riv; for (const q of riv) q.lento = 3; }
    else if (h === 'hielo') { toca = cer(6.5).slice(0, 1); if (!toca.length) return false; for (const q of toca) { if (b.due === q) { suelta(0, 0); q.nop = 2; } this.estado(q, 'roto', 2); q.hielo = q.dur; } }
    else if (h === 'terremoto') { toca = cer(2.9); if (!toca.length) return false; for (const q of toca) { if (b.due === q) { suelta(azar(-3, 3), azar(-3, 3)); q.nop = 1; } this.estado(q, 'caido', 1.3); } }
    else if (h === 'iman') { const o = b.due, d = dist(p, b); if (o && (o.eq === p.eq || o.por) || d > 8) return false; if (o) { o.nop = 1; this.estado(o, 'caido', .4); } suelta((p.x - b.x) / d * 13, (p.z - b.z) / d * 13); b.ult = p.eq; b.recep = p; b.pase = true; if (!p.por) this.mandos[p.eq].ctrl = p; }
    // los del colectivo
    else if (h === 'hilo') { toca = cer(6.5).slice(0, 1); if (!toca.length) return false; for (const q of toca) { if (b.due === q) { suelta(0, 0); q.nop = 2.6; } this.estado(q, 'roto', 2.6); q.hilo = 2.6; } }
    else if (h === 'bajonazo') { toca = cer(4.4); if (!toca.length) return false; for (const q of toca) { const d = dist(p, q) || 1; if (b.due === q) { suelta((p.x - q.x) / d * 4, (p.z - q.z) / d * 4); q.nop = 1; } this.estado(q, 'caido', 1.2); q.vx = (q.x - p.x) / d * 13; q.vz = (q.z - p.z) / d * 13; } }
    else if (h === 'capas') this.muroX[p.eq] = 5;
    else if (h === 'cohete') { if (b.due !== p) return false; p.cohete = 1.1; p.inm = Math.max(p.inm, 1.3); }
    else if (h === 'soborno') { const o = b.due, d = dist(p, b); if (!o || o.eq === p.eq || o.por || d > 10) return false; toca = [o]; o.nop = 1.2; const v = lim(9 + d, 11, 18); suelta((p.x - b.x) / d * v, (p.z - b.z) / d * v); b.ult = p.eq; b.recep = p; b.pase = true; if (!p.por) this.mandos[p.eq].ctrl = p; }
    else if (h === 'oculto') { if (b.due !== p) return false; p.oculto = 2.4; p.inm = Math.max(p.inm, 2.4); }
    else if (h === 'corten') { toca = riv; for (const q of riv) q.lento = 2.6; }
    else if (h === 'patada') { const sx = Math.sin(p.ang), sz = Math.cos(p.ang); toca = cer(4.6).filter(q => ((q.x - p.x) * sx + (q.z - p.z) * sz) / (dist(p, q) || 1) > .3); if (!toca.length) return false; for (const q of toca) { if (b.due === q) { suelta(sx * 2, sz * 2); q.nop = 1.4; } this.estado(q, 'caido', 1.6); q.vx = sx * 12; q.vz = sz * 12; } p.ang = Math.atan2(sx, sz); }
    else if (h === 'mazazo') p.mazo = 6; else if (h === 'hacha') p.rosca = 6; else if (h === 'gigante') { p.gigante = 6; }
    else if (h === 'lag') { if (b.due === p) { p.x = lim(p.x + p.s * 4.2, -L + 1.2, L - 1.2); p.inm = Math.max(p.inm, 1); b.x = p.x + Math.sin(p.ang) * .5; b.z = p.z + Math.cos(p.ang) * .5; } else { const o = b.due; if (!o || o.eq === p.eq || o.por) return false; toca = [o]; o.nop = .9; this.estado(o, 'roto', .9); p.x = lim(o.x - p.s * .7, -L + 1, L - 1); p.z = o.z; p.st = ''; this.dar(p); p.inm = .5; } }
    this.pod[p.eq]--; this.podT[p.eq] = this.dura + 8; this.aviso('hab', p, h, toca); return true;
  }
  marcador() { return this.regla === 'estilo' ? this.pts : this.goles; }
  libre(p) { return !p.st || p.st === 'tiro'; }

  // ---------- acciones ----------
  soltar(p, vx, vy, vz) {
    const b = this.b; b.due = null; b.ult = p.eq; b.vx = vx; b.vy = vy; b.vz = vz; b.tiro = null; b.recep = null; b.pase = false; p.nop = .38;
    p.ang = Math.atan2(vx, vz); this.estado(p, 'tiro', .32);
  }
  pasar(p, ix, iz) {
    const m = Math.hypot(ix, iz); let mejor = null, mv = -1e9;
    if (m < .25) { ix = Math.sin(p.ang); iz = Math.cos(p.ang); } else { ix /= m; iz /= m; }
    for (const q of this.campo(p.eq)) if (q !== p) {
      const dx = q.x - p.x, dz = q.z - p.z, d = Math.hypot(dx, dz) || 1;
      const v = (dx * ix + dz * iz) / d * 3 - d * .06 + Math.min(1.5, this.pasillo(p, q)) * .7;
      if (v > mv) mv = v, mejor = q;
    }
    if (!mejor) return;
    const d = dist(p, mejor), vel = lim(8 + d * .75, 10, 17) * (p.m.pase || 1), t = d / vel * 1.1;
    const tx = lim(mejor.x + mejor.vx * t * .8, -L + 1, L - 1), tz = lim(mejor.z + mejor.vz * t * .8, -W + .8, W - .8);
    const dx = tx - p.x, dz = tz - p.z, r = Math.hypot(dx, dz) || 1;
    this.soltar(p, dx / r * vel, this.pasillo(p, mejor) < .8 ? 3.6 : .6, dz / r * vel);
    this.b.recep = mejor; this.b.pase = true; this.mandos[p.eq].ctrl = mejor;
    this.aviso('pase', p);
  }
  pasillo(a, c) {
    let m = 9; const dx = c.x - a.x, dz = c.z - a.z, l = dx * dx + dz * dz || 1;
    for (const q of this.campo(1 - a.eq)) { const k = lim(((q.x - a.x) * dx + (q.z - a.z) * dz) / l, 0, 1); m = Math.min(m, Math.hypot(a.x + dx * k - q.x, a.z + dz * k - q.z)); }
    return m;
  }
  tirar(p, c, ix, iz) {
    const b = this.b, sup = this.flow[p.eq] >= 100, gx = p.s * L, ia = !this.hum[p.eq];
    const alto = !b.due && b.y > .55, muy = !b.due && b.y > 1.15, seg = b.due !== p;
    let tz;
    if (ia) tz = (Math.random() < .5 ? -1 : 1) * azar(.6, 1.75) + azar(-1, 1) * this.niv[p.eq].punteria;
    else tz = (Math.abs(iz) > .2 ? lim(iz * 1.9, -1.72, 1.72) : (p.z > 0 ? -.7 : .7)) + azar(-1, 1) * (.55 - p.d.tiro * .08);
    let ty = c < .85 ? .35 + c * 1.75 : 1.85 + (c - .85) * 6 ;
    let v = 16.5 + Math.min(c, .9) * 7 + p.d.tiro * .75 + (p.d.tipo === 'yeti' ? 2 : 0) + (p.mazo > 0 ? 5 : 0);
    if (p.d.tipo === 'var') ty = Math.min(ty, 1.8);
    if (sup) { v = 30; tz = lim(tz, -1.6, 1.6); ty = lim(ty, .5, 1.75); this.flow[p.eq] = 0; }
    b.x = lim(b.x, -L + .4, L - .4);
    const dx = gx - b.x, dz = tz - b.z, d = Math.hypot(dx, dz) || 1, t = d / v;
    this.soltar(p, dx / t, (ty - b.y + 6 * t * t) / t, dz / t);
    b.curva = 0; if (p.rosca > 0 && !sup) { p.rosca = 0; b.curva = (tz > 0 ? 1 : -1) * (p.d.hab === 'hacha' ? 21 : 17); b.vz -= b.curva * t / 2; }
    const mazo = p.mazo > 0 && !sup; if (mazo) p.mazo = 0;
    b.tiro = { eq: p.eq, p, sup, mazo, t: 0, tz, visto: false, volea: seg && alto, doble: this.regla === 'doble' && (sup || seg && alto) }; this.stats.tiros[p.eq]++;
    if (muy) this.estado(p, 'chilena', .7);
    if (seg && !sup) this.puntos(p, muy ? 300 : alto ? 200 : 80, muy ? 30 : alto ? 20 : 8);
    this.aviso(sup ? 'super' : 'tiro', p, muy ? '¡Chilena!' : alto ? '¡Volea!' : seg && !ia ? '¡De primera!' : '', c);
  }
  puntos(p, n, f) { if (p.d.tipo === 'galactico') f *= 1.3; f *= p.m.flow || 1; this.pts[p.eq] += n; if (this.regla === 'estilo' && this.fase === 'juego' && this.pts[p.eq] >= this.metaPts) { this.fin(); return; } const a = this.flow[p.eq]; this.flow[p.eq] = Math.min(100, a + f); if (a < 100 && this.flow[p.eq] >= 100) this.aviso('lleno', p); }
  truco(p, ix, iz) {
    if (this.b.due !== p || !this.libre(p) || p.cdT > 0) return false;
    const m = Math.hypot(ix, iz); let r = null, rd = 3.1;
    for (const q of this.js) if (q.eq !== p.eq && q.st !== 'roto' && q.st !== 'caido') { const d = dist(p, q); if (d < rd) rd = d, r = q; }
    let tipo, dx = Math.sin(p.ang), dz = Math.cos(p.ang);
    if (m > .25) { dx = ix / m; dz = iz / m; }
    if (!r) tipo = m > .25 ? 'bici' : 'malabar';
    else if (m <= .25) tipo = 'ruleta';
    else { const c = (dx * (r.x - p.x) + dz * (r.z - p.z)) / (rd || 1); tipo = c > .6 ? (r.st === 'robo' || r.st === 'barrida' ? 'sombrero' : 'cano') : c < -.45 ? 'pisada' : 'elastica'; }
    if (r && this.firmaLista(p)) { tipo = 'firma'; if (m <= .25) { dx = Math.sin(p.ang); dz = Math.cos(p.ang); } }
    const T = TRUCOS[tipo], us = this.usados[p.eq], rep = us.filter(u => u === tipo).length * (p.d.tipo === 'barrio' ? .5 : 1);
    us.push(tipo); if (us.length > 3) us.shift();
    this.estado(p, tipo, T.dur); p.cdT = T.dur + .45; const antes = p.inm; p.inm = Math.max(antes, T.inm); p.lado = Math.random() < .5 ? -1 : 1;
    const v = { ruleta: 5.5, elastica: 8, cano: 8.4, sombrero: 7.6, pisada: 5, bici: 6.6, malabar: 0, firma: 5 }[tipo];
    p.tx = dx * v; p.tz = dz * v; if (tipo !== 'pisada') p.ang = Math.atan2(dx, dz);
    let ok = true;
    if (r) {
      const prob = .62 - (tipo === 'cano' ? .1 : 0) + p.d.reg * .07 + (r.st === 'robo' || r.st === 'barrida' ? .4 : 0) - rep * .3 - this.niv[r.eq].lee - (r.por ? .15 : 0) - (rd > 2.5 ? .3 : 0);
      ok = Math.random() < prob;
      if (ok) { this.estado(r, 'roto', tipo === 'cano' || tipo === 'sombrero' || tipo === 'firma' ? 1.25 : .95); r.vx *= .2; r.vz *= .2; this.stats.roturas[p.eq]++; p.imp = T.dur + .6; if (tipo === 'cano' || tipo === 'sombrero') { p.tCano = this.reloj; this.stats.canos[p.eq]++; } }
      else { p.inm = antes > .5 ? antes : 0; p.tx *= .5; p.tz *= .5; }
    }
    if (tipo === 'firma') p.tF = (this.reloj || 0) - (ok ? 0 : RECARGA - 8);
    if (ok) this.puntos(p, Math.round(T.pts * (1 - rep * .25)), (r ? T.pts / 7 : T.pts / 8) * (1 - rep * .25));
    this.aviso('truco', p, tipo, ok, r); return true;
  }
  firmaLista(p) { return !!p.firma && (this.reloj || 0) - p.tF > RECARGA; }
  lleva(p) { return this.hum[p.eq] && this.mandos[p.eq].ctrl === p; }
  robar(p) {
    if (!p || p.cd > 0 || p.st) return; const b = this.b, d = dist(p, b) || 1;
    this.estado(p, 'robo', .36); if (this.lleva(p)) this.aviso('aire', p); p.cd = this.hum[p.eq] ? .75 : 1.25; const k = d < 3 ? 8.2 : 6; p.tx = (b.x - p.x) / d * k; p.tz = (b.z - p.z) / d * k; p.ang = Math.atan2(p.tx, p.tz);
  }
  barrer(p, ix, iz) {
    if (!p || p.cd > 0 || p.st) return; const b = this.b, d = dist(p, b) || 1; let dx = (b.x - p.x) / d, dz = (b.z - p.z) / d; const m = Math.hypot(ix, iz);
    if (m > .3 && d > 3.5) { dx = ix / m; dz = iz / m; }
    this.estado(p, 'barrida', .62); p.cd = 1.7; p.tx = dx * 10; p.tz = dz * 10; p.ang = Math.atan2(dx, dz); this.aviso('barrida', p);
  }

  // ---------- inteligencia ----------
  ir(p, x, z, f = 1) { const dx = x - p.x, dz = z - p.z, d = Math.hypot(dx, dz); const k = d < .15 ? 0 : Math.min(1, d / .9) * f; p.mx = d ? dx / d * k : 0; p.mz = d ? dz / d * k : 0; }
  // La máquina guarda su poder un rato. En el equipo de la persona, lo gasta solo la persona.
  puede(p) { return this.pod[p.eq] > 0 && this.dura > this.podT[p.eq] && !this.hum[p.eq]; }
  pensar(p, dt) {
    const b = this.b, N = this.niv[p.eq];
    if (p.por) return this.portero(p, dt);
    if (b.due === p) return this.conBalon(p, dt, N);
    if (b.due && b.due.eq === p.eq || !b.due && b.pase && b.ult === p.eq) {
      if (b.recep === p) return this.ir(p, b.x + b.vx * .22, b.z + b.vz * .22);
      const ref = b.due || b.recep || b, otros = this.campo(p.eq).filter(q => q !== ref).sort((a, c) => a.z - c.z || a.i - c.i);
      const lado = otros[0] === p ? -1 : 1, punta = (lado > 0) === (ref.z < 0), on = Math.sin(this.reloj * .9 + p.i * 2);
      return this.ir(p, lim(ref.x + p.s * (punta ? 5.2 : 1.6) + on * 1.6, -L + 3, L - 2.6), lado * (4.3 + on * 1.3), .92);
    }
    if (!b.due) {
      if (this.cerca(p.eq, b) === p || b.recep === p) return this.ir(p, lim(b.x + b.vx * .3, -L, L), lim(b.z + b.vz * .3, -W, W));
      return this.ir(p, b.x * .5 - p.s * 4, (p.i - 2) * 3.4, .8);
    }
    // defender
    const o = b.due, mios = this.campo(p.eq), pres = this.cerca(p.eq, o);
    if (pres === p) {
      const d = dist(p, o); if (this.puede(p) && !o.por && d < 5 && DEFIENDEN.includes(p.d.hab) && Math.random() < N.hab * dt * 1.5) { this.habilidad(p); return; }
      this.ir(p, o.x + o.vx * .12 - p.s * .55, o.z + o.vz * .12);
      if (!o.por && d < 1.5 && p.cd <= 0 && Math.random() < N.robo * dt * 1.7) this.robar(p);
      else if (!o.por && d > 1.6 && d < 2.8 && p.cd <= 0 && Math.random() < N.robo * dt * .16) this.barrer(p, 0, 0);
      return;
    }
    const riv = this.campo(o.eq).filter(q => q !== o).sort((a, c) => a.z - c.z), yo = mios.filter(q => q !== pres).sort((a, c) => a.z - c.z).indexOf(p), m = riv[Math.min(yo, riv.length - 1)];
    if (m) this.ir(p, m.x - p.s * 1.5 + (o.x - m.x) * .16, m.z + (o.z - m.z) * .22, .95);
  }
  conBalon(p, dt, N) {
    const gx = p.s * L, dg = Math.hypot(gx - p.x, p.z * .9); let r = null, rd = 9;
    for (const q of this.campo(1 - p.eq)) { if (q.st === 'roto' || q.st === 'caido') continue; const d = dist(p, q); if (d < rd) rd = d, r = q; }
    let dx = gx - p.x, dz = -p.z * (dg < 8 ? 1 : .25), l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
    if (r && rd < 3.2) { const ax = (p.x - r.x) / rd, az = (p.z - r.z) / rd, k = (3.2 - rd) / 3.2 * 1.25; dx += ax * k * .4; dz += (Math.abs(az) < .15 ? (p.z > 0 ? -1 : 1) * .7 : az) * k; }
    if (Math.abs(p.z) > W - 1.2) dz -= Math.sign(p.z) * .8;
    l = Math.hypot(dx, dz) || 1; p.mx = dx / l; p.mz = dz / l;
    if ((p.piensa -= dt) > 0 || !this.libre(p)) return; p.piensa = N.piensa * azar(.7, 1.4);
    if (this.puede(p) && Math.random() < N.hab) { const h = p.d.hab; if (['rosca', 'hacha', 'mazazo'].includes(h) ? dg < 10 : ['hielo', 'terremoto', 'fantasma', 'hilo', 'bajonazo', 'patada', 'oculto', 'lag'].includes(h) ? rd < 3 : !['iman', 'soborno', 'capas', 'gigante', 'muro'].includes(h)) this.habilidad(p); if (this.fase !== 'juego') return; }
    const frente = r && (r.x - p.x) * p.s > -.3;
    if (dg < 3.6 || dg < 9.5 && Math.random() < (this.flow[p.eq] >= 100 ? .6 : .13 + (9.5 - dg) * .045)) return this.tirar(p, azar(.15, .82), 0, 0);
    if (r && rd < 2.4 && frente) {
      if (p.cdT <= 0 && Math.random() < N.truco) { const a = Math.random(); return a < .45 ? this.truco(p, r.x - p.x, r.z - p.z) : a < .7 ? this.truco(p, 0, 0) : this.truco(p, p.s * .5, p.z > 0 ? -1 : 1); }
      if (Math.random() < .42) return this.paseIA(p);
    } else if (Math.random() < .07) return this.paseIA(p);
  }
  paseIA(p) {
    let m = null, v = -1e9; for (const q of this.campo(p.eq)) if (q !== p) { const k = Math.min(2, this.pasillo(p, q)) * 2 + (q.x - p.x) * p.s * .25; if (k > v) v = k, m = q; }
    if (m && (v > 1.4 || p.por)) this.pasar(p, m.x - p.x, m.z - p.z);
  }
  portero(p, dt) {
    const b = this.b, N = this.niv[p.eq], hx = -p.s * (L - .75);
    if (b.due === p) { p.mx = p.mz = 0; p.ang = giro(p.ang, Math.atan2(p.s, 0), .1); if ((p.pega += dt) > 1.05 - .1 * p.d.reg) this.paseIA(p); return; }
    const T = b.tiro;
    if (T && T.eq !== p.eq && !b.due && b.vx * p.s < 0) {
      T.t += dt; if (this.puede(p) && Math.random() < dt * 3) this.habilidad(p); if (T.t < N.reac - .012 * (p.d.vel - 3) + (T.sup ? .16 : 0)) { p.mx = p.mz = 0; return; }
      const t = (p.x - b.x) / b.vx, z = lim(b.z + b.vz * t, -GW - .3, GW + .3), d = z - p.z;
      if (!T.visto && t < .42 && Math.abs(d) > .5 && !p.st) { T.visto = true; this.estado(p, 'estirada', .75); p.tx = 0; p.tz = Math.sign(d) * Math.min((N.estirada + .22 * (p.d.tiro - 3)) * (p.d.tipo === 'paloma' ? 1.14 : 1), Math.abs(d) / Math.max(.08, t)); p.lado = Math.sign(d); return; }
      p.mx = 0; p.mz = lim(d * 3, -1, 1) * .8; return;
    }
    const o = b.due, peli = o && o.eq !== p.eq && Math.hypot(o.x - hx, o.z) < 4.2, sale = peli ? 1.7 : .35;
    if (!b.due && !b.pase && dist(b, p) < 3 && Math.hypot(b.vx, b.vz) < 7) return this.ir(p, b.x, b.z);
    const dx = b.x - hx, dz = b.z, d = Math.hypot(dx, dz) || 1; this.ir(p, hx + dx / d * sale, lim(dz / d * (sale + 1.1), -GW + .3, GW - .3), .85);
    if (peli && dist(p, b) < 1.25 && p.cd <= 0 && Math.random() < dt * (2 + N.robo)) this.robar(p);
  }

  // ---------- paso ----------
  paso(dt) {
    this.reloj = (this.reloj || 0) + dt; const b = this.b;
    if (this.fase === 'fin') { for (const p of this.js) p.k += dt; return; }
    if (this.fase === 'saque') { if ((this.tf -= dt) <= 0) { this.fase = 'juego'; this.aviso('pitido'); if (this.b.due) this.b.due.inm = 1; } this.balon(dt); return; }
    if (this.fase === 'gol') {
      if ((this.tf -= dt) <= 0) { const m = this.marcador(), mt = this.regla === 'estilo' ? this.metaPts : this.meta; if (m[0] >= mt || m[1] >= mt || this.oro) return this.fin(); this.colocar(this.saca); return; }
    } else {
      this.dura += dt; if (!this.seg && this.dura > this.mitad) { this.seg = true; for (const e of [0, 1]) { this.pod[e]++; this.podT[e] = Math.max(this.podT[e], this.dura + azar(2, this.mitad * .7)); } this.aviso('mitad'); }
      if (!this.oro) { this.t -= dt; if (this.t <= 0 && b.tiro && (this.ultima = (this.ultima || 0) + dt) < 2) { if (this.ultima === dt) this.aviso('ultima'); this.t = 0; } else if (this.t <= 0) { this.t = 0; const m = this.marcador(); if (m[0] !== m[1]) return this.fin(); this.oro = true; this.aviso('oro'); } }
      for (const e of [0, 1]) {
        const m = this.mandos[e]; if (!this.hum[e] && e) continue;
        if (m.carga >= 0 && (m.carga += dt * 1.25) > 1.12) this.btnTiroArriba(e);
        m.cdCambio -= dt;
        if (m.buf) {
          if ((m.buf.t -= dt) < 0 || b.due && b.due.eq !== e) m.buf = null;
          else if (b.due === m.ctrl && this.libre(m.ctrl) || !b.due && b.y < 2.2 && m.ctrl.nop <= 0 && !m.ctrl.st && dist(m.ctrl, b) < (m.ctrl.d.tipo === 'paloma' ? 2.1 : 1.5)) { const c = m.buf.c; m.buf = null; this.tirar(m.ctrl, c, m.in.x, m.in.z); }
        }
        if (!b.due && !b.recep && m.cdCambio <= 0) { const n = this.cerca(e, b); if (n !== m.ctrl && dist(n, b) < dist(m.ctrl, b) - 1.5) { m.ctrl = n; m.cdCambio = .5; } }
        if (b.due && b.due.eq !== e && m.cdCambio <= 0 && !m.ctrl.st) { const n = this.cerca(e, b); if (dist(m.ctrl, b) > dist(n, b) + 5) { m.ctrl = n; m.cdCambio = 1; } }
      }
    }
    // Cada paso empieza un equipo distinto, para que moverse antes no dé ventaja a ninguno.
    this.turno ^= 1; for (let i = 0; i < 8; i++) { this.mover(this.js[this.turno ? i ^ 4 : i], dt); if (this.fase === 'fin') return; } for (const e of [0, 1]) { this.muro[e] -= dt; this.muroX[e] -= dt; }
    this.choques(); this.balon(dt);
  }
  mover(p, dt) {
    p.cd -= dt; p.cdT -= dt; p.turbo -= dt; p.cohete -= dt; p.gigante -= dt; p.mazo -= dt; p.oculto -= dt; p.hilo = (p.hilo || 0) - dt; p.lento -= dt; p.rosca -= dt; p.imp = (p.imp || 0) - dt; p.hielo = (p.hielo || 0) - dt; p.inm -= dt; p.nop -= dt; p.mx = p.mz = 0;
    const b = this.b, N = this.niv[p.eq], gol = this.fase === 'gol';
    if (p.st) {
      p.k += dt / p.dur;
      if (p.k >= 1) { const era = p.st; p.st = ''; p.k = 0; if (era === 'barrida') this.estado(p, 'caido', .35); }
    }
    const mio = this.lleva(p), mm = this.mandos[p.eq]; let v = (5.3 + p.d.vel * .34) * (this.hum[p.eq] ? 1 : N.vel) * (b.due === p ? .9 : 1) * (p.d.tipo === 'suplente' && this.dura > this.mitad ? 1.12 : 1) * (p.cohete > 0 ? 1.75 : p.turbo > 0 ? 1.4 : p.imp > 0 ? 1.22 : 1) * (p.lento > 0 ? .5 : 1), ac = 11;
    if (!p.st || p.st === 'tiro') {
      if (gol) { if (p.eq === this.anota) this.ir(p, this.autor.x + Math.cos(p.i * 2) * 1.5, this.autor.z + Math.sin(p.i * 2) * 1.6, p === this.autor ? 0 : .8); if (p === this.autor && !FIJAS.includes(p.d.fiesta)) { const a = this.reloj * 2.3; p.mx = Math.cos(a) * .62; p.mz = Math.sin(a) * .62; } }
      else if (mio) {
        const m = Math.hypot(mm.in.x, mm.in.z);
        if (m > .15) { p.mx = mm.in.x; p.mz = mm.in.z; }
        else if (!b.due && (b.recep === p || dist(p, b) < 4)) this.ir(p, b.x + b.vx * .22, b.z + b.vz * .22);
      } else this.pensar(p, dt);
      if (p.st === 'tiro') v *= .55; if (mio && mm.carga > 0 && b.due === p) v *= .72;
      p.vx += (p.mx * v - p.vx) * Math.min(1, ac * dt); p.vz += (p.mz * v - p.vz) * Math.min(1, ac * dt);
      const s = Math.hypot(p.vx, p.vz);
      if (p.st !== 'tiro') { if (s > .6) p.ang = giro(p.ang, Math.atan2(p.vx, p.vz), Math.min(1, 13 * dt)); else if (b.due !== p) p.ang = giro(p.ang, Math.atan2(b.x - p.x, b.z - p.z), Math.min(1, 7 * dt)); }
    } else if (p.st === 'roto' || p.st === 'caido') { p.vx *= 1 - 5 * dt; p.vz *= 1 - 5 * dt; }
    else if (p.st === 'chilena') { p.vx *= .95; p.vz *= .95; }
    else {
      const k = p.k; let f = 1; if (p.st === 'barrida') f = 1 - k * .75; if (p.st === 'estirada') f = k < .6 ? 1 : 0; if (p.st === 'robo') f = 1 - k * .5;
      let lx = 0, lz = 0;
      if (p.st === 'cano') { const c = Math.cos(k * Math.PI) * 3.2 * p.lado, q = Math.hypot(p.tx, p.tz) || 1; lx = -p.tz / q * c; lz = p.tx / q * c; }
      p.vx = p.tx * f + lx; p.vz = p.tz * f + lz;
    }
    p.x += p.vx * dt; p.z += p.vz * dt; p.fase += Math.hypot(p.vx, p.vz) * dt;
    p.x = lim(p.x, -L + .4, L - .4); p.z = lim(p.z, -W + .4, W - .4);
    // quitar el balón
    const o = b.due;
    if (!gol && o && o.eq !== p.eq && !o.por) {
      const d = dist(p, b), ent = p.st === 'robo' || p.st === 'barrida';
      if (ent && d < (p.st === 'barrida' ? 1.1 : .95) + (p.d.tipo === 'orco' ? .06 : 0) - (b.due && b.due.d.tipo === 'mole' ? .16 : 0) + (p.m.robo || 0) - (o.m.aguante || 0)) {
        if (o.inm > 0) { this.estado(p, 'roto', 1); this.stats.roturas[o.eq]++; this.puntos(o, 60, 8); this.aviso('roto', o, p); }
        else { this.estado(o, 'caido', p.st === 'barrida' ? .85 : .5); this.stats.robos[p.eq]++; const st = p.st; p.st = st === 'barrida' ? 'barrida' : ''; o.nop = .7; this.dar(p); p.inm = .35; this.puntos(p, 50, 6); this.aviso('robo', p, o); }
      } else if (mio && !p.st && d < .7 && o.inm <= 0) { if ((p.pega += dt) > .5) { p.pega = 0; o.nop = .6; this.estado(o, 'caido', .35); this.stats.robos[p.eq]++; this.dar(p); p.inm = .35; this.aviso('robo', p, o); } }
      else if (mio) p.pega = Math.max(0, p.pega - dt);
    }
  }
  choques() {
    for (let i = 0; i < this.js.length; i++) for (let j = i + 1; j < this.js.length; j++) {
      const a = this.js[i], c = this.js[j]; if (a.inm > 0 || c.inm > 0) continue; const dx = c.x - a.x, dz = c.z - a.z, d = Math.hypot(dx, dz) || .01;
      if (d < .8) { const e = (.8 - d) / 2; a.x -= dx / d * e; a.z -= dz / d * e; c.x += dx / d * e; c.z += dz / d * e; }
    }
  }
  balon(dt) {
    const b = this.b, p = b.due;
    if (p) {
      const [st, k] = p.st === 'firma' ? pasoFirma(p.firma, p.k) : [p.st, p.k]; let [a, r, y] = rutaBalon(st, k, p.lado, .58 + Math.sin(p.fase * 2.2) * .12); a += p.ang;
      if (p.por && !p.st) { r = .42; y = 1; }
      const q = Math.min(1, 22 * dt), x = lim(p.x + Math.sin(a) * r, -L + .25, L - .25), z = lim(p.z + Math.cos(a) * r, -W + .25, W - .25);
      b.x += (x - b.x) * q; b.z += (z - b.z) * q; b.y += (y - b.y) * q; return;
    }
    b.vy -= 12 * dt; if (b.tiro && b.curva) b.vz += b.curva * dt; const px = b.x; b.x += b.vx * dt; b.y += b.vy * dt; b.z += b.vz * dt;
    if (b.y < BR) { b.y = BR; if (b.vy < -2) { b.vy *= -.58; this.aviso('bote', b); } else b.vy = 0; }
    const fr = Math.exp(-(b.y < BR + .02 ? .6 : .06) * dt); b.vx *= fr; b.vz *= fr;
    const lx = L - BR, gol = this.fase === 'gol';
    if (Math.abs(b.x) > lx) {
      const s = Math.sign(b.x), az = Math.abs(b.z), dentro = az < GW - .08 && b.y < GH - .08;
      if (gol && az < GW && b.y < GH + .3) { if (Math.abs(b.x) > L + .8) { b.x = s * (L + .8); b.vx *= -.12; b.vz *= .4; } b.z = lim(b.z, -GW + .2, GW - .2); }
      else if (dentro) { if (Math.abs(b.x) > L + BR) this.gol(s > 0 ? 0 : 1); }
      else {
        const palo = az < GW + .22 && b.y < GH + .22; b.x = s * lx; b.vx *= -.72; if (palo) b.vz += azar(-3, 3);
        if (b.tiro) b.tiro = null; b.recep = null; this.aviso(palo ? 'palo' : 'pared', b);
      }
    }
    for (const e of [0, 1]) if (this.muroX[e] > 0) { const s = e ? 1 : -1, mx = s * (L - 2.2); if ((px - mx) * (b.x - mx) <= 0 && b.vx * s > 0 && Math.abs(b.z) < 1.55 && b.y < 1.75) { b.x = mx - s * .25; b.vx *= -.55; b.vz += azar(-3, 3); if (b.tiro) b.tiro = null; b.recep = null; this.aviso('tapado', b); } }
    if (Math.abs(b.z) > W - BR && Math.abs(b.x) < L) { b.z = Math.sign(b.z) * (W - BR); b.vz *= -.78; this.aviso('pared', b); }
    if (this.fase !== 'juego') return;
    const v = Math.hypot(b.vx, b.vz); let mejor = null, md = 1e9;
    for (const q of this.js) {
      if (q.nop > 0 || q.st === 'roto' || q.st === 'caido' || q.st === 'chilena') continue; const d = dist(q, b);
      if (q.por && b.tiro && b.tiro.eq !== q.eq) {
        const al = b.tiro.sup ? .5 : (q.st === 'estirada' ? 1.0 : .72) + (q.d.tipo === 'yeti' ? .1 : 0) + (this.muro[q.eq] > 0 ? .4 : 0) + (q.gigante > 0 ? .48 : 0) + (q.m.porta || 0) - (b.tiro.mazo ? .28 : 0), cruza = (px - q.x) * (b.x - q.x) <= 0 && Math.abs(b.z - q.z) < al;
        if ((d < al * .8 || cruza) && b.y < 2.05) {
          this.stats.paradas[q.eq]++; const T = b.tiro;
          if (v < 21 && Math.random() < .6) { this.dar(q); this.aviso('parada', q, T.p); return; }
          b.x = q.x + q.s * .35; b.vx = q.s * azar(5, 9); b.vz = azar(-7, 7); b.vy = azar(2, 5); b.tiro = null; b.ult = q.eq; q.nop = .5; this.aviso('parada', q, T.p); return;
        }
        continue;
      }
      const al = q === b.recep ? 1 : q.por ? .9 : .72; if (d < al && b.y < 1.35 && d < md) md = d, mejor = q;
    }
    if (mejor) {
      if (b.tiro && v > 14) { if (b.tiro.sup) { this.estado(mejor, 'roto', 1); mejor.nop = .6; this.aviso('bloqueo', mejor); return; } b.vx *= -.3; b.vz = b.vz * .3 + azar(-4, 4); b.vy = azar(2, 4.5); b.tiro = null; mejor.nop = .3; this.aviso('bloqueo', mejor); }
      else { const corta = b.pase && b.ult !== mejor.eq; this.dar(mejor); if (corta) this.aviso('corte', mejor); }
    }
  }
  gol(e) {
    const b = this.b, T = b.tiro; this.goles[e] += T && T.eq === e && T.doble ? 2 : 1; this.anota = e; this.saca = 1 - e; this.fase = 'gol'; this.tf = 3; this.suelta();
    this.autor = T && T.eq === e ? T.p : this.cerca(e, b); this.autor.st = ''; this.tantos[e][this.autor.i]++;
    const sup = !!(T && T.sup), combo = this.autor.tCano && this.reloj - this.autor.tCano < 3.2; this.pts[e] += (sup ? 800 : 500) + (combo ? 300 : 0); const x2 = !!(T && T.eq === e && T.doble), vol = !!(T && T.volea); if (sup) this.stats.supers[e]++; if (vol) this.stats.voleas[e]++; b.tiro = null; b.due = null; this.aviso('gol', this.autor, sup || vol, x2, combo);
  }
  // El jefe final tiene segunda vida: marcador a cero, más corto y con su capitán crecido.
  segunda() {
    const p = this.js[5]; this.vida2 = false; this.previo = [...this.goles]; this.goles = [0, 0]; this.meta = 3; this.t = 80; this.oro = false; this.ultima = 0; p.d = { ...p.d, vel: Math.min(5, p.d.vel + 1), tiro: 5 }; this.pod = [1, 1]; this.podT = [0, this.dura + 5];
    for (const q of this.js) { q.st = ''; q.k = 0; } this.colocar(1); this.tf = Math.max(this.tf, 2.6); this.aviso('segunda', p);
  }
  fin() { this.fase = 'fin'; const m = this.marcador(); this.anota = m[0] > m[1] || m[0] === m[1] && this.goles[0] >= this.goles[1] ? 0 : 1; if (this.vida2 && !this.anota) return this.segunda(); for (const p of this.js) { p.st = ''; p.k = 0; p.vx = p.vz = 0; } this.aviso('fin'); }
}
if (typeof module !== 'undefined') module.exports = { Partido };
