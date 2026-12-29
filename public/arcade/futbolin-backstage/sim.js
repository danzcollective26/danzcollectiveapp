// Física y reglas del futbolín. No depende del navegador: sirve igual en la web, en otra app o en un servidor.
// Ejes: x = a lo ancho, z = a lo largo. El equipo 0 (rojo) defiende +z; el 1 (azul) defiende -z.
// Ritmo de la partida: 1 es tiempo real. Frena por igual bola, barras y máquina, sin cambiar el equilibrio
export const RITMO = 0.88;
export const T = {
  W: 0.34, L: 0.60, GOAL: 0.105, R: 0.0175,   // medio ancho, medio largo, media portería, radio de la bola
  LEG: 0.075, H: 0.080, FW: 0.016, FD: 0.011, // largo de pierna, altura de barra, medio ancho y fondo del pie
  VMAX: 5, SLIDE: 2.4,
};
export const DIR = [-1, 1]; // hacia dónde ataca cada equipo
const rod = (team, z, n, gap, max) => ({
  team, z, n, gap, max: max ?? T.W - ((n - 1) / 2) * gap - T.FW - 0.002,
  off: Array.from({ length: n }, (_, i) => (i - (n - 1) / 2) * gap),
});
// Alineación 1-3-4-3. De la portería roja a la azul.
export const RODS = [
  rod(0, 0.525, 1, 0, 0.125), rod(0, 0.375, 3, 0.205), rod(1, 0.225, 3, 0.205), rod(0, 0.075, 4, 0.160),
  rod(1, -0.075, 4, 0.160), rod(0, -0.225, 3, 0.205), rod(1, -0.375, 3, 0.205), rod(1, -0.525, 1, 0, 0.125),
];
export const MINE = [[0, 1, 3, 5], [7, 6, 4, 2]]; // barras de cada equipo, de la portería hacia delante
// Puestos: 0 defensa roja, 1 ataque rojo, 2 defensa azul, 3 ataque azul. Sin parejas, cada uno lleva las cuatro barras.
export const seatRods = (seat, pairs) => { const m = MINE[seat >> 1]; return !pairs ? m : seat & 1 ? m.slice(2) : m.slice(0, 2); };
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const DT = 1 / 480;
export const AIM = 0.36; // giro máximo del tiro (rad): con la bola en el centro se llega a los dos palos
export const REACH = { off: 0.04, back: -0.045, front: 0.1, v: 2.3, hold: 1.7 }; // hasta dónde se puede pisar la bola y cuánto tiempo

// Barra que conviene mover según dónde va la bola. `cur` evita saltos de una a otra.
export function pickRod(team, bz, vz, cur = -1, rods = MINE[team]) {
  const f = DIR[team], z = bz + clamp(vz * 0.1, -0.12, 0.12);
  let best = -1, cost = 9;
  for (const i of rods) {
    const d = (z - RODS[i].z) * f;
    const c = (d >= -0.03 ? Math.max(0, d) : 0.05 - d * 2.2) - (i === cur ? 0.05 : 0);
    if (c < cost) { cost = c; best = i; }
  }
  return best;
}
export const behind = (rods, i) => rods[rods.indexOf(i) - 1] ?? -1;
// a: giro pedido, k: nº de chut, p: fuerza, o: nº de tiros especiales pedidos, h: pisando la bola, d: puntería (-1..1 a lo ancho; null = según dónde le dé el pie)
export const slot = (r, x, a = 0, k = 0, p = 0, o = 0, h = 0, d = null) => ({ r, x, a, k, p, o, h, d });

