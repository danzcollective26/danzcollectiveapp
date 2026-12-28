// Partido en directo entre dos móviles. Uno (el jefe, siempre el equipo A del cruce) mueve el partido entero y manda
// fotos diez veces por segundo; el otro manda su palanca y sus botones y ve el partido girado, atacando hacia el mismo lado.
const ESTADOS = ['', 'tiro', 'chilena', 'ruleta', 'elastica', 'cano', 'sombrero', 'pisada', 'bici', 'malabar', 'robo', 'barrida', 'caido', 'roto', 'estirada', 'firma'];
const EFECTOS_RED = ['turbo', 'cohete', 'gigante', 'mazo', 'oculto', 'lento', 'rosca', 'hielo', 'hilo', 'imp'];
const FASES_RED = ['saque', 'juego', 'gol', 'fin'], CALLADOS = ['bote', 'aire', 'cambio', 'lejos', 'sinpoder', 'fin'];
const c2 = v => Math.round(v * 100) / 100, girado = l => [l[1], l[0]];

// Foto del partido, lo justo para dibujarlo.
function fotoDe(M) {
  const b = M.b, ix = p => p ? M.js.indexOf(p) : -1;
  return { r: c2(M.reloj || 0), f: FASES_RED.indexOf(M.fase), tf: c2(M.tf || 0), g: M.goles, ta: M.tantos, fl: M.flow.map(Math.round), pt: M.pts, q: c2(M.t), du: c2(M.dura), o: M.oro ? 1 : 0, sg: M.seg ? 1 : 0, po: M.pod, an: M.anota ?? 0, au: ix(M.autor), mx: M.muroX.map(c2), ct: M.mandos.map(m => ix(m.ctrl)),
    b: [b.x, b.y, b.z, b.vx, b.vy, b.vz].map(c2).concat(ix(b.due), b.ult, b.pase ? 1 : 0),
    p: M.js.map(p => [c2(p.x), c2(p.z), c2(p.vx), c2(p.vz), c2(p.ang), ESTADOS.indexOf(p.st), c2(p.k), p.lado, EFECTOS_RED.reduce((a, k, i) => a | (p[k] > 0 ? 1 << i : 0), 0)]) };
}
// La misma foto vista desde el otro lado: media vuelta al campo y equipos cambiados.
function giraFoto(s) {
  const o = i => i < 0 ? i : i ^ 4, js = s.p.map(p => [-p[0], -p[1], -p[2], -p[3], p[4] + Math.PI, ...p.slice(5)]);
  return { ...s, g: girado(s.g), ta: girado(s.ta), fl: girado(s.fl), pt: girado(s.pt), po: girado(s.po), an: 1 - s.an, au: o(s.au), mx: girado(s.mx), ct: girado(s.ct).map(o), b: [-s.b[0], s.b[1], -s.b[2], -s.b[3], s.b[4], -s.b[5], o(s.b[6]), 1 - s.b[7], s.b[8]], p: [...js.slice(4), ...js.slice(0, 4)] };
}

