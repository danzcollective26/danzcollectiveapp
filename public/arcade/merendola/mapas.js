// Merendola Blindada: los tres escenarios.
'use strict';
// ---------- Terreno ----------
const HALF = 46, PLATE = 11;
let BUMPS = [], LLANO = false, ALTO = null;
function ground(x, z) {
  const r = Math.hypot(x, z); let h = 0;
  if (r < 24 && !LLANO) h += .45 * T3.MathUtils.clamp((PLATE + 1.2 - r) / 1.6, 0, 1);
  if (r > 12) { let s = 0; for (const b of BUMPS) s += b[2] * Math.exp(-((x - b[0]) ** 2 + (z - b[1]) ** 2) / (b[3] * b[3])); h += s * T3.MathUtils.smoothstep(r, 12, 19); }
  return ALTO ? h + ALTO(x, z) : h;
}

// ---------- Escenario ----------
const COL = [], LETTUCE = [], TREATS = [], BERRIES = [], MUEBLES = [];
// ¿Cabe algo de radio r en ese punto?
const cabe = (x, z, r) => !COL.some(c => { const dx = x - c.x, dz = z - c.z; if (c.hw === undefined) return Math.hypot(dx, dz) < c.r + r; return Math.hypot(Math.max(0, Math.abs(dx * c.c - dz * c.s) - c.hw), Math.max(0, Math.abs(dx * c.s + dz * c.c) - c.hd)) < r; });
const cC = (x, z, r, h) => COL.push({ x, z, r, h: ground(x, z) + h });
const cB = (x, z, w, d, a, h) => COL.push({ x, z, hw: w / 2, hd: d / 2, c: Math.cos(a), s: Math.sin(a), h: ground(x, z) + h, r: Math.hypot(w, d) / 2 });
// Coloca piezas con posición y giro propios
function placed(b, x, z, a, f) {
  const l = new Build(true); f(l); const g = l.geo(); g.rotateY(a); g.translate(x, ground(x, z) - .12, z);
  const o = g.attributes.on.array, c = Math.cos(a), s = Math.sin(a);
  for (let i = 0; i < o.length; i += 3) { const X = o[i], Z = o[i + 2]; o[i] = X * c + Z * s; o[i + 2] = -X * s + Z * c; }
  for (const [k, n] of [['p', 'position'], ['n', 'normal'], ['c', 'color'], ['o', 'on']]) for (const v of g.attributes[n].array) b[k].push(v);
}
const PROP = {
  carton(b, x, z, a, k) { const c = ['#2fb8a6', '#ff7aa2'][k]; placed(b, x, z, a, l => { l.add(rbox(4.2, 6, 4.2, .12), '#ffffff', 0, 3, 0).add(rbox(4.26, 2, 4.26, .1), c, 0, 1.5, 0).add(prism([[-2.05, 0], [2.05, 0], [0, 1.9]], 4, .06), c, 0, 6, 0).add(rbox(.24, 1, 4.1, .06), '#ffffff', 0, 8.1, 0); for (const s of [-1, 1]) l.add(cyl(1, .1, 1, 24), '#ffe14a', 0, 4.1, s * 2.12, Math.PI / 2).add(sph(.12, 8, 6), INK, -.32, 4.3, s * 2.2).add(sph(.12, 8, 6), INK, .32, 4.3, s * 2.2).add(tor(.4, .07, Math.PI, 12), INK, 0, 4, s * 2.2, 0, 0, Math.PI); }); cB(x, z, 4.3, 4.3, a, 8); },
  mug(b, x, z, a, k) { const c = ['#f0433a', '#7a5bd8'][k]; placed(b, x, z, a, l => l.add(lathe([[0, 0], [2.5, 0], [2.8, .3], [2.8, 4.8], [2.65, 5], [2.4, 4.8], [2.4, 4.2], [0, 4.2]]), c).add(cyl(2.42, .1, 2.42, 28), '#6b3b1f', 0, 4.25, 0).add(tor(1.25, .36, Math.PI, 16), c, 2.7, 2.5, 0, 0, 0, -Math.PI / 2).add(cyl(2.84, .7, 2.84, 28), '#fff6df', 0, 2.4, 0)); cC(x, z, 2.95, 5); },
  melon(b, x, z, a) { const arc = r => { const p = []; for (let i = 0; i <= 18; i++) p.push([Math.cos(Math.PI * i / 18) * r, -Math.sin(Math.PI * i / 18) * r]); return p; }; placed(b, x, z, a, l => { l.add(prism(arc(4.6), 1.9), '#2f9e4c', 0, 4.6, 0).add(prism(arc(4.25), 2, .13), '#e9ffd0', 0, 4.63, 0).add(prism(arc(3.9), 2.1, .14), '#ff4d5e', 0, 4.68, 0); for (const s of [-1, 1]) for (const [u, v] of [[-2, 3.7], [0, 3.6], [2, 3.7], [-1, 2.6], [1, 2.6], [0, 1.7]]) l.add(sph(.17, 8, 6), INK, u, v, s * 1.2, 0, 0, 0, 1, 1.6, .5); }); cB(x, z, 8.2, 2.5, a, 4.4); },
  bocata(b, x, z, a) { placed(b, x, z, a, l => { l.add(rbox(11, 1.1, 3.4, .5), '#e0a04e', 0, .6, 0).add(rbox(10.6, .3, 3.8, .14), '#5fbf3f', 0, 1.2, 0).add(rbox(10.7, .32, 3.6, .14), '#ff8fa0', 0, 1.45, 0).add(rbox(10.2, .24, 3.7, .1), '#ffd23f', 0, 1.7, 0).add(rbox(11, 1.4, 3.4, .7), '#e8ad5a', 0, 2.4, 0); for (let i = -2; i < 3; i++) l.add(rbox(.3, .16, 2, .08), '#fbdc9c', i * 2, 3.08, 0, 0, .5, 0); }); cB(x, z, 11, 3.6, a, 3); },
  can(b, x, z, a, k) { const c = ['#ff7a1f', '#2bb673'][k]; placed(b, x, z, a, l => l.add(lathe([[0, 0], [1.7, 0], [2.1, .4], [2.1, 5.6], [1.75, 6.1], [1.65, 6], [0, 5.95]]), c).add(cyl(2.14, 1.6, 2.14, 28), '#ffffff', 0, 3, 0).add(cyl(1.8, .16, 1.8), '#c9d2dc', 0, 6.05, 0).add(tor(.4, .1), '#7d8796', 0, 6.2, .5, Math.PI / 2).add(tor(2.05, .1), '#c9d2dc', 0, .3, 0, Math.PI / 2)); cC(x, z, 2.2, 6.2); },
  cheese(b, x, z, a) { placed(b, x, z, a, l => { l.add(prism([[-3.4, -2.1], [3.4, -2.1], [3.4, 2.1]], 2.8, .15), '#ffcf3f', 0, 1.5, 0, -Math.PI / 2); for (const [u, v, r] of [[2.2, 1, .5], [.8, 2, .35], [3, 2.3, .3]]) l.add(sph(r, 12, 8), '#d99118', u, v, 2.2, 0, 0, 0, 1, 1, .3); }); cB(x, z, 6.8, 4.3, a, 2.9); },
  orange(b, x, z, a) { placed(b, x, z, a, l => l.add(sph(2.3, 24, 16), '#ff9a1f', 0, 2.15, 0).add(cyl(.12, .5, .12, 6), '#5b3420', 0, 4.5, 0).add(sph(.6, 10, 8), '#46b04a', .6, 4.6, 0, 0, 0, .3, 1.2, .2, .6)); cC(x, z, 2.2, 4.4); },
  cookies(b, x, z, a) { placed(b, x, z, a, l => { for (let i = 0; i < 4; i++) { const u = Math.sin(i * 2.4) * .25, v = Math.cos(i * 2) * .25; l.add(cyl(2.1, .62, 1.95, 22), i % 2 ? '#d1934f' : '#c07f3d', u, .42 + i * .7, v); for (let j = 0; j < 7; j++) l.add(sph(.2, 8, 6), '#5b3420', u + Math.sin(j * .9) * 1.9, .5 + i * .7, v + Math.cos(j * .9) * 1.9); } for (let j = 0; j < 6; j++) l.add(sph(.24, 8, 6), '#5b3420', Math.sin(j * 2.4) * (.4 + j * .22), 2.95, Math.cos(j * 2.4) * (.4 + j * .22)); }); cC(x, z, 2.2, 3); },
  jar(b, x, z, a) { placed(b, x, z, a, l => l.add(lathe([[0, 0], [2, 0], [2.3, .4], [2.3, 3.6], [1.9, 4.2], [0, 4.2]]), '#c2264a').add(cyl(2.05, .9, 2.05), '#ffffff', 0, 4.6, 0).add(cyl(2.08, .3, 2.08), '#f0433a', 0, 4.6, 0).add(rbox(2.4, 1.7, .3, .1), '#fff6df', 0, 2, 2.2).add(sph(.42, 10, 8), '#f0433a', 0, 1.95, 2.35, 0, 0, 0, 1, 1.15, .4)); cC(x, z, 2.35, 5); },
  salero(b, x, z, a, k) { placed(b, x, z, a, l => { l.add(lathe([[0, 0], [2, 0], [2.1, .3], [1.6, 4.4], [0, 4.4]]), '#f3f6fa').add(cyl(1.62, .9, 1.7), '#8d97a8', 0, 4.8, 0).add(dome(1.62), '#8d97a8', 0, 5.2, 0, 0, 0, 0, 1, .6, 1).add(rbox(1.5, 1.5, .2, .1), ['#3b3644', '#e5493a'][k], 0, 2.3, 1.9, -.1); for (let i = 0; i < 6; i++) l.add(sph(.14, 8, 6), INK, Math.sin(i) * .8, 6.02, Math.cos(i) * .8); }); cC(x, z, 2.15, 6); },
  tabla(b, x, z, a) { placed(b, x, z, a, l => { l.add(rbox(9.5, 1.3, 5.2, .4), '#c98f55', 0, .7, 0).add(rbox(2.4, 1.2, 1.5, .4), '#c98f55', 5.6, .7, 0); for (let i = 0; i < 5; i++) l.add(cyl(1.15, .5, 1.15, 22), '#e5493a', -3 + i * 1.3, 1.65, 0, 0, 0, .5).add(cyl(.9, .54, .9, 20), '#ff8a76', -3 + i * 1.3, 1.65, 0, 0, 0, .5); }); cB(x, z, 10, 5.2, a, 2.4); },
  rodillo(b, x, z, a) { placed(b, x, z, a, l => l.add(cyl(1.5, 7), '#d9a566', 0, 1.6, 0, 0, 0, PI / 2).add(cyl(.55, 11), '#a5652c', 0, 1.6, 0, 0, 0, PI / 2).add(sph(.75), '#a5652c', 5.4, 1.6, 0).add(sph(.75), '#a5652c', -5.4, 1.6, 0)); cB(x, z, 11.5, 2.9, a, 3); },
  bote(b, x, z, a, k) { placed(b, x, z, a, l => { l.add(cyl(2.3, 5), '#e8f1f4', 0, 2.6, 0).add(cyl(2.34, 3.4), ['#e9b85a', '#7a4b2c'][k], 0, 1.9, 0).add(cyl(2.45, .8), ['#5fb3e8', '#7fd6b8'][k], 0, 5.4, 0).add(rbox(2.4, 1.5, .3, .1), '#fff6df', 0, 2.4, 2.25); }); cC(x, z, 2.5, 5.8); },
  sarten(b, x, z, a) { placed(b, x, z, a, l => { l.add(lathe([[0, 0], [3.2, 0], [4, 1.5], [3.8, 1.6], [3.1, .4], [0, .4]]), '#3f3b48').add(sph(1.9), '#ffffff', -.4, .55, .3, 0, 0, 0, 1.2, .16, 1).add(sph(.8), '#ffc233', -.4, .8, .3, 0, 0, 0, 1, .7, 1); }); cC(x, z, 4, 1.7); },
  cubos(b, x, z, a, k) { placed(b, x, z, a, l => { const B = (c, x, y, z) => { l.add(rbox(3.6, 3, 3.6, .15), c, x, y, z); for (const u of [-.9, .9]) for (const v of [-.9, .9]) l.add(cyl(.55, .5), c, x + u, y + 1.7, z + v); }; B(['#e5493a', '#1f8fe0'][k], -1.9, 1.6, 0); B(['#ffc233', '#3cc45b'][k], 1.9, 1.6, 0); B(['#3cc45b', '#ffc233'][k], 0, 4.6, 0); }); cB(x, z, 7.5, 3.8, a, 6.3); },
  pelota(b, x, z, a) { placed(b, x, z, a, l => { l.add(sph(2.6, 24, 16), '#f7f5ee', 0, 2.5, 0); for (let i = 0; i < 3; i++) l.add(sph(2.63, 6, 16), ['#e5493a', '#1f8fe0', '#ffc233'][i], 0, 2.5, 0, 0, i * 2.09, 0, .42, 1, 1.002); }); cC(x, z, 2.5, 4.9); },
  dado(b, x, z, a) { placed(b, x, z, a, l => { l.add(rbox(4, 4, 4, .5), '#f7f5ee', 0, 2.1, 0); const D = (x, y, z, q) => l.add(sph(.42, 10, 8), INK, x, y, z, 0, 0, 0, ...q); for (const s of [-1, 1]) { D(0, 2.1, s * 2, [1, 1, .3]); for (const [u, v] of [[-1, -1], [1, 1], [0, 0]]) D(s * 2, 2.1 + u, v, [.3, 1, 1]); } for (const u of [-1, 1]) for (const v of [-1, 1]) D(u, 4.1, v, [1, .3, 1]); }); cB(x, z, 4, 4, a, 4.1); },
  libros(b, x, z, a) { placed(b, x, z, a, l => { [['#8a63d2', 0], ['#2fb8a6', .18], ['#e5493a', -.12]].forEach(([c, q], i) => l.add(rbox(7.6 - i * .6, 1.1, 5 - i * .3, .12), c, 0, .65 + i * 1.12, 0, 0, q, 0).add(rbox(7.4 - i * .6, .8, 4.9 - i * .3, .05), '#fbf4e2', .2, .65 + i * 1.12, .1, 0, q, 0)); }); cB(x, z, 7.8, 5.2, a, 3.5); },
  tren(b, x, z, a) { placed(b, x, z, a, l => { l.add(rbox(6.4, 1, 3, .2), '#3f3b48', 0, 1.1, 0).add(cyl(1.4, 4), '#1f8fe0', 1, 2.7, 0, 0, 0, PI / 2).add(rbox(2.4, 4, 3, .25), '#e5493a', -2, 3.4, 0).add(rbox(2.9, .4, 3.4, .15), '#ffc233', -2, 5.5, 0).add(cyl(.5, 1.6, .75), '#ffc233', 2.2, 4.6, 0).add(sph(.4), '#ffe27a', 3.1, 2.7, 0); for (const s of [-1, 1]) for (const u of [-2, 0, 2]) l.add(cyl(.95, .4), '#ffc233', u, .95, s * 1.6, PI / 2).add(cyl(.35, .5), '#e5493a', u, .95, s * 1.6, PI / 2); }); cB(x, z, 6.8, 3.8, a, 5.6); },
  peonza(b, x, z, a) { placed(b, x, z, a, l => l.add(lathe([[0, 0], [.3, .2], [2.6, 3], [2.4, 3.6], [.5, 4], [.35, 5.4], [0, 5.5]]), '#ff8fb8', 0, 0, 0, .12).add(tor(2.45, .22), '#ffc233', 0, 2.95, 0, PI / 2 + .12).add(tor(1.4, .18), '#1f8fe0', 0, 1.7, 0, PI / 2 + .12)); cC(x, z, 2.3, 4); }
};