// Modo Marrón: cada poco cae uno y dura unos segundos. Lo decide quien calcula la partida, así que online es el mismo para todos.
export const MARRONES = {
  bolon: { name: 'Bolón', say: 'La bola se ha venido arriba.', t: 9 },
  sinportero: { name: 'Sin porteros', say: 'Han ido los dos a por hielo.', t: 7 },
  bombo: { name: 'Graves a tope', say: 'Cada bombo empuja la bola.', t: 9 },
  cubata: { name: 'Cubata derramado', say: 'Ese charco pega. Y mucho.', t: 11 },
  apagon: { name: 'Han saltado los plomos', say: 'Solo brilla la bola.', t: 7 },
  doble: { name: 'Gol doble', say: 'Lo que entre ahora vale el doble.', t: 11 },
  hielo: { name: 'Suelo encerado', say: 'Aquí no frena nada.', t: 9 },
  reves: { name: 'Mandos al revés', say: 'Izquierda es derecha. Suerte.', t: 7 },
  resaca: { name: 'Resaca', say: 'No es el móvil, eres tú.', t: 8 },
};
export class Game {
  // Reglas de la casa: ball (cork | fast), slope [x, z], clock (segundos), values {gk, def, mid, fwd}, lead (diferencia mínima), start [rojo, azul], swap (cambio de puesto tras gol), marron (segundos entre marrones), fijo (marrones que no se quitan), sinGk (equipo sin portero), solo (qué líneas pueden marcar), nadie (equipo que no juega)
  constructor({ goals = 7, rnd = Math.random, rules = {}, pairs = true, ords = [], pause = 1.7 } = {}) {
    this.pairs = pairs; this.ords = ords; this.pause = pause; // ords: tiro especial de cada puesto; pause: segundos tras cada gol
    this.rnd = rnd; this.goals = goals; this.rules = rules;
    this.mat = rules.ball === 'cork' ? { roll: 0.16, drag: 0.55, wall: 0.5, hit: 0.22, vmax: 3.6 } : rules.ball === 'fast' ? { roll: 0.05, drag: 0.16, wall: 0.88, hit: 0.55, vmax: 5.6 } : { roll: 0.10, drag: 0.32, wall: 0.72, hit: 0.38, vmax: 5 };
    this.rods = RODS.map(() => ({ x: 0, a: 0, tx: 0, ta: 0, vx: 0, va: 0, kt: 0, kp: 0, kd: null, h: 0, ht: 0 }));
    this.input = [[], [], [], []]; // por puesto, las barras que mueve: {r, x, a, k (nº de chut), p (fuerza)}
    this.kicks = RODS.map(() => null);
    this.ball = { x: 0, z: 0, vx: 0, vz: 0 };
    this.ev = { hit: 0, wall: 0, goal: 0, vol: 0, ord: 0, volw: 0, post: 0 }; // contadores para sonidos
    this.reset();
  }
  reset() { this.mar = null; this.marT = this.rules.marron ? Math.min(6, this.rules.marron) : 0; this.marN = 0; this.R = T.R; this.nulo = 0; this.score = [...(this.rules.start ?? [0, 0])]; this.clock = this.rules.clock ?? 0; this.golden = false; this.swaps = 0; this.lastRod = -1; this.worth = 1; this.heat = [0, 0, 0, 0]; this.asked = [null, null, null, null]; this.fx = [null, null, null, null]; this.shot = null; this.tilt = 1; this.ghost = null; this.curve = null; this.acc = 0; this.winner = -1; this.serve(this.rnd() < 0.5 ? 0 : 1); }
  serve(team) {
    this.phase = 'saque'; this.t = 1.3; this.to = team; this.idle = 0; this.last = -1;
    Object.assign(this.ball, { x: 0, z: 0, vx: 0, vz: 0 });
  }
  hay(k) { return this.mar?.k === k || !!this.rules.fijo?.includes(k); }
  marron(k) { const l = Object.keys(MARRONES).filter((q) => q !== this.marU && !this.rules.fijo?.includes(q)); k ??= l[Math.min(l.length - 1, (this.rnd() * l.length) | 0)]; this.marU = k; this.marN++; this.mar = { k, t: MARRONES[k].t, x: (this.rnd() - 0.5) * 0.36, z: (this.rnd() - 0.5) * 0.5 }; }
  seatOf(i) { const t = RODS[i].team; if (!this.pairs) return t * 2 + 1; const a = MINE[t].indexOf(i) >= 2 ? 1 : 0; return t * 2 + (this.swaps & 1 ? 1 - a : a); }
  warm(s, v) { if (this.ords[s]) this.heat[s] = Math.min(1, this.heat[s] + v); }
  handover(s) { this.asked[s] = null; } // cambia quién lleva el puesto: que su cuenta de tiros especiales no dispare otro
  special(s) { // deja preparado el tiro especial del puesto s: sale en su próximo chut
    if (this.phase !== 'play' || this.heat[s] < 1 || !this.ords[s]) return;
    this.heat[s] = 0; this.ev.ord++; this.fx[s] = { k: this.ords[s], s, t: this.ords[s] === 'latigazo' ? 6 : 7 };
  }
  // El pie da a la bola con un tiro especial preparado: decide cómo sale
  trick(e, i) {
    const b = this.ball, team = RODS[i].team, f = DIR[team], gk = this.rods[MINE[1 - team][0]].x, far = (q) => (gk > b.x * 0.2 ? -q : q), dz = Math.max(0.05, T.L - f * b.z);
    const go = (x, w) => { const g = clamp(Math.atan(x / dz), -1.05, 1.05); b.vx = Math.sin(g) * w; b.vz = f * Math.cos(g) * w; };
    if (e.k === 'latigazo') { go(b.x + (b.vx / Math.max(0.5, Math.abs(b.vz))) * dz - b.x, 5); return; } // no se gasta: dura unos segundos
    this.fx[e.s] = null;
    if (e.k === 'canon') { go(clamp((b.vx / Math.max(0.5, Math.abs(b.vz))) * dz + b.x, -0.082, 0.082) - b.x, 6.8); this.ghost = { k: 'canon', team, t: 0.4 }; }
    else if (e.k === 'efecto') { const w = Math.hypot(b.vx, b.vz), m = Math.max(1, 4 / w); b.vx *= m; b.vz *= m; this.curve = { team, t: 0.9 }; this.ghost = { k: 'efecto', team, t: 0.09 }; }
    else if (e.k === 'colocado') { go(far(0.078) + (this.rnd() - 0.5) * 0.05 - b.x, 4); this.ghost = { k: 'colocado', team, t: 0.06 }; }
    else if (e.k === 'vaselina') { const w = 2.7, d = Math.max(0.08, f * RODS[MINE[1 - team][0]].z - f * b.z - 0.07); go(far(0.07) - b.x, w); this.ghost = { k: 'vaselina', team, t: d / w, T: d / w }; } // vuela por encima de todos y cae ante el portero
    else if (e.k === 'banda') { // va a la pared y entra rebotada por el palo contrario
      const S = T.W - T.R, m = this.mat.wall, c = b.x >= 0 ? 1 : -1, w = 4.2, t = dz / w; b.vz = f * w; b.vx = (c * ((S + c * c * 0.055) / m + S - c * b.x)) / t; const q = Math.hypot(b.vx, b.vz); if (q > 5.6) { b.vx *= 5.6 / q; b.vz *= 5.6 / q; } this.ghost = { k: 'banda', team, t: 0.16 };
    }
  }
  step(dt) {
    this.acc = Math.min(this.acc + dt, 0.1);
    while (this.acc >= DT) { this.acc -= DT; this.tick(); }
  }
  tick() {
    for (let s = 0; s < 4; s++) { const q = this.input[s]?.[0]; if (q) { if (this.asked[s] !== null && q.o !== this.asked[s]) this.special(s); this.asked[s] = q.o; } }
    this.moveRods();
    if (this.phase === 'play') {
      if (this.mar && (this.mar.t -= DT) <= 0) { this.mar = null; this.marT = this.rules.marron; }
      if (this.rules.marron && !this.mar && (this.marT -= DT) <= 0) this.marron();
      { const to = this.hay('bolon') ? 0.027 : T.R; this.R += clamp(to - this.R, -0.02 * DT, 0.02 * DT); }
      if (this.hay('bombo')) { this.bt = (this.bt ?? 0) + DT; if (this.bt > 0.94) { this.bt = 0; const a = Math.atan2(this.ball.x, this.ball.z) + (this.rnd() - 0.5) * 1.6; this.ball.vx += Math.sin(a) * 0.85; this.ball.vz += Math.cos(a) * 0.85; this.ev.bum = (this.ev.bum ?? 0) + 1; } }
      for (let s = 0; s < 4; s++) this.warm(s, 0.006 * DT);
      if (this.shot && (this.shot.t -= DT) <= 0) this.shot = null;
      for (const t of [0, 1, 2, 3]) if (this.fx[t] && (this.fx[t].t -= DT) <= 0) this.fx[t] = null;
      if (this.ghost && (this.ghost.t -= DT) <= 0) this.ghost = null;
      if (this.curve && (this.curve.t -= DT) <= 0) this.curve = null;
      if (this.clock > 0 && (this.clock -= DT / RITMO) <= 0) {
        this.clock = 0;
        if (this.rules.seco || this.score[0] !== this.score[1]) { this.winner = this.score[0] > this.score[1] ? 0 : 1; this.phase = 'fin'; return; }
        this.golden = true; // empate: gol de oro
      }
      return this.moveBall();
    }
    if (this.phase === 'fin') return;
    if (this.phase === 'gol') { // la bola cae por la portería
      this.ball.x += this.ball.vx * DT * 0.3;
      this.ball.z = clamp(this.ball.z + this.ball.vz * DT, -T.L - 0.05, T.L + 0.05);
    }
    if ((this.t -= DT) > 0) return;
    if (this.phase === 'gol') {
      const [a, c] = this.score, top = Math.max(a, c), need = this.rules.lead ?? 1;
      this.winner = this.golden || (!this.rules.clock && top >= this.goals && Math.abs(a - c) >= need) ? (a > c ? 0 : 1) : -1;
      if (this.winner >= 0) this.phase = 'fin'; else this.serve(1 - this.scorer);
    } else {
      this.phase = 'play';
      const s = this.rnd() < 0.5 ? -1 : 1;
      Object.assign(this.ball, { x: -s * (T.W - 0.03), z: 0, vx: s * (0.6 + this.rnd() * 0.3), vz: -DIR[this.to] * (0.02 + this.rnd() * 0.08) });
    }
  }
  moveRods() {
    const b = this.ball;
    for (let i = 0; i < 8; i++) {
      const R = RODS[i], r = this.rods[i], f = DIR[R.team];
      let s = null; for (const l of this.input) for (const q of l) if (q && q.r === i) s = q;
      let speed = T.SLIDE, swing = 26;
      const fuera = R.n === 1 && (this.hay('sinportero') || this.rules.sinGk === R.team); if (fuera || this.rules.nadie === R.team) { r.h = 0; r.ht = 0; r.kt = 0; this.kicks[i] = null; const w = fuera ? 1.5 : 1.25; r.va = 0; r.vx = 0; r.a += clamp(w - r.a, -9 * DT, 9 * DT); continue; } // fuera de juego: pies arriba
      const d = (b.z - R.z) * f;
      if (s) {
        r.tx = s.x; r.ta = clamp(s.a, -1.2, 1.2);
        if (this.kicks[i] === null) this.kicks[i] = s.k;
        else if (s.k !== this.kicks[i]) { this.kicks[i] = s.k; if (r.kt <= 0) { r.kt = r.a < -0.8 ? 0.15 : 0.21; r.kp = clamp(s.p, 0.2, 1); r.kd = s.d; const e = this.fx[this.seatOf(i)]; if (e) { r.kp = 1; if (e.k === 'latigazo') r.kt = Math.min(r.kt, 0.15); } } }
        r.h = s.h && r.kt <= 0 ? 1 : 0; if (!s.h) r.ht = 0;
      } else {
        this.kicks[i] = null; r.h = 0; r.ht = 0;
        // Barras sueltas: acompañan despacio a la bola y se levantan si estorban un tiro propio.
        const up = d < -0.10 || (d < 0.03 && b.vz * f > 0.45);
        r.ta = up ? 1.25 : 0;
        let near = 9;
        for (const o of R.off) { const e = b.x - o; if (Math.abs(e - r.x) < Math.abs(near - r.x)) near = e; }
        r.tx = near; speed = R.n === 1 ? 0.45 : 0.25;
      }
      if (r.kt > 0) { // chut: atrás y latigazo
        r.kt -= DT;
        r.ta = r.kt > 0.15 ? -1.15 : r.kt > 0.04 ? 1.15 : 0;
        swing = r.kt > 0.15 ? 40 : 12 + 34 * r.kp;
      }
      const tx = clamp(r.tx, -R.max, R.max);
      const nx = r.x + clamp((tx - r.x) * 0.12, -speed * DT, speed * DT);
      const na = r.a + clamp(r.ta - r.a, -swing * DT, swing * DT);
      r.vx = (nx - r.x) / DT; r.va = (na - r.a) / DT; r.x = nx; r.a = na;
    }
  }
  moveBall() {
    const b = this.ball, { W, L, GOAL } = T, R = this.R, hielo = this.hay('hielo');
    // Tablero ligeramente cóncavo, con rampas en las esquinas: la bola no se queda muerta.
    const ez = Math.max(0, Math.abs(b.z) - 0.46), ex = Math.max(0, Math.abs(b.x) - 0.12);
    b.vx -= (b.x * 0.25 + (ez > 0 ? Math.sign(b.x) * ex * 9 : 0)) * DT;
    b.vz -= (ex > 0.04 ? Math.sign(b.z) * ez * 7 : 0) * DT;
    if (this.rules.slope) { b.vx += this.tilt * this.rules.slope[0] * DT; b.vz += this.rules.slope[1] * DT; } // mesa coja
    // Lomo suave en las dos franjas que quedan a la espalda de ambos equipos.
    const lz = Math.abs(b.z) - 0.15;
    if (Math.abs(lz) < 0.05) b.vz += (lz < 0 ? -1 : 1) * Math.sign(b.z) * 0.6 * DT;
    if (this.curve) { const f = DIR[this.curve.team], gk = this.rods[MINE[1 - this.curve.team][0]], to = gk.x > 0 ? -0.072 : 0.072; if (b.vz * f > 0.3) b.vx += (60 * (to - b.x) - 9 * b.vx) * DT; else this.curve = null; }
    this.held = -1; for (let i = 0; i < 8; i++) if (this.rods[i].h) this.tread(i);
    const v = Math.hypot(b.vx, b.vz), k = Math.max(0, 1 - ((hielo ? 0.02 : this.mat.roll + this.mat.drag * v + this.charco()) * DT) / Math.max(v, 1e-4));
    b.vx *= k; b.vz *= k;
    b.x += b.vx * DT; b.z += b.vz * DT; const before = b.vz;
    for (let i = 0; i < 8; i++) {
      const Q = RODS[i], r = this.rods[i], f = DIR[Q.team];
      if (this.ghost && (this.ghost.team === Q.team || Q.n > 1)) { if (this.ghost.k === 'canon' && this.ghost.team !== Q.team && Math.abs(b.z - Q.z) < 0.03) r.a = -1.25; continue; } // el tiro fuerte aparta a quien pilla; solo lo para el portero
      const FW = T.FW;
      if (Math.abs(b.z - Q.z) > T.LEG + R + T.FD) continue;
      if (T.H - T.LEG * Math.cos(r.a) > R * 2) continue; // pie por encima de la bola
      if (r.kt > 0.15 || r.h) continue;                  // al armar el chut o pisar la bola, el pie está por encima
      if (r.a > 0.02 && r.va < -1) continue;             // al volver de un chut no barre la bola hacia su portería
      const fz = Q.z + f * Math.sin(r.a) * T.LEG, fvz = f * Math.cos(r.a) * T.LEG * r.va;
      for (const o of Q.off) {
        const fx = r.x + o, dx = b.x - fx, dz = b.z - fz;
        const cx = clamp(dx, -FW, FW), cz = clamp(dz, -T.FD, T.FD);
        let nx = dx - cx, nz = dz - cz, q = Math.hypot(nx, nz);
        if (q >= R) continue;
        if (q < 1e-6) { nx = 0; nz = Math.sign(dz) || f; q = 0; } else { nx /= q; nz /= q; }
        const pen = R - q + (q === 0 ? T.FD - Math.abs(dz) : 0);
        b.x += nx * pen; b.z += nz * pen;
        if (Math.abs(nz) > 0.7) { nx += (dx / (FW + R)) * 0.42; const m = Math.hypot(nx, nz); nx /= m; nz /= m; } // puntera algo redonda: se puede cruzar el tiro
        else { nz += (dz / (T.FD + R)) * 0.6 + f * 0.12; const m = Math.hypot(nx, nz); nx /= m; nz /= m; } // de canto sale algo hacia delante
        const rvx = b.vx - r.vx, rvz = b.vz - fvz, vn = rvx * nx + rvz * nz;
        if (vn < 0) {
          const e = vn < -0.5 ? this.mat.hit : 0.05;
          b.vx -= (1 + e) * vn * nx; b.vz -= (1 + e) * vn * nz;
          const tx = -nz, tz = nx, vt = (b.vx - r.vx) * tx + (b.vz - fvz) * tz; // roce
          b.vx -= vt * 0.22 * tx; b.vz -= vt * 0.22 * tz;
          if (vn < -0.12) { this.ev.hit++; this.ev.vol = Math.min(1, -vn / 3); }
          if (vn < -0.3) this.warm(this.seatOf(i), before * f < -1.4 ? 0.07 : 0.015); // parar un tiro calienta más
          this.last = Q.team; this.lastRod = i;
          if (r.kt > 0 && r.kd !== null && b.vz * f > 0.5) { const w = Math.hypot(b.vx, b.vz), g = clamp(r.kd, -1, 1) * AIM; b.vx = Math.sin(g) * w; b.vz = f * Math.cos(g) * w; r.kd = null; } // sale hacia donde apuntas
          if (r.kt > 0 && b.vz * f > 0.8) this.shot = { r: i, t: 1.2 }; // de quién es el tiro, aunque luego roce a un rival
          else if (this.shot && RODS[this.shot.r].team !== Q.team && !(b.vz * f < 0.1)) this.shot = null;
          const e2 = this.fx[this.seatOf(i)]; if (e2 && r.kt > 0 && vn < -1 && b.vz * f > 0.5) this.trick(e2, i);
        }
      }
    }
    const bounce = (vn) => { if (Math.abs(vn) > 0.15) { this.ev.wall++; this.ev.volw = Math.min(1, Math.abs(vn) / 3); } };
    if (Math.abs(b.x) > W - R) { const s = Math.sign(b.x); b.x = s * (W - R); if (b.vx * s > 0) { bounce(b.vx); b.vx *= hielo ? -0.96 : -this.mat.wall; } }
    if (Math.abs(b.z) > L - R) {
      const s = Math.sign(b.z);
      if (Math.abs(b.x) < GOAL - R * 0.4) {
        if (Math.abs(b.z) > L + R * 0.5) return this.goal(s > 0 ? 1 : 0);
      } else { b.z = s * (L - R); if (b.vz * s > 0) { bounce(b.vz); if (Math.abs(b.x) < GOAL + R && b.vz * s > 0.6) this.ev.post++; b.vz *= hielo ? -0.95 : -this.mat.wall * 0.95; } }
    }
    const w = Math.hypot(b.vx, b.vz);
    const top = this.ghost ? 7.2 : this.mat.vmax; if (w > top) { b.vx *= top / w; b.vz *= top / w; }
    // Bola parada mucho rato: un golpecito a la mesa.
    this.idle = w < 0.05 && this.held < 0 ? this.idle + DT : 0;
    if (this.idle > 3) { this.idle = 0; b.vx += (this.rnd() - 0.5) * 0.8; b.vz += (this.rnd() - 0.5) * 0.8; this.ev.wall++; this.ev.volw = 0.6; }
    if (!Number.isFinite(b.x + b.z)) this.serve(0);
  }
  charco() { const c = this.mar?.k === 'cubata' ? this.mar : this.rules.fijo?.includes('cubata') ? { x: 0, z: 0 } : null; return c && Math.hypot(this.ball.x - c.x, this.ball.z - c.z) < 0.115 ? 0.5 + 5 * Math.hypot(this.ball.vx, this.ball.vz) : 0; }
  tread(i) { // pisar: la bola queda sujeta delante del muñeco y va con la barra
    const b = this.ball, r = this.rods[i], Q = RODS[i], f = DIR[Q.team], d = (b.z - Q.z) * f; if (r.ht > REACH.hold || this.ghost || d < REACH.back || d > REACH.front || Math.hypot(b.vx - r.vx, b.vz) > REACH.v) return;
    let best = 9; for (const o of Q.off) if (Math.abs(r.x + o - b.x) < Math.abs(best)) best = r.x + o - b.x; if (Math.abs(best) > REACH.off) return;
    if (r.ht === 0) { this.ev.hit++; this.ev.vol = 0.12; this.shot = null; if (b.vz * f < -0.8) this.warm(this.seatOf(i), 0.05); } r.ht += DT; this.held = i; this.last = Q.team; this.lastRod = i;
    b.vx += (900 * best - 60 * (b.vx - r.vx)) * DT; b.vz += (900 * (Q.z + f * 0.036 - b.z) - 60 * b.vz) * DT;
  }
  goal(team) {
    this.warm((1 - team) * 2, 0.18); this.warm((1 - team) * 2 + 1, 0.18); this.fx = [null, null, null, null]; this.tilt = -this.tilt; this.ghost = this.curve = null;
    const by = this.shot && RODS[this.shot.r].team === team ? this.shot.r : this.lastRod, own = by < 0 || RODS[by].team !== team, kind = own ? '' : ['gk', 'def', 'mid', 'fwd'][MINE[team].indexOf(by)]; this.kind = own ? 'own' : kind; this.by = own ? -1 : this.seatOf(by);
    this.worth = (this.rules.values?.[kind] ?? 1) * (this.hay('doble') ? 2 : 1); if (this.rules.solo && team === 0 && !this.rules.solo.includes(kind)) { this.worth = 0; this.nulo++; } this.score[team] += this.worth; if (this.rules.swap) this.swaps++; this.scorer = team; this.phase = 'gol'; this.t = this.pause; this.ev.goal++; }
  snapshot() {
    const r3 = (v) => Math.round(v * 1e4) / 1e4, b = this.ball;
    const k = this.phase === 'play' ? this.acc : 0; // lo que falta hasta el siguiente paso: evita microtirones
    return { b: [clamp(b.x + b.vx * k, this.R - T.W, T.W - this.R), b.z + b.vz * k, b.vx, b.vz].map(r3), x: this.rods.map((r) => r3(r.x)), a: this.rods.map((r) => r3(r.a)), s: [...this.score], f: this.phase, w: this.winner, c: this.scorer ?? -1, e: [this.ev.hit, this.ev.wall, this.ev.goal, r3(this.ev.vol), this.ev.ord, r3(this.ev.volw), this.ev.post], h: this.heat.map((q) => Math.round(q * 100) / 100), q: this.fx.map((e) => (e ? [e.k, e.s] : 0)), j: this.ghost ? { canon: 1, efecto: 2, colocado: 3, vaselina: 4, banda: 5 }[this.ghost.k] : this.curve ? 2 : 0, l: this.ghost?.T ? r3(4 * (this.ghost.t / this.ghost.T) * (1 - this.ghost.t / this.ghost.T)) : 0, g: this.goals, k: Math.ceil(this.clock), o: this.golden, v: this.worth, z: this.swaps, u: this.kind ?? '', y: this.by ?? -1, m: this.mar ? [this.mar.k, Math.ceil(this.mar.t), r3(this.mar.x), r3(this.mar.z), this.marN] : this.rules.fijo ? [this.rules.fijo[0], 0, 0, 0, 0] : 0, p: this.held ?? -1 };
  }
}