// El partido que ve quien no es jefe: no decide nada, enseña las fotos con un poco de retraso para que vayan suaves.
class PartidoEspejo extends Partido {
  constructor(a, b, aviso, o) { super(a, b, 1.4, aviso, { ...o, dos: true }); this.fotos = []; this.sucesos = []; this.pulsadas = []; this.nPul = 0; this.edad = 0; this.rl = null; this.vistoS = 0; this.reloj = 0; }
  recibe(m) {
    if (m.k !== this.serie) { this.serie = m.k; this.fotos = []; this.sucesos = []; this.rl = null; this.vistoS = 0; this.n = 0; this.yo = null; }
    if (m.n <= this.n) return; this.n = m.n; const s = giraFoto(m); this.fotos.push(s); if (this.fotos.length > 12) this.fotos.shift(); this.edad = 0;
    for (const e of m.e || []) if (e[0] > this.vistoS) { this.vistoS = e[0]; this.sucesos.push(e); }
  }
  pulsa(k, c) { this.pulsadas.push([++this.nPul, k, c2(-this.in.x), c2(-this.in.z), c === undefined ? -1 : c2(c)]); if (this.pulsadas.length > 5) this.pulsadas.shift(); this.prisa = true; }
  btnPase() { if (this.fase === 'juego') this.pulsa('p'); }
  btnTruco() { if (this.fase === 'juego') this.pulsa('r'); }
  btnHab() { if (this.fase === 'juego') this.pulsa('h'); }
  btnTiroAbajo() { if (this.fase !== 'juego') return; if (this.ataco()) this.carga = 0; this.pulsa('a'); }
  btnTiroArriba() { if (this.carga < 0) return; const c = this.carga; this.carga = -1; this.pulsa('t', c); }
  paso(dt) {
    const l = this.fotos; if (!l.length) { this.tf = 1; return; }
    this.edad += dt; const ult = l[l.length - 1], meta = ult.r + Math.min(this.edad, .3) - .13;
    this.rl = this.rl === null || Math.abs(meta - this.rl) > .6 ? meta : this.rl + dt + (meta - this.rl - dt) * Math.min(1, dt * 3);
    while (l.length > 2 && l[1].r <= this.rl) l.shift(); const A = l[0], B = l[1] || A, q = B.r > A.r ? lim((this.rl - A.r) / (B.r - A.r), 0, 1) : 0, ex = lim(this.rl - (l[1] ? B.r : A.r), 0, .2), mz = (x, y) => x + (y - x) * q;
    this.reloj = Math.max(0, this.rl); const F = q > .5 ? B : A; this.fase = FASES_RED[F.f]; this.tf = F.tf; this.goles = F.g; this.tantos = F.ta; this.flow = F.fl; this.pts = F.pt; this.t = F.q; this.dura = F.du; this.oro = !!F.o; this.seg = !!F.sg; this.pod = F.po; this.anota = F.an; this.autor = this.js[F.au]; this.muroX = [...F.mx];
    this.js.forEach((p, i) => {
      const a = A.p[i], b = B.p[i], salto = Math.hypot(b[0] - a[0], b[1] - a[1]) > 3, k = salto ? (q > .5 ? 1 : 0) : q; p.x = a[0] + (b[0] - a[0]) * k + b[2] * ex; p.z = a[1] + (b[1] - a[1]) * k + b[3] * ex; p.vx = mz(a[2], b[2]); p.vz = mz(a[3], b[3]); p.ang = giro(a[4], b[4], q);
      const st = ESTADOS[F.p[i][5]] || '', sigue = a[5] === b[5] && b[6] >= a[6]; p.st = st; p.k = st ? Math.min(1, sigue ? mz(a[6], b[6]) : F.p[i][6]) : 0; p.lado = F.p[i][7]; EFECTOS_RED.forEach((e, n) => { p[e] = F.p[i][8] >> n & 1 ? .3 : 0; }); p.fase += Math.hypot(p.vx, p.vz) * dt;
    });
    const b = this.b, lejos = Math.hypot(B.b[0] - A.b[0], B.b[2] - A.b[2]) > 6, k = lejos ? (q > .5 ? 1 : 0) : q; ['x', 'y', 'z', 'vx', 'vy', 'vz'].forEach((c, i) => { b[c] = A.b[i] + (B.b[i] - A.b[i]) * k + (i < 3 && F.b[6] < 0 ? B.b[i + 3] * ex : 0); }); b.y = Math.max(BR, b.y); b.due = this.js[F.b[6]] || null; b.ult = F.b[7]; b.pase = !!F.b[8]; this.ctrl = this.js[F.ct[0]] || this.js[1];
    // El propio jugador responde al momento: se adelanta con la palanca y se corrige poco a poco con lo que diga el jefe.
    const c = this.ctrl; if (this.fase === 'juego' && (!c.st || c.st === 'tiro')) {
      if (!this.yo || this.yo.p !== c || Math.hypot(this.yo.x - c.x, this.yo.z - c.z) > 2.4) this.yo = { p: c, x: c.x, z: c.z, vx: c.vx, vz: c.vz };
      const y = this.yo, m = Math.hypot(this.in.x, this.in.z), ma = m > .15, v = (5.3 + c.d.vel * .34) * (b.due === c ? .9 : 1) * (c.cohete ? 1.75 : c.turbo ? 1.4 : c.imp ? 1.22 : 1) * (c.lento ? .5 : 1) * (this.carga > 0 ? .72 : 1), f = Math.min(1, 11 * dt);
      y.vx += ((ma ? this.in.x * v : c.vx) - y.vx) * f; y.vz += ((ma ? this.in.z * v : c.vz) - y.vz) * f; const co = Math.min(1, dt * (ma ? 2.6 : 7)); y.x = lim(y.x + y.vx * dt + (c.x - y.x) * co, -L + .4, L - .4); y.z = lim(y.z + y.vz * dt + (c.z - y.z) * co, -W + .4, W - .4);
      if (b.due === c) { b.x += y.x - c.x; b.z += y.z - c.z; } c.x = y.x; c.z = y.z; c.vx = y.vx; c.vz = y.vz; if (Math.hypot(y.vx, y.vz) > .8) { y.ang = giro(y.ang ?? c.ang, Math.atan2(y.vx, y.vz), Math.min(1, 13 * dt)); c.ang = y.ang; } else y.ang = c.ang;
    } else this.yo = null;
    if (this.carga >= 0) { if (!this.ataco() || this.fase !== 'juego') this.carga = -1; else if ((this.carga += dt * 1.25) > 1.12) this.btnTiroArriba(); }
    while (this.sucesos.length && this.sucesos[0][1] <= this.rl + .02) { const [, , e, ...x] = this.sucesos.shift(); this.aviso(e, ...x.map(v => this.traduce(v))); }
    if (this.fase === 'fin' && !this.acabado) { this.acabado = true; this.aviso('fin'); }
  }
  traduce(v) { return Array.isArray(v) ? v.map(x => this.traduce(x)) : v && typeof v === 'object' ? v.j !== undefined ? this.js[v.j ^ 4] : { x: -v.b[0], y: v.b[1], z: -v.b[2], vx: -v.b[3], vz: -v.b[4] } : v === null ? undefined : v; }
}

