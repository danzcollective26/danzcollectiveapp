// Letra pequeña: lo que hace que el pueblo esté vivo. Nada de aquí cambia las reglas ni alarga los turnos.
'use strict';
const alAzar = L => L[Math.floor(Math.random() * L.length)], CALMO = matchMedia('(prefers-reduced-motion: reduce)').matches;
const bolsas = {}; // saca sin repetir hasta agotar la lista
const saca = (k, L) => { const b = bolsas[k]?.length ? bolsas[k] : bolsas[k] = L.map((_, i) => i).sort(() => Math.random() - .5); return L[b.pop()]; };

// ---------- objetos de los gags ----------
const COSAS = {
  tomate: b => b.add(sph(.2, 12, 9), '#e2382b', 0, 0, 0, 0, 0, 0, 1, .85, 1).add(new T3.ConeGeometry(.12, .12, 5), '#3f9a4a', 0, .18, 0),
  mancha: b => { b.add(sph(.2, 12, 8), '#e2382b', 0, 0, 0, 0, 0, 0, 1, 1, .3); for (let k = 0; k < 6; k++) b.add(sph(.08, 8, 6), '#e2382b', Math.sin(k * 1.05) * .2, Math.cos(k * 1.05) * .2, 0, 0, 0, 0, 1, 1, .4); b.add(sph(.05, 6, 5), '#ffd98a', .06, .05, .06).add(sph(.04, 6, 5), '#ffd98a', -.07, -.04, .06); },
  tarta: b => b.add(cyl(.42, .16, .36), '#d9a05b', 0, 0, 0, Math.PI / 2).add(sph(.38, 14, 10), '#fffaf0', 0, 0, .1, 0, 0, 0, 1, 1, .45).add(sph(.09, 8, 6), '#e2382b', 0, 0, .28),
  nata: b => { b.add(sph(.36, 14, 10), '#fffaf0', 0, 0, 0, 0, 0, 0, 1.05, .85, .5); for (const [x, y, r] of [[-.25, -.2, .13], [.2, -.27, .15], [0, .22, .14]]) b.add(sph(r, 8, 6), '#fffaf0', x, y, .04); b.add(sph(.08, 8, 6), '#e2382b', 0, .05, .2); },
  yunque: b => b.add(rbox(1.1, .34, .5, .08), '#4b5563', 0, .72, 0).add(new T3.ConeGeometry(.2, .55, 10), '#4b5563', .75, .74, 0, 0, 0, -Math.PI / 2).add(rbox(.5, .34, .4, .05), '#3b4452', 0, .42, 0).add(rbox(.9, .24, .55, .08), '#4b5563', 0, .14, 0),
  nube: b => { for (let j = 0; j < 4; j++) b.add(sph(.36 - Math.abs(j - 1.5) * .07, 12, 9), '#7d8ba3', (j - 1.5) * .34, (j % 2) * .12, 0); },
  pez: b => ROTULO[2](b),
  paloma: b => { b.add(sph(.2, 12, 9), '#a9b4c6', 0, .2, 0, 0, 0, 0, .85, .85, 1.25).add(sph(.12, 10, 8), '#7f8ca3', 0, .42, .2).add(new T3.ConeGeometry(.04, .12, 6), '#ffb01f', 0, .41, .36, Math.PI / 2).add(rbox(.16, .05, .26, .02), '#7f8ca3', 0, .22, -.3); for (const s of [-1, 1]) b.add(sph(.035, 6, 5), '#fff', s * .08, .46, .28).add(sph(.02, 6, 5), INK, s * .085, .46, .31); },
  ala: b => b.add(sph(.17, 10, 8), '#7f8ca3', .13, 0, 0, 0, 0, 0, 1, .22, .8),
  gato: b => { b.add(sph(.3, 14, 10), '#2f2a3a', 0, .34, 0, 0, 0, 0, .8, .8, 1.35).add(sph(.24, 14, 10), '#2f2a3a', 0, .62, .4).add(sph(.035, 6, 5), '#ff9fb5', 0, .6, .64); for (const s of [-1, 1]) { b.add(new T3.ConeGeometry(.08, .18, 6), '#2f2a3a', s * .13, .86, .38).add(sph(.07, 8, 6), '#e8ff7a', s * .1, .66, .58).add(sph(.03, 6, 5), INK, s * .1, .66, .65); for (const z of [-.25, .25]) b.add(cyl(.06, .26), '#fff', s * .14, .1, z); } },
  cola: b => { for (let k = 0; k < 6; k++) b.add(sph(.07, 8, 6), k > 4 ? '#fff' : '#2f2a3a', 0, k * .1, -Math.sin(k * .5) * .1); },
  avion: b => b.add(sph(.5, 14, 10), '#e2382b', 0, 0, 0, 0, 0, 0, 1.7, .8, .8).add(rbox(.5, .1, 3, .05), CREMA, .1, .35, 0).add(rbox(.5, .1, 3, .05), CREMA, .1, -.3, 0).add(prism([[-.2, 0], [.2, 0], [-.15, .55]], .08, .04), '#ffc93c', -.75, .1, 0).add(sph(.2, 10, 8), '#f7cfa4', -.05, .52, 0).add(sph(.21, 10, 8), '#5a2f1c', -.07, .57, 0, 0, 0, 0, 1, .8, 1),
  helice: b => b.add(rbox(.08, 1.3, .16, .03), INK).add(sph(.12, 8, 6), '#ffc93c'),
  ovni: b => { b.add(sph(1.1, 20, 12), '#9fb0c4', 0, 0, 0, 0, 0, 0, 1, .28, 1).add(dome(.55), '#8df0c0', 0, .18, 0).add(sph(.2, 10, 8), '#58b84f', 0, .42, 0); for (let k = 0; k < 8; k++) b.add(sph(.1, 8, 6), k % 2 ? '#ffc93c' : '#ff5f8f', Math.sin(k * .785) * .95, -.02, Math.cos(k * .785) * .95); },
  pato: b => { b.add(sph(.62), '#ffd62e', 0, .5, 0, 0, 0, 0, 1.15, .85, 1).add(sph(.4), '#ffd62e', .35, 1.15, 0).add(sph(.17), '#ff8a2a', .78, 1.1, 0, 0, 0, 0, 1.2, .45, 1.1).add(sph(.25), '#ffd62e', -.65, .75, 0, 0, 0, .7, 1.1, .6, .8); for (const s of [-1, 1]) b.add(sph(.075, 8, 6), INK, .6, 1.3, s * .2).add(sph(.3), '#f5b91e', -.05, .55, s * .52, 0, 0, 0, 1.2, .7, .4); },
  piano: b => { b.add(rbox(1.7, 1.15, .7, .06), '#2f2440', 0, .75, 0).add(rbox(1.7, .16, .5, .04), '#3d2f55', 0, .62, .5).add(rbox(1.5, .08, .36, .02), '#fff', 0, .72, .52); for (let k = 0; k < 9; k++) b.add(rbox(.07, .07, .2, .01), INK, -.64 + k * .16, .78, .44); for (const s of [-1, 1]) b.add(rbox(.14, .55, .14, .03), '#2f2440', s * .7, .28, .6); },
  abeja: b => { b.add(sph(.13, 10, 8), '#ffc93c', 0, 0, 0, 0, 0, 0, 1.4, 1, 1).add(sph(.135, 10, 8), INK, 0, 0, 0, 0, 0, 0, .3, 1, 1).add(sph(.07, 6, 5), INK, .17, 0, 0); for (const s of [-1, 1]) b.add(sph(.1, 8, 6), '#fff', 0, .13, s * .08, s * .5, 0, 0, .7, 1, .25); },
  fantasma: b => { b.add(lathe([[0, .1], [.5, .05], [.56, .2], [.5, .7], [.46, 1.15], [.3, 1.42], [0, 1.5]]), '#f4f7ff'); for (let k = 0; k < 7; k++) b.add(sph(.15, 8, 6), '#f4f7ff', Math.sin(k * .8976) * .42, .08, Math.cos(k * .8976) * .42); for (const s of [-1, 1]) b.add(sph(.1), INK, s * .17, 1.12, .38, 0, 0, 0, 1, 1.4, .5).add(sph(.13), '#f4f7ff', s * .55, .75, .15, 0, 0, s * .6, 1, 1.7, 1); b.add(sph(.11), INK, 0, .86, .45, 0, 0, 0, 1, 1.3, .5); },
  caja: b => b.add(rbox(1.5, .8, 1.2, .08), '#ffc93c', 0, .4, 0).add(rbox(1.6, .14, 1.3, .05), '#e0a52c', 0, .78, 0)
};
// Sombreros: apoyados en y = 0, de unos 0,4 de radio
const GORROS = {
  corona: b => { b.add(cyl(.36, .2, .38), '#ffc93c', 0, .1, 0); for (let k = 0; k < 7; k++) { const a = k * .8976; b.add(new T3.ConeGeometry(.12, .26, 8), '#ffc93c', Math.sin(a) * .33, .3, Math.cos(a) * .33).add(sph(.055, 8, 6), k % 2 ? '#e2382b' : '#2f7fd0', Math.sin(a) * .34, .45, Math.cos(a) * .34); } },
  detective: b => b.add(sph(.42), '#9a6b3f', 0, .08, 0, 0, 0, 0, 1, .85, 1).add(rbox(.5, .06, .3, .03), '#7a5230', 0, .05, .44, .2).add(rbox(.5, .06, .3, .03), '#7a5230', 0, .05, -.44, -.2).add(sph(.07), '#7a5230', 0, .44, 0).add(sph(.2), '#7a5230', -.36, .2, 0, 0, 0, 0, .4, 1, 1).add(sph(.2), '#7a5230', .36, .2, 0, 0, 0, 0, .4, 1, 1),
  aureola: b => b.add(tor(.36, .06), '#ffe05a', 0, .42, 0, Math.PI / 2),
  pirata: b => { b.add(sph(.4), '#2b2430', 0, .1, 0, 0, 0, 0, 1, .8, 1).add(prism([[-.75, .1], [-.3, .5], [.3, .5], [.75, .1], [0, -.02]], .1, .06), '#2b2430', 0, .06, .3).add(sph(.12), '#fff', 0, .32, .42, 0, 0, 0, 1, 1, .5).add(rbox(.13, .08, .06, .02), '#fff', 0, .2, .44); for (const s of [-1, 1]) b.add(sph(.03, 6, 5), INK, s * .045, .33, .49); },
  preso: b => { for (let k = 0; k < 4; k++) b.add(cyl(.38, .12, .38), k % 2 ? '#fff' : '#2b2430', 0, .06 + k * .12, 0); },
  platano: b => { const q = new Build(); platano(q); b.p.push(...q.p.map((v, k) => k % 3 === 1 ? v * .75 - .02 : v * .75)); b.n.push(...q.n); b.c.push(...q.c); b.o.push(...q.o); },
  casco: b => b.add(sph(.43), '#ffd21f', 0, .06, 0, 0, 0, 0, 1, .9, 1.05).add(cyl(.55, .06), '#ffd21f', 0, .06, .06).add(rbox(.12, .1, .8, .04), '#f0b400', 0, .42, 0),
  fiesta: b => { b.add(new T3.ConeGeometry(.34, .8, 20), '#ff5f8f', 0, .4, 0).add(sph(.12), '#ffc93c', 0, .84, 0); for (let k = 0; k < 9; k++) { const a = k * 2.4, y = .12 + (k % 3) * .2, q = .34 * (1 - y / .8); b.add(sph(.055, 6, 5), ['#fff', '#2f7fd0', '#ffc93c'][k % 3], Math.sin(a) * q, y, Math.cos(a) * q); } }
};
const PONE = { remedios: [1.3, -.08, .78], kiko: [.3, 0, .72], manolo: [.98, .04, .95], lola: [1, .16, .72], paca: [.86, -.1, .78], nico: [.93, .06, .6], dolores: [.83, .02, .72], bartolo: [.96, -.04, 1] }; // altura, fondo y tamaño en cada cabeza
function ponGorro(J, k) { const b = new Build(); GORROS[k](b); const m = solid(b.geo()), [y, z, e] = J.D?.gorro || PONE[J.ch]; m.position.set(0, y, z); m.scale.setScalar(e); m.traverse(o => o.frustumCulled = false); if (J.gorro) m.position.sub(J.gorro.userData.b); (J.cresta || J.gorro || J.head).add(m); }
const moldes = {}, cosa = k => { let g = moldes[k]; if (!g) { const b = new Build(); COSAS[k](b); g = moldes[k] = b.geo(); } return solid(g); };