export const LEVELS = {
  novato: { v: 0.55, err: 0.030, wait: 0.75, pow: 0.5, lag: 0.20, aim: 0.45, trap: 0.2 },
  bar: { v: 1.0, err: 0.017, wait: 0.45, pow: 0.75, lag: 0.12, aim: 0.25, trap: 0.5 },
  maestro: { v: 1.9, err: 0.007, wait: 0.3, pow: 1, lag: 0.06, aim: 0.1, trap: 0.8 },
};
// Nivel intermedio: 0 = novato, 1 = de bar, 2 = maestro.
export function levelAt(u) {
  const a = LEVELS[u < 1 ? 'novato' : 'bar'], b = LEVELS[u < 1 ? 'bar' : 'maestro'], k = u < 1 ? u : u - 1;
  return Object.fromEntries(Object.keys(a).map((q) => [q, a[q] + (b[q] - a[q]) * k]));
}
export class Bot {
  constructor(team, level = 'bar', rods = MINE[team], rnd = Math.random) { this.team = team; this.rods = rods; this.o = 0; this.ow = 0; this.L = LEVELS[level] ?? levelAt(level); this.rnd = rnd; this.cur = -1; this.k = {}; this.cd = 0; this.e = 0; this.gx = 0; this.et = 0; this.hist = []; this.pos = {}; }
  update(g, dt) {
    const L = this.L, f = DIR[this.team];
    this.hist.push({ ...g.ball, t: dt }); let age = 0, n = this.hist.length - 1;
    while (n > 0 && age < L.lag) age += this.hist[n--].t; // ve la bola con algo de retraso
    this.hist.splice(0, n); const b = this.hist[0];
    if ((this.et -= dt) < 0) { this.et = 0.35 + this.rnd() * 0.4; this.e = (this.rnd() - 0.5) * 2 * L.err * (this.dark ? 2.5 : 1); this.gx = (this.rnd() - 0.5) * 1.7 * T.GOAL; }
    this.cd -= dt;
    this.cur = pickRod(this.team, b.z, b.vz, this.cur, this.rods);
    const mk = (i, main) => {
      const R = RODS[i], r = g.rods[i], d = (b.z - R.z) * f;
      const t = b.vz * f < -0.1 ? clamp(d / (-b.vz * f), 0, 0.35) : 0;
      let px = b.x + b.vx * t; const lim = T.W - T.R;
      if (Math.abs(px) > lim) px = Math.sign(px) * (2 * lim) - px;
      if (R.n === 1 && d > 0.12) px = clamp(px * 0.6, -T.GOAL, T.GOAL);
      // Para cruzar el tiro hacia un palo, golpea la bola algo descentrada.
      px += this.e;
      let best = 9; for (const o of R.off) { const c = px - o; if (Math.abs(c) <= R.max + 0.02 && Math.abs(c - r.x) < Math.abs(best - r.x)) best = c; }
      if (best === 9) best = r.x;
      const p = (this.pos[i] ??= { x: r.x }); p.x += clamp(best - p.x, -L.v * dt, L.v * dt);
      let a = 0, hold = 0;
      if (main) {
        const near = Math.min(...R.off.map((o) => Math.abs(g.ball.x - r.x - o)));
        const dd = (g.ball.z - R.z) * f;
        const w = Math.hypot(g.ball.vx, g.ball.vz); if (this.at !== i) { this.at = i; this.will = this.rnd() < L.trap; }
        if (dd > -0.036 && dd < 0.085 && near < 0.024) {
          this.hold = (this.hold ?? 0) + dt; hold = this.will && this.cd < 0 && w < 2 ? 1 : 0; // a veces la pisa y busca el hueco
          if (this.cd < 0 && (this.hold > L.wait || (!hold && w > 1.2))) { this.k[i] = (this.k[i] ?? 0) + 1; this.cd = 0.4; this.hold = 0; this.p = L.pow * (0.6 + this.rnd() * 0.4); hold = 0; this.will = this.rnd() < L.trap; const gk = g.rods[MINE[1 - this.team][0]].x, to = this.rnd() < 0.75 ? (gk > g.ball.x * 0.2 ? -0.066 : 0.066) : this.gx; this.d = clamp((Math.atan((to - g.ball.x) / Math.max(0.1, T.L - f * g.ball.z)) + (this.rnd() - 0.5) * 2 * L.aim) / AIM, -1, 1); }
        } else this.hold = 0;
        if (dd < -0.036 || (dd < 0.028 && near > 0.02 && near < 0.08)) a = -1.2; // bola a la espalda: levanta el pie y la deja pasar
      }
      return slot(i, p.x, a, this.k[i] ?? 0, this.p ?? 0.5, this.o, hold, this.d ?? 0);
    };
    // Tiro especial: lo guarda para cuando tiene la bola a tiro
    const seat = g.seatOf(this.cur), ord = g.ords[seat]; if (g.heat[seat] >= 1 && g.phase === 'play') {
      const d = (g.ball.z - RODS[this.cur].z) * f, useful = ord && d > -0.05 && d < 0.1;
      if (useful && (this.ow += dt) > 0.25 + L.wait) { this.o++; this.ow = 0; }
    }
    const j = behind(this.rods, this.cur);
    for (const i in this.pos) if (+i !== this.cur && +i !== j) delete this.pos[i];
    return [mk(this.cur, true), j >= 0 ? mk(j, false) : null];
  }
}