class Directo {
  // o: { abre, sala, jefe, est, empieza(est | null), cambia() }
  constructor(o) {
    Object.assign(this, o); this.listo = false; this.rival = null; this.M = null; this.serie = Math.random().toString(36).slice(2, 8); this.n = 0; this.nS = 0; this.suc = []; this.uId = 0; this.acum = 0; this.oido = 0; this.dentro = false; this.espera = false; this.cola = 0; this.sitio = null;
    this.canal = this.abre('cano-' + this.sala, m => { try { this.oye(m); } catch (e) { console.warn(e); } }, si => { this.dentro = si; this.cambia(); });
    this.lat = setInterval(() => this.late(), 1000);
  }
  manda(m) { this.canal.manda(m); }
  late() {
    const hay = !!this.rival && performance.now() - this.rival.t < 4000; if (this.hay !== hay) { this.hay = hay; if (!hay && !this.jefe) this.cola = 0; this.cambia(); }
    if (this.jefe && !this.M && this.sitio && !(this.listo && hay && this.rival.listo)) { this.suelta(); this.cambia(); }
    if (!this.M || this.pide) this.manda({ t: 'l', j: this.jefe ? 1 : 0, listo: this.listo, est: this.est || null, q: this.jefe ? this.cola : 0 }); this.pide = false;
  }
  oye(m) {
    if (!m || typeof m !== 'object') return;
    if (m.t === 'l' && !!m.j !== this.jefe) {
      const antes = this.rival; this.rival = { t: performance.now(), listo: !!m.listo, est: m.est }; const q = !this.jefe && Number.isInteger(m.q) ? m.q : this.cola; if (!antes || antes.listo !== this.rival.listo || q !== this.cola) { this.cola = q; this.cambia(); }
      if (this.M && !this.jefe && m.listo) this.pide = true; // el jefe ha vuelto a entrar: se le dice por dónde íbamos
      if (this.jefe && !this.M && this.listo && m.listo && this.cabe()) { const e = estVale(m.est), mia = estVale(this.est); this.empieza(e && (!mia || e.dura > mia.dura) ? e : mia); }
    } else if (m.t === 's' && !this.jefe) { if (!this.M && this.listo) this.empieza(null); this.oido = performance.now(); if (this.M) this.M.recibe(m); }
    else if (m.t === 'i' && this.jefe && this.M) {
      this.oido = performance.now(); const M = this.M, q = M.mandos[1], num = v => Number.isFinite(v) ? lim(v, -1, 1) : 0; if (m.n > (this.nI || 0) || m.s !== this.sI) { this.nI = m.n; if (m.s !== this.sI) { this.sI = m.s; this.uId = 0; } } else return;
      for (const [id, k, x, z, c] of m.b || []) if (id > this.uId) { this.uId = id; q.in = { x: num(x), z: num(z) }; if (k === 'p') M.btnPase(1); else if (k === 'r') M.btnTruco(1); else if (k === 'h') M.btnHab(1); else if (k === 'a') M.btnTiroAbajo(1); else if (k === 't' && M.ataco(1)) { q.carga = lim(+c || 0, 0, 1.12); M.btnTiroArriba(1); } }
      q.in = { x: num(m.x), z: num(m.z) };
    }
  }
  // Con el directo lleno, el partido espera su turno. El jefe hace la cola y se lo cuenta al otro móvil.
  cabe() { if (!this.turno) return true; this.sitio ||= this.turno(c => { this.tengo = !c; if (this.cola !== c) { this.cola = c; this.cambia(); this.late(); } }); return !!this.tengo; }
  suelta() { this.sitio?.(); this.sitio = null; this.tengo = false; this.cola = 0; }
  // El jefe apunta lo que pasa para que el otro móvil lo cuente igual.
  suceso(e, a) { if (!this.jefe || CALLADOS.includes(e)) return; const M = this.M, cod = v => v === undefined ? null : Array.isArray(v) ? v.map(cod) : v && typeof v === 'object' ? v === M.b || v.i === undefined ? { b: [v.x, v.y, v.z, v.vx, v.vz].map(c2) } : { j: M.js.indexOf(v) } : v; this.suc.push([++this.nS, c2(M.reloj || 0), e, ...a.map(cod)]); if (this.suc.length > 14) this.suc.shift(); }
  arranca(M) { this.M = M; this.oido = performance.now() + 3000; this.acum = 1; this.acaba = 0; }
  tic(dt) {
    const M = this.M; if (!M) return; const corta = performance.now() - this.oido > 2500 && M.fase !== 'fin'; if (corta !== this.espera) { this.espera = corta; this.cambia(); }
    this.acum += dt; if (M.fase !== 'fin' && (this.gua = (this.gua || 0) + dt) > 1) { this.gua = 0; this.est = this.estado(); this.guarda(this.est); }
    // Acabado el partido ya no gasta: el jefe repite el final de vez en cuando, por si el otro móvil no lo oyó.
    if (this.jefe) { if (this.acum < (this.acaba > .5 ? 1 : .1)) return; if (M.fase === 'fin') { this.suelta(); if ((this.acaba += this.acum) > 25) return; } this.acum = 0; this.manda({ t: 's', k: this.serie, n: ++this.n, ...fotoDe(M), e: this.suc.filter(s => s[1] > (M.reloj || 0) - .7) }); }
    else if (M.fase !== 'fin') { const { x, z } = M.in, mu = Math.hypot(x - (this.ux || 0), z - (this.uz || 0)) > .08; if (!(M.prisa || this.acum > .25 || mu && this.acum > .09)) return; this.acum = 0; M.prisa = false; this.ux = x; this.uz = z; this.manda({ t: 'i', s: this.serie, n: ++this.n, x: c2(-x), z: c2(-z), b: M.pulsadas }); }
  }
  // Marcador y tiempo, siempre vistos desde el equipo A, para seguir si se corta.
  estado() { const M = this.M, g = l => this.jefe ? [...l] : girado(l); return { goles: g(M.goles), tantos: g(M.tantos), flow: g(M.flow), pts: g(M.pts), pod: g(M.pod), t: M.t, dura: M.dura, oro: !!M.oro, seg: !!M.seg }; }
  cierra() { this.suelta(); clearInterval(this.lat); this.canal.cierra(); this.M = null; }
}
const estVale = e => { try { const p = (l, a, b) => Array.isArray(l) && l.length === 2 && l.every(v => Number.isFinite(v) && v >= a && v <= b); return e && p(e.goles, 0, 5) && p(e.flow, 0, 100) && p(e.pts, 0, 1e6) && p(e.pod, 0, 2) && e.t >= 0 && e.t <= 150 && e.dura >= 0 && Array.isArray(e.tantos) && e.tantos.length === 2 && e.tantos.every(l => Array.isArray(l) && l.length === 4 && l.every(n => Number.isInteger(n) && n >= 0 && n < 6)) && Math.max(...e.goles) < 5 ? e : null; } catch (x) { return null; } };
if (typeof module !== 'undefined') module.exports = { PartidoEspejo, Directo };