// ---------- partículas: una sola malla para confeti, polvo, gotas y estrellas ----------
class Chispas {
  constructor(S) { this.L = []; this.m = new T3.InstancedMesh(new T3.IcosahedronGeometry(1, 0), new T3.MeshBasicMaterial(), 140); this.m.frustumCulled = false; this.o = new T3.Object3D(); const c = new T3.Color('#fff'); for (let i = 0; i < 140; i++) this.m.setColorAt(i, c); this.m.count = 0; S.add(this.m); }
  echa(p, { n = 10, col = ['#fff'], v = 2, up = 3, g = 9, vida = .8, r = .08, ancho = .2 } = {}) { for (let k = 0; k < n && this.L.length < 140; k++) { const a = Math.random() * 6.28, f = v * (.4 + Math.random() * .6); this.L.push({ p: p.clone().add(new T3.Vector3((Math.random() - .5) * ancho, (Math.random() - .5) * ancho, (Math.random() - .5) * ancho)), v: new T3.Vector3(Math.sin(a) * f, up * (.5 + Math.random() * .6), Math.cos(a) * f), g, t: 0, vida: vida * (.7 + Math.random() * .5), r, c: new T3.Color(alAzar(col)), a }); } }
  vive(dt) { this.L = this.L.filter(q => (q.t += dt) < q.vida); this.L.forEach((q, i) => { q.v.y -= q.g * dt; q.p.addScaledVector(q.v, dt); this.o.position.copy(q.p); this.o.rotation.set(q.a + q.t * 7, q.t * 5, 0); this.o.scale.setScalar(q.r * Math.min(1, (1 - q.t / q.vida) * 2.5)); this.o.updateMatrix(); this.m.setMatrixAt(i, this.o.matrix); this.m.setColorAt(i, q.c); }); this.m.count = this.L.length; this.m.instanceMatrix.needsUpdate = this.m.instanceColor.needsUpdate = true; }
}
const CONFETI = ['#e2382b', '#ffc93c', '#2f7fd0', '#58b84f', '#ff5f8f', '#fff'], POLVO = ['#fff3da', '#e9d3a4'];