// Pasillo en zigzag: tres carriles separados por muros. RUTA es la línea que los recorre
const RUTA = [[-30, -40], [-30, 37], [0, 37], [0, -37], [30, -37], [30, 40]], TRAMO = RUTA.slice(1).map((p, i) => Math.hypot(p[0] - RUTA[i][0], p[1] - RUTA[i][1])), LARGO = TRAMO.reduce((a, b) => a + b);
// La mitad de las misiones de pasillo se juegan al otro lado
let ESPEJO = 1; const espeja = s => { if (s !== ESPEJO) { ESPEJO = s; for (const p of [...RUTA, ...TORRES]) p[0] *= -1; } };
function enRuta(s) { s = T3.MathUtils.clamp(s, 0, LARGO); let i = 0; while (i < 4 && s > TRAMO[i]) s -= TRAMO[i++]; const [a, b] = [RUTA[i], RUTA[i + 1]], k = Math.min(1, s / TRAMO[i]); return { x: a[0] + (b[0] - a[0]) * k, z: a[1] + (b[1] - a[1]) * k, a: Math.atan2(b[0] - a[0], b[1] - a[1]), i }; }
// Avance de un punto sobre la ruta, sin saltar de carril
function avance(x, z, cerca) { let best = cerca, bd = 1e9; for (let s = Math.max(0, cerca - 26); s <= Math.min(LARGO, cerca + 26); s += 1.5) { const p = enRuta(s), d = (p.x - x) ** 2 + (p.z - z) ** 2; if (d < bd) { bd = d; best = s; } } return best; }
const TORRES = [[-43.5, -16], [-17.5, -3], [-43.5, 13], [-17.5, 25], [12.5, 24], [-12.5, 9], [12.5, -7], [-12.5, -23], [17.5, -23], [43.5, -9], [17.5, 7], [43.5, 23]];
const PLANES = {
  pasillo(b, E, k, extra) {
    const c = E.muro, T = E.bajos; const k1 = ESPEJO; for (const [x, z0] of [[-15 * k1, -40], [15 * k1, -22]]) for (let i = 0; i < 6; i++) { const z = z0 + i * 12.4; placed(b, x, z, 0, l => { l.add(rbox(2.4, 5, 12.2, .3), c[i % 2], 0, 2.5, 0); for (let j = -2; j < 3; j++) l.add(rbox(2.6, .35, 1.5, .12), c[2], 0, 1.3 + (j & 1) * 2.1, j * 2.4); }); cB(x, z, 2.5, 12.4, 0, 5); }
    [-30 * k1, 0, 30 * k1].forEach((x, i) => { [[-7, -25], [7, -16], [-7, -6], [7, 4], [-7, 14], [7, 23]].forEach(([u, z], j) => PROP[T[(i + j) % T.length]](b, x + (i === 1 ? -u : u), i === 1 ? -z : z, j * 1.3, j % 2)); if (extra) [[1, -11], [-1, 9]].forEach(([u, z], j) => PROP[T[(i + j + 2) % T.length]](b, x + u, i === 1 ? -z : z, j, j)); });
  },
  trinchera(b, E, k) { PLANES.pasillo(b, E, k, true); },
  campo(b, E) { const T = E.bajos; [[-40, -20], [40, 20], [-40, 20], [40, -20]].forEach(([x, z], i) => PROP[T[i % T.length]](b, x, z, i, i % 2)); for (const s of [-1, 1]) { const z = s * 43; placed(b, 0, z, 0, l => { for (const q of [-1, 1]) l.add(cyl(.7, 7), '#f7f5ee', q * 9.5, 3.5, 0).add(sph(1), TEAM[s < 0 ? 0 : 1], q * 9.5, 7.2, 0); l.add(cyl(.55, 19), '#f7f5ee', 0, 7, 0, 0, 0, PI / 2); for (let i = -4; i < 5; i++) l.add(cyl(.07, 7, .07, 5), '#ffffff', i * 2.1, 3.5, s * 2.4); for (let i = 1; i < 4; i++) l.add(cyl(.07, 19, .07, 5), '#ffffff', 0, i * 2, s * 2.4, 0, 0, PI / 2); }); for (const q of [-9.5, 9.5]) cC(q, z, .8, 7); } }
};