Object.assign(Escena.prototype, {
  // Quien se arruina flota sobre el pueblo con la gorra de su color y baja a dar sustos
  muere(p) { if (this.F[p]) return; const g = this.F[p] = new T3.Group(), b = new Build().add(sph(.4), Motor.CHARS[this.G.P[p].ch].color, 0, 1.38, 0, 0, 0, 0, 1, .62, 1).add(cyl(.33, .06), Motor.CHARS[this.G.P[p].ch].color, 0, 1.38, .3); g.add(cosa('fantasma'), solid(b.geo())); this.S.add(g); this.P[p].root.visible = false; },
  revive(p) { if (this.F[p]) this.S.remove(this.F[p]); this.F[p] = null; this.P[p].root.visible = true; this.situar(p); },
  aparece(p, t) { const g = this.F[p]; if (!g) return Promise.resolve(); const o = g.position.clone(), a = Math.atan2(t.x, t.z), d = en(a + .1, 13, .5); g.userData.ocupado = true; return this.anim(.7, k => { g.position.lerpVectors(o, d, k * k); g.position.y += Math.sin(k * Math.PI) * 2; g.rotation.y = a; g.scale.setScalar(1 + Math.sin(k * Math.PI) * .4); if (k === 1) { this.polvo(d, 8); setTimeout(() => g.userData.ocupado = false, 1500); } }); },
  poblar() {
    const S = this.S; this.ch = new Chispas(S); this.tmp = []; this.ocio = 0; this.reloj = 0; this.temblor = 0;
    this.palomas = [.7, 7.6, 13.4].map(k => { const g = new T3.Group(), alas = [-1, 1].map(s => { const w = cosa('ala'), h = new T3.Group(); h.position.set(s * .12, .28, 0); h.scale.x = s; h.add(w); g.add(h); return h; }); g.add(cosa('paloma')); g.userData = { a: ang(k), alas, f: Math.random() * 6, vuela: false }; g.position.copy(en(ang(k), 13.35, .06)); g.rotation.y = ang(k) + 1; S.add(g); return g; });
    const G = this.gato = new T3.Group(); G.add(cosa('gato')); const c = this.cola = cosa('cola'); c.position.set(0, .42, -.36); G.add(c); G.userData = { a: ang(3.5), v: 1, t: 4, anda: true }; S.add(G);
    const A = this.avion = new T3.Group(), h = this.helice = cosa('helice'); h.position.x = .92; A.add(cosa('avion'), h);
    const cv = this.lona = document.createElement('canvas'); cv.width = 1024; cv.height = 128; this.lonaT = new T3.CanvasTexture(cv); const b = this.banda = new T3.Mesh(new T3.PlaneGeometry(9, 1.12, 18, 1), new T3.MeshBasicMaterial({ map: this.lonaT, side: T3.DoubleSide })); b.position.x = -6.1; A.add(b); A.visible = false; S.add(A); this.avionT = 6;
  },
  pancarta(t) { const x = this.lona.getContext('2d'); x.fillStyle = '#fffbe9'; x.fillRect(0, 0, 1024, 128); x.strokeStyle = INK; x.lineWidth = 12; x.strokeRect(4, 4, 1016, 120); x.fillStyle = '#e2382b'; x.font = '74px "Titan One",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(t, 512, 70, 970); this.lonaT.needsUpdate = true; },
  vuelo(t) { if (this.avion.visible) return; this.pancarta(t); this.avion.visible = true; this.avionA = -1; },
  cabeza(J) { J.root.updateMatrixWorld(true); return J.head.localToWorld(new T3.Vector3(0, .5, 0)); },
  bote(J, k = -.3) { J.sv = (J.sv || 0) + k * 14; },
  botaTienda(i, k = 1) { const u = this.T[i]?.userData; if (u) u.sv = (u.sv || 0) - k * 1.6; },
  gesto(J, g) { J.gesto = g; J.gT = 0; },
  polvo(p, n = 5) { this.ch.echa(p, { n, col: POLVO, v: 1.1, up: 1.2, g: 2.5, vida: .5, r: .11 }); },
  confeti(p, n = 36) { this.ch.echa(p, { n, col: CONFETI, v: 3, up: 7, g: 8, vida: 1.7, r: .1, ancho: .6 }); },
  tira(m, padre = this.S) { padre.add(m); this.tmp.push(m); return m; },
  recoge() { this.tmp?.forEach(m => m.parent?.remove(m)); if (this.tmp) this.tmp = []; for (const J of [...this.act, ...this.P]) J.plano = 0; },
  tiembla(k) { if (!CALMO) this.temblor = Math.max(this.temblor, k); },
  // El que pierde se lleva lo suyo mientras vuelan las monedas. `suena` avisa del golpe.
  async castigo(J, tipo, suena) {
    const cab = this.cabeza(J), cam = this.C.position.clone(), fr = cab.clone().lerp(cam, .035), lado = new T3.Vector3().crossVectors(new T3.Vector3(0, 1, 0), cam.clone().sub(cab).normalize());
    const pega = (k, x, y, z, s) => { const m = this.tira(cosa(k), J.head); m.position.set(x, y, z); m.scale.setScalar(s); return m; };
    if (tipo === 'tomate') for (let k = 0; k < 4; k++) {
      const m = this.tira(cosa('tomate')), o = cab.clone().lerp(cam, .5).addScaledVector(lado, (k % 2 ? 2.4 : -2.4)).setY(cab.y - 1.4), d = fr.clone().addScaledVector(lado, (k - 1.5) * .16); m.visible = false;
      new Promise(r => setTimeout(r, k * 190)).then(() => { m.visible = true; return this.anim(.3, u => { m.position.lerpVectors(o, d, u); m.position.y += Math.sin(u * Math.PI) * .7; m.rotation.set(u * 9, u * 6, 0); }); }).then(() => { if (!m.parent) return; m.visible = false; suena?.('plof'); this.bote(J, -.14); this.ch.echa(d, { n: 7, col: ['#e2382b', '#ff7a5c'], v: 1.8, up: 2, vida: .5, r: .06 }); pega('mancha', (k - 1.5) * .2, .42 + (k % 2) * .3, .58 - Math.abs(k - 1.5) * .07, .75); });
    }
    if (['yunque', 'pato', 'piano'].includes(tipo)) { const m = this.tira(cosa(tipo)), top = cab.clone().setY(cab.y + .3); m.rotation.y = J.root.rotation.y; await this.anim(.4, u => { m.position.copy(top); m.position.y += (1 - u * u) * 7; }); if (!m.parent) return; suena?.({ pato: 'cuac', piano: 'acorde' }[tipo] || 'clonc'); this.tiembla(.3); J.plano = .85; this.ch.echa(top, { n: 14, col: ['#ffc93c', '#fff'], v: 3, up: 3, vida: .7, r: .1 }); await this.anim(.75, () => { m.position.y = this.cabeza(J).y + .12; }); const y = m.position.y; await this.anim(.35, u => { m.position.y = y + Math.sin(u * 2) * .8; m.position.addScaledVector(lado, .05); m.rotation.z = u * 2; m.scale.setScalar(1 - u * .98); }); m.visible = false; }
    if (tipo === 'tarta') { const m = this.tira(cosa('tarta')), o = cab.clone().lerp(cam, .5).addScaledVector(lado, 1.6); m.lookAt(cab); await this.anim(.34, u => { m.position.lerpVectors(o, fr, u); m.position.y += Math.sin(u * Math.PI) * .5; m.lookAt(cam); }); if (!m.parent) return; m.visible = false; suena?.('plof'); this.bote(J, -.3); this.ch.echa(fr, { n: 14, col: ['#fffaf0'], v: 2.2, up: 2.2, vida: .6, r: .08 }); const n = pega('nata', 0, .46, .56, 1.15); await this.anim(1.3, u => { n.position.y = .46 - u * u * .22; }); }
    if (tipo === 'nube') { const m = this.tira(cosa('nube')), y = cab.y + 1; m.rotation.y = J.root.rotation.y; suena?.('trueno'); await this.anim(2.1, u => { m.scale.setScalar(Math.min(1, u * 9, (1 - u) * 9 + .01)); m.position.copy(cab).setY(y + Math.sin(u * 14) * .04); if (Math.random() < .8 && u < .9 && m.parent) this.ch.echa(m.position.clone().setY(y - .2), { n: 1, col: ['#4aa8f0', '#8fd0ff'], v: .05, up: -1.5, g: 9, vida: .45, r: .06, ancho: 1 }); }); m.visible = false; }
    if (tipo === 'abejas') { suena?.('zumba'); const L = Array.from({ length: 7 }, () => this.tira(cosa('abeja'))); J.animo = 'susto'; await this.anim(2, u => { L.forEach((m, k) => { const a = u * (9 + k % 3 * 2) + k * .9, d = .62 + (k % 3) * .16 + Math.max(0, u - .8) * 14; m.position.set(cab.x + Math.sin(a) * d, cab.y + Math.sin(a * 1.7 + k) * .4, cab.z + Math.cos(a) * d); m.rotation.y = a; }); }); L.forEach(m => m.visible = false); }
    if (tipo === 'pez') { const m = this.tira(cosa('pez')); m.scale.setScalar(.85); let d = 0; await this.anim(1, u => { const w = Math.sin(u * Math.PI * 3), n = Math.floor(u * 3 + .5); m.position.copy(fr).addScaledVector(lado, w * 1.15); m.position.y -= .5; m.rotation.set(0, J.root.rotation.y, w * .7); if (n > d && m.parent) { d = n; suena?.('zas'); this.bote(J, -.12); J.head.rotation.y = w > 0 ? .9 : -.9; this.ch.echa(cab, { n: 5, col: ['#ffc93c', '#cfe9f7'], v: 2, up: 2, vida: .45, r: .07 }); } }); m.visible = false; }
  },
  // Reacciones al tocar cosas con el dedo
  que(x, y) {
    let b = null, m = 58; const P = new T3.Vector3(), ve = (v, r, k) => { P.copy(v).project(this.C); if (P.z > 1) return; const d = Math.hypot((P.x + 1) / 2 * this.sw - x, (1 - P.y) / 2 * this.sh - y) / r; if (d < m) { m = d; b = k; } };
    if (this.G) { if (this.duelos != null) this.act.forEach((J, p) => J.root.visible && ve(this.cabeza(J).setY(1.3), 1.7, { p, J })); else this.P.forEach((J, p) => J.root.visible && ve(this.cabeza(J).setY(1), 1, { p, J })); }
    ve(this.poli.root.position.clone().setY(1), 1, { poli: 1 }); ve(this.gato.position.clone().setY(.4), .8, { gato: 1 }); this.palomas.forEach(q => ve(q.position, .6, { paloma: q })); this.T.forEach((t, i) => t && Math.cos(ang(i) - this.v.a) > .8 && ve(t.position.clone().setY(1.8), 1.1, { i })); return b;
  },
  espanta(q, a) { const u = q.userData; if (u.vuela) return; u.vuela = true; const o = q.position.clone(), d = en(a, 13.35, .06); this.ch.echa(o, { n: 4, col: ['#a9b4c6', '#fff'], v: 1, up: 2, g: 3, vida: .9, r: .06 }); q.rotation.y = a + 2.4; this.anim(1.5, k => { const z = u.a + (a - u.a) * k; q.position.copy(en(z, 13.35, .06 + Math.sin(k * Math.PI) * 3.4)); if (k === 1) { u.a = a; u.vuela = false; } }); },
  abduce() { // un ovni se lleva al gato y lo devuelve
    if (this.ovni) return; const o = this.ovni = cosa('ovni'), g = this.gato, p = g.position.clone(), rayo = new T3.Mesh(new T3.ConeGeometry(.9, 3.4, 20, 1, true), new T3.MeshBasicMaterial({ color: '#b8ffd9', transparent: true, opacity: .4, side: T3.DoubleSide, depthWrite: false })); rayo.position.y = -1.7; o.add(rayo); this.S.add(o); g.userData.v = 0; g.userData.fuera = true;
    this.anim(5.2, k => { const T = k * 5.2, e = T < 1 ? 1 - T : T > 4.4 ? (T - 4.4) / .8 : 0; o.position.copy(p).setY(3.5 + e * e * 9); o.rotation.y = T * 3; rayo.visible = T > 1 && T < 3.9; const s = T < 1 ? 0 : T < 2.2 ? (T - 1) / 1.2 : T < 2.9 ? 1 : Math.max(0, 1 - (T - 2.9)); g.position.y = p.y + s * 3; g.rotation.y += s * .25; g.scale.setScalar(1 - s * .75); if (k === 1) { this.S.remove(o); this.ovni = null; g.scale.setScalar(1); g.userData.fuera = false; g.userData.t = 3; this.polvo(p, 8); } });
  },
  podio(R) { // foto final: quien gana, sobre una caja; el resto, alrededor
    const c = this.tira(cosa('caja')); c.position.copy(en(0, 12.3, .1)); this.poli.root.position.copy(en(-.18, 13, .14)); this.poli.root.rotation.y = .3;
    R.forEach((p, k) => { const J = this.P[p], a = [0, -.095, .095, .172][k]; if (this.F[p]) { this.S.remove(this.F[p]); this.F[p] = null; } J.root.visible = true; J.root.position.copy(en(a, k ? 12.8 : 12.3, k ? .14 : .92)); J.root.rotation.y = a; J.animo = k ? alAzar(['triste', 'enfado', 'triste']) : 'feliz'; J.gesto = null; if (J.marca) J.marca.visible = false; });
    this.mirar('final'); this.fiesta = 4;
  },
  vivir(dt) {
    const t = this.t, G = this.G; this.ch.vive(dt); this.luz && (this.temblor *= Math.exp(-dt * 7));
    // tiendas: respiran, botan y su rótulo mira a quien juega
    const act = G && !this.demo ? this.P[G.turn]?.root.position : null;
    this.T.forEach((m, i) => { if (!m) return; const u = m.userData, r = u.rot; u.sv = (u.sv || 0) + (-160 * (u.sq || 0) - 9 * (u.sv || 0)) * dt; u.sq = Math.max(-.4, Math.min(.4, (u.sq || 0) + u.sv * dt)); const e = 1 + u.sq + Math.sin(t * 2 + i) * .008; m.scale.set(2 - e, e, 2 - e); if (!r) return; r.rotation.z = Math.sin(t * 1.6 + i * 1.7) * .06 + u.sq * 1.6; r.scale.y = 1 + Math.sin(t * 3.2 + i) * .025 - u.sq * .8;
      const o = u.ojos; if (o) { let d = Math.sin(t * .5 + i) * .8; if (act) { d = Math.atan2(act.x, act.z) - ang(i); d = Math.atan2(Math.sin(d), Math.cos(d)); } o.position.x = Math.max(-1, Math.min(1, d * 1.6)) * u.mx; o.scale.y = (t * .7 + i * 1.31) % 3 < .09 ? .12 : 1; } });
    this.F?.forEach((g, p) => { if (!g || g.userData.ocupado) return; const a = this.v.a - .16 + p * .09, d = en(a, 11.2, 3.4 + Math.sin(t * 1.8 + p) * .35); g.position.lerp(d, Math.min(1, dt * 2)); g.rotation.set(0, this.v.a + Math.sin(t + p) * .3, Math.sin(t * 2.2) * .1); g.visible = this.modo !== 'duelo' && this.modo !== 'cara'; });
    // palomas
    this.palomas.forEach(q => { const u = q.userData, f = (t + u.f) % 3; u.alas.forEach((w, k) => w.rotation.z = u.vuela ? (k ? -1 : 1) * -Math.sin(t * 38) * .9 : (k ? 1 : -1) * 1.1); if (!u.vuela) { q.rotation.x = f < 1 ? Math.abs(Math.sin(f * 9)) * .55 : 0; if (this.P.some(J => J.anda && J.root.position.distanceTo(q.position) < 1.5)) this.espanta(q, u.a + (Math.random() < .5 ? -1 : 1) * (.5 + Math.random() * .5)); } });
    // gato: pasea por el borde, se sienta y duerme
    const g = this.gato, u = g.userData; if (!u.fuera) { if ((u.t -= dt) < 0) { u.anda = !u.anda; u.t = 3 + Math.random() * 5; if (u.anda && Math.random() < .4) u.v *= -1; if (!u.v) u.v = 1; } if (!u.v) u.v = 1; if (u.anda) u.a += u.v * dt * .055; g.position.copy(en(u.a, 13.72, .02 + (u.anda ? Math.abs(Math.sin(t * 9)) * .05 : 0))); g.rotation.set(u.anda ? 0 : -.25, u.a + (u.anda ? u.v * Math.PI / 2 : .2), 0); } this.cola.rotation.z = Math.sin(t * (u.anda ? 5 : 1.8)) * .5;
    // avioneta con pancarta
    if (this.avion.visible) { const A = this.avion, menu = this.modo === 'menu', pasa = menu || ['sigue', 'tienda', 'poli'].includes(this.modo); if (pasa) this.avionA += dt * .27; const a = this.v.a + this.avionA * (menu ? 1 : .52); A.scale.setScalar(pasa ? menu ? .95 : .5 : .001); A.position.copy(en(a, menu ? 14 : 12, (menu ? 8.2 : 5.7) + Math.sin(t * 1.3) * .15)); A.rotation.set(Math.sin(t * 2) * .08, a, Math.sin(t * 1.3) * .06); this.helice.rotation.x = t * 40; const p = this.banda.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 1.4 + t * 7) * .16); p.needsUpdate = true; if (this.avionA > 1.25) A.visible = false; }
    // el poli se rasca, olfatea y duerme cuando nadie le mira
    const pj = this.poli; pj.root.rotation.x = G?.suceso === 'huelga' && !pj.anda ? -1.15 : 0; if (!pj.anda) { const f = (t + 2) % 9; pj.root.rotation.z = f < 1.2 ? Math.sin(f * 30) * .05 : 0; }
    // vecinos sin turno: un gesto de vez en cuando
    if ((this.reloj -= dt) < 0) { this.reloj = 1.8 + Math.random() * 2.4; const L = this.P.filter((J, p) => J.root.visible && !J.anda && !J.tic && !J.gesto && J.animo === 'normal' && (this.demo || p !== G.turn || this.ocio > 3.5) && this.modo !== 'cara' && !G.P[p].preso); if (L.length) this.gesto(alAzar(L), alAzar(['baila', 'bosteza', 'reloj', 'salta', 'saluda'])); }
    if (this.fiesta > 0) { this.fiesta -= dt; if (Math.random() < dt * 5) this.confeti(en((Math.random() - .5) * .3, 12.5, 2.5), 14); }
    if (this.ocio) { this.ocio += dt; const c = Math.cos(u.a - this.v.a); if (this.ocio > 5 && !this.visto && c > .985) { this.visto = true; this.abduce(); this.alAbducir?.(); } }
  }
});