const cv2 = (f, n = 256) => { const c = document.createElement('canvas'); c.width = c.height = n; f(c.getContext('2d'), n); const t = new T3.CanvasTexture(c); t.wrapS = t.wrapT = T3.RepeatWrapping; t.anisotropy = 8; return t; };
const ESCENA = {
  picnic: { n: 'El picnic', sky: ['#dcebea', '#8cc3da'], bumps: [[-24, 8, 2.1, 8], [18, 22, 1.7, 8], [-34, -20, 1.6, 8], [4, 30, 1.2, 7]], rep: 12, hem: '#c9584d', muro: ['#e0a660', '#d2924c', '#f3d9a4'], bajos: ['can', 'mug', 'orange', 'cookies', 'jar'],
    map: [['carton', -17, 12, .3, 0], ['mug', -8, 21, 2.4, 0], ['melon', -23, -4, 1.2], ['bocata', 9, 30, .12], ['can', -30, 21, 0, 0], ['cheese', 20, 12, -.5], ['cookies', -14, -15, 0], ['jar', 30, 17, .4], ['orange', 1, 19, 0], ['can', 24, 28, 0, 1], ['melon', -38, 8, .1], ['bocata', -25, 34, -.5]],
    tex: (c, n) => { const h = n / 2; c.fillStyle = '#e6dcc3'; c.fillRect(0, 0, n, n); c.fillStyle = '#dccba3'; c.fillRect(0, 0, h, h); c.fillRect(h, h, h, h); c.fillStyle = '#d1b981'; c.fillRect(0, h, h, h); } },
  cocina: { n: 'La cocina', sky: ['#cfdcdc', '#a9bfc4'], bumps: [], rep: 10, hem: '#8a6a4c', muro: ['#d9e2dd', '#b9cbc6', '#c9584d'], bajos: ['bote', 'salero', 'can', 'jar', 'mug'],
    map: [['tabla', -19, 8, 1.57], ['bote', -19, 15.6, 0, 0], ['tabla', -19, 23, 1.57], ['salero', -19, 30.6, 0, 0], ['rodillo', 10, 27, .1], ['mug', 21, 14, 1, 1], ['sarten', 34, 27, 0], ['can', 36, 8, 0, 0], ['cheese', -33, -3, 1], ['jar', -36, 21, 0], ['orange', 1, 18, 0], ['carton', 23, 35, .2, 1]],
    tex: (c, n) => { c.fillStyle = '#8fa3a6'; c.fillRect(0, 0, n, n); for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { c.fillStyle = (i + j) % 2 ? '#c3ced0' : '#b1c0c2'; c.fillRect(i * n / 2 + 3, j * n / 2 + 3, n / 2 - 6, n / 2 - 6); } } },
  juguetes: { n: 'El cuarto de juguetes', sky: ['#d8d2e2', '#b9b2cc'], bumps: [[-22, 14, 1.3, 7], [14, 30, 1, 7], [-36, -12, 1.1, 8]], rep: 8, hem: '#6a5a8c', muro: ['#e5493a', '#1f8fe0', '#ffc233'], bajos: ['dado', 'pelota', 'peonza', 'can', 'dado'],
    map: [['cubos', -16, 13, .4, 0], ['pelota', 18, 14, 0], ['libros', 7, 27, .3], ['dado', -27, -3, .5], ['tren', -22, 28, -.4], ['peonza', 1, 19, 0], ['cubos', 31, 22, 1.2, 1], ['dado', -13, -16, .2], ['pelota', -38, 12, 0], ['libros', -5, 36, 1.4], ['peonza', 24, 35, 0], ['cubos', -36, 30, .8, 0]],
    tex: (c, n) => { c.fillStyle = '#8d9fb8'; c.fillRect(0, 0, n, n); c.fillStyle = '#7f91ab'; c.fillRect(0, 0, n / 2, n); c.fillStyle = '#a7b5c8'; for (let i = 0; i < 4; i++) { c.beginPath(); c.arc((i % 2 + .5) * n / 2, ((i / 2 | 0) + .5) * n / 2, n / 14, 0, 7); c.fill(); } } }
};
// Una hora del día para cada sitio: cielo, rebote del suelo, cuánta, sol, cuánto y desde dónde
const LUZ = {
  picnic: ['#ffffff', '#f3dcc0', .46, '#fff3df', .56, [-26, 46, -20]], cocina: ['#fff8ea', '#e2c79a', .56, '#ffe2b0', .52, [-20, 42, -30]], juguetes: ['#ffeadb', '#e2a68c', .5, '#ffcb94', .56, [-42, 32, -14]],
  estudio: ['#fff2df', '#cbaa8a', .5, '#ffdfae', .56, [-14, 46, -26]], club: ['#b9adff', '#ff8cc4', .5, '#ffe3f2', .5, [16, 48, -22]], furgoneta: ['#e6ecff', '#f2c6aa', .5, '#ffdcc4', .54, [40, 32, -18]]
};
const CENTRO = {
  picnic: b => { placed(b, 0, 0, 0, l => { l.add(cyl(3.3, 1.3, 3.3, 30), '#ffdca8', 0, .8, 0).add(cyl(3.36, .35, 3.36, 30), '#ff7aa2', 0, 1.5, 0).add(cyl(3.3, 1.2, 3.3, 30), '#ffdca8', 0, 2.2, 0).add(lathe([[0, 2.8], [3.42, 2.8], [3.4, 3.2], [3, 3.5], [0, 3.5]]), '#fff'); for (let i = 0; i < 8; i++) { const q = i * Math.PI / 4; l.add(sph(.42, 12, 8), '#fff', Math.sin(q) * 2.6, 3.6, Math.cos(q) * 2.6).add(sph(.32, 10, 8), '#f0433a', Math.sin(q) * 2.6, 4, Math.cos(q) * 2.6, 0, 0, 0, 1, 1.15, 1).add(sph(.4, 10, 8), '#fff', Math.sin(q + .39) * 3.2, 2.9, Math.cos(q + .39) * 3.2, 0, 0, 0, 1, 1.5, .7); } l.add(cyl(.18, 1.7, .18, 10), '#6fd0ff', 0, 4.3, 0).add(sph(.24, 10, 8), '#ffb020', 0, 5.4, 0, 0, 0, 0, 1, 1.7, 1); }); },
  cocina: b => placed(b, 0, 0, 0, l => { l.add(cyl(3.3, 3.6, 3.1, 30), '#c9584d', 0, 2.1, 0).add(tor(3.3, .2), '#e8ecef', 0, 3.9, 0, PI / 2).add(cyl(3.1, .3), '#e0a04e', 0, 3.75, 0); for (const s of [-1, 1]) l.add(tor(.8, .22, PI), '#3b3644', s * 3.3, 3, 0, 0, 0, s * -PI / 2); for (let i = 0; i < 9; i++) l.add(sph(.5, 10, 8), ['#e5493a', '#6cc93c', '#ffc233'][i % 3], Math.sin(i * 2.4) * (i % 4) * .7, 3.95, Math.cos(i * 2.4) * (i % 4) * .7); }),
  juguetes: b => placed(b, 0, 0, 0, l => { l.add(cyl(.5, 5.6), '#f7f5ee', 0, 2.9, 0).add(sph(.75), '#e5493a', 0, 6, 0); ['#e5493a', '#ff8a1f', '#ffc233', '#3cc45b', '#1f8fe0'].forEach((c, i) => l.add(tor(2.7 - i * .42, .62), c, 0, .8 + i * .95, 0, PI / 2)); })
};
// Fondo de cada sitio, siempre más pálido que la pelea
const FONDO = {
  picnic(W) {
  // Césped, margaritas y colinas
  const lawn = new T3.Mesh(new T3.CircleGeometry(260, 40), new T3.MeshBasicMaterial({ color: '#9dc57c' })); lawn.rotation.x = -Math.PI / 2; lawn.position.y = -.6; W.add(lawn);
  const o = new Build(true), R = i => { const q = Math.sin(i * 127.1) * 43758.5; return q - Math.floor(q); };
  for (let i = 0; i < 130; i++) {
    const q = R(i) * 6.283, d = 56 + R(i + 500) * 34 + 14 * Math.abs(Math.sin(2 * q)), x = Math.sin(q) * d, z = Math.cos(q) * d, h = 5 + R(i + 900) * 9;
    if (i % 4) for (let j = -1; j < 2; j++) o.add(new T3.ConeGeometry(.75, h * (1 - Math.abs(j) * .25), 4), j ? '#55ad38' : '#3f9a35', x + j * 1.3, h / 2 - 1, z, 0, q, -j * .22);
    else { o.add(cyl(.28, h + 3, .28, 6), '#3f9a35', x, h / 2, z); const c = ['#ffffff', '#ffb1cf', '#ffffff'][i % 3], y = h + 1.6; for (let j = 0; j < 9; j++) o.add(sph(1.1, 6, 4), c, x + Math.cos(q) * Math.sin(j * .7) * 1.9, y + Math.cos(j * .7) * 1.9, z - Math.sin(q) * Math.sin(j * .7) * 1.9, 0, q + Math.PI, 0, .62, .62, .25); o.add(sph(1.15, 10, 8), '#ffc233', x, y, z, 0, q, 0, 1, 1, .5); }
  }
  const far = solid(o.geo(), { cast: false, line: false }); W.add(far);
  const hills = new Build(); for (let i = 0; i < 16; i++) { const q = i * .3927; hills.add(sph(1, 18, 10), i % 2 ? '#c3d9a8' : '#bcd8c4', Math.sin(q) * 190, -4, Math.cos(q) * 190, 0, q, 0, 52, 22 + R(i) * 22, 20); }
  for (let i = 0; i < 9; i++) for (let j = 0; j < 4; j++) { const q = i * .7 + j * .06; hills.add(sph(1, 12, 8), '#ffffff', Math.sin(q) * 205, 74 + R(i) * 34 + (j % 2) * 4, Math.cos(q) * 205, 0, q, 0, 13, 8 + (j % 2) * 3, 5); }
  W.add(new T3.Mesh(hills.geo(), flat));
  },
  cocina(W) {
    const o = new Build(true), Q = 92; o.add(rbox(260, 1, 260, .2), '#a9825c', 0, -1.4, 0);
    for (let i = 0; i < 4; i++) { const a = i * PI / 2, s = Math.sin(a), c = Math.cos(a), put = (g, col, u, y, d = 0) => o.add(g, col, s * (Q - d) + c * u, y, c * (Q - d) - s * u, 0, a, 0); put(rbox(200, 110, 2, .2), '#d9e2dd', 0, 45); for (let j = -5; j < 6; j++) put(rbox(.5, 60, .3, .1, 2), '#c3cfca', j * 17, 20, 1.2); for (let j = 0; j < 4; j++) put(rbox(200, .5, .3, .1, 2), '#c3cfca', 0, 4 + j * 14, 1.2); put(rbox(190, 34, 14, .6), ['#9fb8b0', '#b9a58c'][i % 2], 0, 68, 8); for (let j = -4; j < 5; j++) put(rbox(.6, 30, .5, .1, 2), '#7f958e', j * 20, 68, 15.2); }
    o.add(rbox(44, 34, 1, .2), '#bfe3ee', 0, 30, 90).add(rbox(48, 3, 3, .5), '#f3efe4', 0, 12, 89).add(rbox(48, 3, 3, .5), '#f3efe4', 0, 48, 89).add(rbox(2, 34, 2, .5), '#f3efe4', 0, 30, 89); for (const [x, z, c] of [[-70, 60, '#c9584d'], [68, -64, '#7fa8b8'], [-66, -66, '#d9b36a'], [70, 58, '#8fae8a']]) o.add(cyl(8, 26), c, x, 12, z).add(cyl(8.4, 4), '#efe9dc', x, 26, z).add(sph(2), '#efe9dc', x, 29, z);
    W.add(solid(o.geo(), { cast: false, line: false, plano: true }));
  },
  juguetes(W) {
    const o = new Build(true), Q = 92; o.add(rbox(260, 1, 260, .2), '#c2a37c', 0, -1.4, 0);
    for (let i = 0; i < 4; i++) { const a = i * PI / 2, s = Math.sin(a), c = Math.cos(a), put = (g, col, u, y, d = 0) => o.add(g, col, s * (Q - d) + c * u, y, c * (Q - d) - s * u, 0, a, 0); put(rbox(200, 120, 2, .2), '#cfc6de', 0, 50); for (let j = -6; j < 7; j++) put(rbox(6, 120, .4, .1, 2), '#c2b7d6', j * 15, 50, 1.3); put(rbox(200, 7, 3, .5), '#f3efe4', 0, 2, 2);
      if (i % 2) { for (let f = 0; f < 3; f++) { put(rbox(120, 2, 16, .4), '#b98d5e', 0, 12 + f * 22, 9); for (let j = 0; j < 14; j++) put(rbox(5, 12 + (j * 7 + f * 3) % 6, 10, .4), ['#c9584d', '#6f9fc4', '#d9b36a', '#7fae8a', '#9a86bd'][(j + f) % 5], j * 6.4 - 44 + (j % 5 === 0 ? 1 : 0), 20 + f * 22, 9); } } else put(rbox(90, 20, 26, 5), i ? '#8fa9c9' : '#d3a3b4', 0, 9, 16); }
    W.add(solid(o.geo(), { cast: false, line: false, plano: true }));
  }
};
let MUNDO = null;
function buildWorld(scene, k, plan) {
  // Cambiar de sitio: se vacía el anterior y se liberan sus mallas
  if (MUNDO) { scene.remove(MUNDO); const keep = new Set(Object.values(cache)); MUNDO.traverse(o => { if (o.geometry && !keep.has(o.geometry)) o.geometry.dispose(); if (o.material && o.material.map) { o.material.map.dispose(); o.material.dispose(); } }); }
  for (const a of [COL, LETTUCE, TREATS, BERRIES, MUEBLES]) a.length = 0;
  const E = ESCENA[k], W = MUNDO = new T3.Group(), b = new Build(true); scene.add(W); BUMPS = plan ? [] : E.bumps.flatMap(b => [b, [-b[0], -b[1], b[2], b[3]]]); LLANO = !!plan; ALTO = plan ? null : E.alto || null; const y0 = ALTO ? ALTO(0, 0) : 0;
  // Todo va en cuatro mallas. Los muebles se rompen: cada uno entero en una, y se guarda qué vértices son suyos y cuál es su obstáculo
  const Q4 = [0, 1, 2, 3].map(() => new Build(true)), mueble = (t, x, z, a, v) => { const i = (x > 0 ? 1 : 0) + (z > 0 ? 2 : 0), q = Q4[i], ini = q.p.length, n = COL.length; PROP[t](q, x, z, a, v); const c = COL[n]; c.m = MUEBLES.length; MUEBLES.push({ i, x, z, ini, fin: q.p.length, col: c, n: COL.length - n, hp: 110, t: 0, e: 0 }); };
  if (plan) PLANES[plan](b, E, k); else {
  for (const [t, x, z, a, v] of E.map) { mueble(t, x, z, a, v); mueble(t, -x, -z, a + PI, v === undefined ? v : 1 - v); }
  CENTRO[k](b); cC(0, 0, 3.5, 4);
  if (E.obra) E.obra(b);
  // Cestas de mimbre: base de cada equipo en el picnic
  if (!E.felpudo) for (const s of [-1, 1]) for (const x of [-13, 13]) { const z = s * 45; placed(b, x, z, 0, l => { for (let i = 0; i < 5; i++) l.add(rbox(8 + i * .16, .95, 4.6 + i * .16, .4), i % 2 ? '#c98544' : '#e0a660', 0, .5 + i * .85, 0); l.add(tor(3.5, .28, Math.PI, 18), '#a5652c', 0, 4.4, 0).add(rbox(7.6, .5, 5.3, .2), TEAM[s < 0 ? 0 : 1], 0, 4.7, 0); }); cB(x, z, 8.8, 5.4, 0, 5); }
  }
  // Lechugas para esconderse
  for (const [x, z] of plan === 'campo' ? [] : plan ? [[-37, 32], [-23, -33], [6, 0]] : E.verde) for (const s of [1, -1]) {
    LETTUCE.push([x * s, z * s, 3.4]);
    placed(b, x * s, z * s, x, l => { for (let i = 0; i < 9; i++) { const q = i * 2.4, r = .8 + (i % 3) * 1; l.add(sph(1.15, 9, 6), ['#8fdc4a', '#6cc93c', '#b4ec6a'][i % 3], Math.sin(q) * r, .75 + (i % 2) * .35, Math.cos(q) * r, .3 * Math.cos(q), q, .4, 1.1, 1, .5); } });
  }
  for (let i = 0; i < b.p.length; i += 9) { const d = Q4[(b.p[i] > 0 ? 1 : 0) + (b.p[i + 2] > 0 ? 2 : 0)]; for (const k of 'pnco') for (let h = 0; h < 9; h++) d[k].push(b[k][i + h]); }
  { const G4 = Q4.map(q => q.p.length ? q.geo() : null); for (const g of G4) if (g) W.add(solid(g, { recv: true, esc: true })); for (const o of MUEBLES) o.g = G4[o.i]; }
  // Suelo
  const tx = cv2(E.tex); tx.repeat.set(E.rep, E.rep); const gg = new T3.PlaneGeometry(100, 100, 90, 90); gg.rotateX(-PI / 2); const p = gg.attributes.position;
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setY(i, Math.hypot(x, z) < 13 && !plan ? y0 : ground(x, z)); } gg.computeVertexNormals();
  const cloth = new T3.Mesh(gg, new T3.MeshToonMaterial({ map: tx, gradientMap: grad })); cloth.receiveShadow = true; W.add(cloth);
  const plate = new T3.Mesh(geo('plate', l => l.add(lathe([[12.2, 0], [11.6, .42], [10.9, .5], [9.6, .4], [8.8, .33], [0, .33]], 56), '#eceae4')), toon); plate.receiveShadow = true; plate.visible = !plan; plate.position.y = y0; W.add(plate);
  const ring = new T3.Mesh(new T3.RingGeometry(9.9, 10.7, 56), new T3.MeshBasicMaterial({ color: '#b9c3d6' })); ring.rotation.x = -PI / 2; ring.position.y = .52 + y0; ring.visible = !plan; W.add(ring);
  const hem = new Build(true); for (const s of [-1, 1]) hem.add(rbox(101, .5, 1.4, .2), E.hem, 0, -.1 + (plan ? 0 : E.borde || 0), s * 50).add(rbox(1.4, .5, 101, .2), E.hem, s * 50, -.1 + (plan ? 0 : E.borde || 0), 0); W.add(solid(hem.geo(), { cast: false }));
  FONDO[k](W);
  const v = c => { const q = new T3.Color(c); return `vec3(${q.r.toFixed(3)},${q.g.toFixed(3)},${q.b.toFixed(3)})`; };
  W.add(new T3.Mesh(new T3.SphereGeometry(300, 20, 12), new T3.ShaderMaterial({ side: T3.BackSide, depthWrite: false, vertexShader: 'varying float h;void main(){h=normalize(position).y;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying float h;void main(){gl_FragColor=vec4(mix(${v(E.sky[0])},${v(E.sky[1])},clamp(h*1.8,0.,1.)),1.);}` })));

  // Magdalenas aplastables y fresas que curan
  const cup = geo('cup', l => l.add(cyl(.6, .8, .85, 12), '#7a5bd8', 0, .4, 0).add(sph(.95, 14, 8), '#ffb1cf', 0, .95, 0, 0, 0, 0, 1, .7, 1).add(sph(.55, 12, 8), '#ffd3e4', 0, 1.45, 0).add(sph(.2, 8, 6), '#f0433a', 0, 1.95, 0));
  for (const [x, z] of [[-6, 14.5], [15, 5], [-22, 16], [28, 10], [-33, 28], [17, 33], [0, 36], [-40, 18], [-18, -8.5]]) for (const s of plan === 'campo' ? [] : [1, -1]) { const m = solid(cup); if (!cabe(x * s, z * s, 1.2) || !plan && E.agua && E.agua(x * s, z * s) > .2) continue; m.position.set(x * s, ground(x * s, z * s), z * s); W.add(m); TREATS.push({ m, x: x * s, z: z * s, t: 0 }); }
  const bg = geo('berry', l => { l.add(lathe([[0, 0], [.3, .1], [.8, .8], [.85, 1.15], [.6, 1.4], [0, 1.45]], 16), '#f0433a'); for (let i = 0; i < 6; i++) l.add(sph(.3, 8, 5), '#46b04a', Math.sin(i * 1.05) * .35, 1.48, Math.cos(i * 1.05) * .35, 0, i * 1.05, 0, .5, .3, 1.2); for (let i = 0; i < 14; i++) l.add(sph(.06, 6, 4), '#ffe27a', Math.sin(i * 2.4) * (.5 + (i % 3) * .14), .5 + (i % 3) * .28, Math.cos(i * 2.4) * (.5 + (i % 3) * .14)); });
  for (const [x, z] of plan === 'campo' ? [] : plan ? [[-24, 20], [-6, 18], [6, -14], [24, -14], [36, 14]] : E.fresas || [[-15, 27], [15, -27], [36, 4], [-36, -4]]) { if (!cabe(x, z, 1.2)) continue; const m = solid(bg); m.position.set(x, ground(x, z) + .6, z); W.add(m); BERRIES.push({ m, x, z, t: 0 }); }
  // Magdalenas que llueven en los eventos y plato que suelta cada tanque caído
  const rain = Array.from({ length: 10 }, () => { const m = solid(cup); m.visible = false; W.add(m); return { m, x: 0, z: 0, y: 0, on: false }; });
  const dg = geo('dish', l => { l.add(lathe([[1.9, .3], [1.75, .34], [1.2, .14], [0, .14]], 28), '#ffffff').add(lathe([[0, 0], [1.1, 0], [1.9, .28]], 28), '#dfe6ee').add(tor(1.55, .06), '#ff789f', 0, .3, 0, Math.PI / 2); for (let i = 0; i < 3; i++) l.add(sph(.36, 12, 8), '#c9822f', Math.sin(i * 2.1) * .45, .4, Math.cos(i * 2.1) * .45, 0, i, 0, 1, .8, 1.5); });
  // Servilletas con la flor de DANZ
  const ft = new T3.TextureLoader().load('danz-flower.png'); ft.anisotropy = 4;
  if (!plan && E.flor) for (const s of [-1, 1]) { const [fx, fz] = E.flor; const flat2 = (w, y, mat) => { const g = new T3.PlaneGeometry(w, w, 10, 10); g.rotateX(-Math.PI / 2); g.rotateY((s > 0 ? Math.PI : 0) + .2); g.translate(s * fx, 0, s * fz); const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, ground(p.getX(i), p.getZ(i)) + y); const m = new T3.Mesh(g, mat); W.add(m); return m; }; flat2(9, .05, new T3.MeshBasicMaterial({ color: '#19181c' })); flat2(6.4, .09, new T3.MeshBasicMaterial({ map: ft, transparent: true, depthWrite: false })); }
  return { W, ring, rain, k, plan, salida: !plan && E.salida || null, mapa: !plan && typeof TRAMPA !== 'undefined' && TRAMPA[k] && TRAMPA[k].mapa || null, trampa: !plan && typeof TRAMPA !== 'undefined' && TRAMPA[k] ? TRAMPA[k].monta(W) : null, dish() { const m = solid(dg); W.add(m); return m; } };
}
