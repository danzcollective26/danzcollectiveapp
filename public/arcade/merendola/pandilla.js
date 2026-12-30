// Merendola Blindada: pilotos. Los del colectivo, los de la casa y los que cree cada cual.
'use strict';
// Cada piloto es solo aspecto, voz, frases y munición. Lo que da ventaja (vida, golpe, especial) es del tanque.
const OPC = {
  base: ['Persona', 'Abuela', 'Pollito', 'Vaca', 'Gamba', 'Brócoli', 'Pato de goma', 'Superheroína', 'Botijo', 'Cubito', 'Unicornio', 'Papel higiénico', 'Astrogato', 'Nigiri', 'Táper'],
  piel: ['#ffe0c7', '#f6c39c', '#dd9f72', '#a96b43', '#6b412a', '#8fdc6a', '#8fc7ff', '#c79bff'],
  pelo: ['Calvo', 'Rapado', 'Degradado', 'Corto', 'De punta', 'Rizos', 'Coleta', 'Flequillo', 'Afro', 'Moño', 'Melena'],
  cpelo: ['#2a1c22', '#573420', '#8d5a2e', '#e2b04a', '#c8502a', '#dcdfe8', '#ff789f', '#8dd8c8'],
  barba: ['Sin barba', 'Bigote', 'Perilla', 'Bigote y perilla', 'Barba corta', 'Barba larga'],
  gafas: ['Sin gafas', 'De pasta', 'Aviador', 'De sol', 'RGB', 'Redondas'],
  gorro: ['Sin gorro', 'Gorro de lana', 'Casco de obra', 'Casco espartano', 'Gorra', 'Cascos de DJ', 'Cascos al cuello', 'Corona', 'Marinero', 'Chef'],
  ropa: ['Lisa', 'Rombos', 'Esmoquin', 'Abrigo de capo', 'Capa', 'Chaleco', 'Seguridad', 'Franjas RGB'],
  extra: ['Nada', 'Cadena de oro', 'Palillo', 'Aros', 'Cinta métrica', 'Guantelete 3D', 'Hacha', 'Linterna', 'Cámara'],
  baile: ['Botes', 'Peonza', 'Cabezazos', 'Conga'], voz: ['Grave', 'Media', 'Aguda', 'De pito'], boca: ['Sonrisa', 'Carcajada', 'Media sonrisa', 'Dientes']
};
const TELA = ['#26232b', '#f7f5ee', '#f0433a', '#1f8fe0', '#ffc233', '#2f8f4e', '#7a5bd8', '#ff789f', '#8fd9f2', '#d9ff6b', '#8a5a32', '#7d8796'], VOZ = [160, 270, 420, 700];
const MUNI = [
  ['Croqueta', ['#c9822f', '#ffe9b8'], SHELL.pura], ['Tostada', ['#ffd58c', '#b9692c'], SHELL.kiko], ['Queso', ['#ffcf3f', '#ffffff'], SHELL.blanca], ['Limón', ['#ffe14a', '#fff7c2'], SHELL.gambin],
  ['Vinilo', ['#2a2530', '#ff789f'], b => b.add(cyl(.46, .08, .46, 20), '#2a2530').add(cyl(.18, .1), '#ff789f').add(tor(.32, .02), '#6a6474', 0, .04, 0, Math.PI / 2)],
  ['Billetes', ['#8fd48a', '#4f9c55'], b => { for (let i = 0; i < 3; i++) b.add(rbox(.8, .06, .4, .02, 2), i % 2 ? '#8fd48a' : '#b9ecb0', i * .06, i * .09 - .09, 0, 0, i * .3, 0); b.add(rbox(.16, .32, .43, .03), '#fff'); }],
  ['Hacha', ['#a5652c', '#dfe6ee'], b => b.add(cyl(.06, 1, .06, 8), '#a5652c').add(rbox(.5, .4, .1, .05), '#dfe6ee', .22, .32, 0).add(rbox(.14, .52, .12, .05), '#f0433a', .46, .32, 0)],
  ['Disco de oro', ['#ffd34d', '#fff1b0'], b => b.add(cyl(.46, .08, .46, 20), '#ffd34d').add(cyl(.18, .1), '#fff').add(tor(.32, .02), '#c99a1c', 0, .04, 0, Math.PI / 2)],
  ['Carpeta', ['#e9c27a', '#1f8fe0'], b => b.add(rbox(.8, .1, .6, .04), '#e9c27a').add(rbox(.7, .1, .52, .02), '#fff', .02, .05, .02).add(rbox(.3, .12, .12, .03), '#1f8fe0', -.2, .02, -.3)],
  ['Píxel', ['#f0433a', '#3cc45b', '#1f8fe0'], b => b.add(rbox(.34, .34, .34, .03), '#f0433a', -.17, .17, 0).add(rbox(.34, .34, .34, .03), '#3cc45b', .17, .17, 0).add(rbox(.34, .34, .34, .03), '#1f8fe0', -.17, -.17, 0).add(rbox(.34, .34, .34, .03), '#fff', .17, -.17, 0)],
  ['Claqueta', ['#26232b', '#ffffff'], b => { b.add(rbox(.8, .5, .1, .04), '#26232b', 0, -.08, 0); for (let i = 0; i < 4; i++) b.add(rbox(.2, .16, .12, .02), i % 2 ? '#fff' : '#26232b', i * .2 - .3, .28, 0, 0, 0, .15); }],
  ['Bobina 3D', ['#ff8a1f', '#26232b'], b => b.add(cyl(.42, .07), '#26232b', 0, .2, 0).add(cyl(.42, .07), '#26232b', 0, -.2, 0).add(cyl(.34, .36), '#ff8a1f')],
  ['Ovillo', ['#8fd9f2', '#ffffff'], b => b.add(sph(.38), '#8fd9f2').add(tor(.37, .05), '#5fb6d8').add(tor(.37, .05), '#5fb6d8', 0, 0, 0, 1, .6).add(cyl(.03, 1.1, .03, 6), '#dfe6ee', 0, 0, 0, .9, 0, .5)],
  ['Misil', ['#ff789f', '#ffffff'], b => b.add(cyl(.2, .6), '#ffffff', 0, 0, 0, Math.PI / 2).add(new T3.ConeGeometry(.2, .32, 14), '#ff789f', 0, 0, .46, Math.PI / 2).add(rbox(.7, .06, .2, .02), '#ff789f', 0, 0, -.26).add(rbox(.06, .7, .2, .02), '#ff789f', 0, 0, -.26)],
  ['Tornillo', ['#c9d2dc', '#ffc233'], b => b.add(cyl(.34, .18, .34, 6), '#ffc233', 0, .3, 0).add(cyl(.15, .7), '#c9d2dc', 0, -.1, 0).add(tor(.15, .04), '#7d8796', 0, -.1, 0, Math.PI / 2).add(tor(.15, .04), '#7d8796', 0, -.3, 0, Math.PI / 2)],
  ['Ladrillo', ['#c4533a', '#ffc233'], b => b.add(rbox(.8, .4, .42, .05), '#c4533a').add(rbox(.82, .1, .44, .02), '#ffc233')]
];
OPC.muni = MUNI.map(m => m[0]);

const P = (id, n, tank, o, go, kill, die) => ({ id, n, tank, base: 0, piel: 1, pelo: 3, cpelo: 0, barba: 0, gafas: 0, gorro: 0, cgorro: 0, ropa: 0, c1: 0, c2: 1, extra: 0, muni: 4, baile: 0, voz: 1, go, kill, die, ...o });
// Los doce de TEKNO K.O. (docs/TEKNO_KO_PERSONAJES.md en danzcollectiveapp), con sus rasgos, frases y colores
const EQUIPO = [
  P('juanfranela', 'Juanfranela', 'gambin', { barba: 1, gorro: 1, c2: 8, extra: 4, muni: 12, baile: 3 }, 'Te tomo medidas.', 'Te queda grande.', '¡Se me ha descosido!'),
  P('chichabass', 'Chicha-Bass', 'pura', { pelo: 2, cpelo: 1, gorro: 6, ropa: 1, c1: 2, muni: 4, baile: 2 }, 'Sube eso.', 'Fuera de tempo.', '¿Quién ha bajado el bajo?'),
  P('jokannon', 'Jokannon', 'kiko', { pelo: 4, barba: 4, gafas: 1, c1: 11, c2: 0, extra: 5, muni: 11, voz: 2 }, 'Capa a capa, colega.', 'A la primera, sin soportes.', '¡Se ha despegado!'),
  P('luismisil', 'Luismísil', 'kiko', { pelo: 5, barba: 3, gafas: 2, ropa: 1, extra: 3, muni: 13, voz: 2 }, 'YEEEEEPOOOO', '¡Impacto confirmado!', '¡Cancelad el despegue!'),
  P('mike', 'M$M', 'pura', { barba: 4, c1: 1, c2: 4, extra: 1, muni: 5, baile: 1 }, '¿Cuánto vale tu derrota?', 'Quédese con el cambio.', '¡Mi inversión!'),
  P('ron007', 'Ron007', 'gambin', { pelo: 6, barba: 3, ropa: 2, c2: 3, extra: 2, muni: 8, baile: 1 }, 'Merendado, no agitado.', 'Archivado.', '¡Me han descubierto!'),
  P('cosanostra', 'Cosa Nostra', 'blanca', { barba: 5, ropa: 3, c2: 4, muni: 10, voz: 0, baile: 2 }, 'Esto es cosa nuestra.', 'Y… ¡corten!', 'Esa toma no vale.'),
  P('leonidas', 'Leónidas', 'blanca', { pelo: 7, gafas: 3, gorro: 3, cgorro: 2, ropa: 4, c1: 10, c2: 2, muni: 7, voz: 0 }, '¡Esto es DANZ!', 'Hoy cenamos en la pista.', '¡Rescindo el contrato!'),
  P('bauldozer', 'Bauldozer', 'blanca', { barba: 3, gorro: 2, cgorro: 4, ropa: 5, c1: 4, c2: 1, muni: 14, voz: 0, baile: 3 }, 'Esto lo monto yo.', 'Hecho a medida.', '¡Se desmonta!'),
  P('tomyhawk', 'Tomyhawk', 'pura', { pelo: 4, cpelo: 1, barba: 4, c1: 5, c2: 10, extra: 6, muni: 6, baile: 1 }, 'Afilando el lanzamiento.', 'Corte final.', '¡Se me fue el hacha!'),
  P('monolito', 'Monolito', 'blanca', { pelo: 1, barba: 4, ropa: 6, c2: 4, extra: 7, muni: 15, voz: 0, baile: 2 }, 'Tú no entras.', 'Hoy no.', '¿Y el pinganillo?'),
  P('alpixel', 'Alpixel', 'kiko', { pelo: 7, cpelo: 1, gafas: 4, ropa: 7, extra: 8, muni: 9, voz: 2, baile: 3 }, 'No es un bug, es una feature.', 'Rival no encontrado.', '¡Pantallazo azul!')
];
// Los de siempre, abiertos desde el primer día. Cada uno con su escultura en gente/<id>.js; en disfraces.js se suman tres más
const TODOS = [
  P('gambin', 'Cap. Gambín', 'gambin', { base: 4, muni: 3, voz: 2, baile: 2 }, '¡Icen el mantel!', '¡A la plancha!', '¡Me han pelado!'),
  P('brocolon', 'Brocolón', 'blanca', { base: 5, muni: 15, voz: 0 }, '¡BRÓCOLI… APLASTA!', '¡Come verdura!', 'Me he pasado de cocción…'),
  P('cubito', 'Conde Cubito', 'gambin', { base: 9, muni: 9, voz: 1, baile: 1 }, 'Buenas y frías noches.', 'Te has quedado helado.', '¡El sol no!'),
  P('momirollo', 'Momirollo', 'blanca', { base: 11, muni: 12, voz: 0, baile: 3 }, 'Uuuh… ¿queda papel?', 'Te he dejado sin rollo.', '¡Me desenrollo!'),
  P('nigiri', 'Nigiri-san', 'gambin', { base: 13, muni: 6, voz: 1, baile: 1 }, 'Silencio y wasabi.', 'Ni lo viste venir.', '¡Me deshago!')
];
// Cada miembro tiene su propia escultura (cabezas.js) y un retrato sacado de ella para los menús
// Quien pida salir del juego va en RETIRADOS: pierde nombre, cara y disfraz y en su sitio queda un muñeco sin parecido
const RETIRADOS = [];
for (const p of EQUIPO) if (RETIRADOS.includes(p.id)) { p.n = 'Piloto ' + (EQUIPO.indexOf(p) + 1); p.go = '¡A merendar!'; p.kill = '¡Toma!'; p.die = '¡Ay!'; } else p.cara = 'caras/' + p.id + '.webp';
// Fuera desde el 29-12-2026. Lo que se ganó en sus episodios sigue contando, y donde quede guardado uno sale quien le sustituye
const JUBILADOS = { pura: 'zapatilla', kiko: 'becario', blanca: 'cesar', patuco: 'bocachancla', servilleta: 'pantera', robotijo: 'mapachin', purpurina: 'guiri', astrogato: 'gomialien', marques: 'zanahorios', nuggetzilla: 'troncoso', reinapolo: 'cubito', tostator: 'mozarte', palillo: 'gambin', churlock: 'extrarradio', cactusbill: 'tutankamion', croasan: 'bonaparche' };
const SIN_BASE = new Set([1, 2, 3, 6, 7, 8, 10, 12, 14, 15, 16, 17, 20, 21, 22, 23]);   // caras que ya no se ofrecen al crear; las guardadas se siguen viendo
let soloMano = false;
// Une partes de la escultura (0 cara, 1 pelo, 2 cuerpo, 3 rasgos, 4 dibujos de la ropa, 5 ojos) ya escaladas al asiento
function malla(id, partes, k, y) {
  return b => {
    const l = partes.map(i => MALLA[id][i]).filter(Boolean), nv = l.reduce((a, m) => a + m[0], 0), nt = l.reduce((a, m) => a + m[1], 0), P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), C = new Float32Array(nv * 3), I = new Uint16Array(nt * 3), sueltas = []; let v0 = 0, t0 = 0;
    for (const [n, t, s] of l) {
      const u = Uint8Array.from(atob(s), c => c.charCodeAt(0)), p = new Int16Array(u.buffer, 0, n * 3), ix = new Uint16Array(u.buffer, n * 6, t * 3), m = new Int8Array(u.buffer, n * 6 + t * 6, n * 3), c = new Uint8Array(u.buffer, n * 9 + t * 6, n * 3);
      for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) { const o = (v0 + i) * 3 + j; P[o] = p[j * n + i] / 12000 * k + (j === 1 ? y : 0); N[o] = m[j * n + i] / 127; C[o] = c[j * n + i] / 255; }
      for (let i = 0; i < t * 3; i++) I[t0 + i] = ix[i] + v0;
      // Trozos de ropa aparte del cuerpo (una puerta, un peine, un martillo): no se doblan, van enteros con el brazo o se quedan quietos
      if (y && [2, 6].includes(MALLA[id].findIndex(q => q && q[2] === s))) { const r = Int32Array.from({ length: n }, (_, i) => i), f = i => { while (r[i] !== i) i = r[i] = r[r[i]]; return i; }; for (let i = 0; i < t * 3; i += 3) { r[f(ix[i])] = f(ix[i + 1]); r[f(ix[i + 1])] = f(ix[i + 2]); } const g = new Map(), cu = f(0); for (let i = 0; i < n; i++) { const q = f(i); if (q !== cu) (g.get(q) || g.set(q, []).get(q)).push(v0 + i); } sueltas.push(...g.values()); }
      v0 += n; t0 += t * 3;
    }
    const g = new T3.BufferGeometry(), a = new T3.BufferAttribute(N, 3); g.setAttribute('position', new T3.BufferAttribute(P, 3)); g.setAttribute('normal', a); g.setAttribute('on', a); g.setAttribute('color', new T3.BufferAttribute(C, 3)); g.setIndex(new T3.BufferAttribute(I, 1)); g.computeBoundingSphere(); b.hecha = g;
    // Peso de cada punto para mover los brazos al bailar: hombros y manos sí, pecho y cabeza no
    if (y) { const R = new Float32Array(nv * 3), e = (a, b, v) => { v = Math.min(1, Math.max(0, (v - a) / (b - a))); return v * v * (3 - 2 * v); }; for (let i = 0; i < nv; i++) { const x = Math.abs(P[i * 3]), Yy = P[i * 3 + 1], z = P[i * 3 + 2], w = Math.max(e(.4, .6, x), e(.24, .36, x) * e(.24, .34, z) * e(.62, .5, Yy)) * e(.92, .74, Yy); R[i * 3] = 1; R[i * 3 + 2] = 2 + w; } for (const q of sueltas) { let m = 0, cx = 0, cz = 0; for (const i of q) { m += R[i * 3 + 2] - 2; cx += P[i * 3]; cz += P[i * 3 + 2]; } const c = q.length; m = m / c > .55 && cz / c > -.2 && Math.abs(cx / c) > (id !== 'monolito' ? .25 : cz / c > .37 ? .45 : .6) ? 3 : 2; for (const i of q) R[i * 3 + 2] = m; } g.setAttribute('rd', new T3.BufferAttribute(R, 3)); }
  };
}
const CON_PELO = { chichabass: 1, ron007: 1, monolito: 1, bauldozer: 1 };   // con disfraz, solo estos conservan su pelo
// Cada cabeza y cada disfraz va en su archivo y se pide cuando hace falta. Hasta que llega sale un muñeco liso
const MALLA = {}, pedidas = {}; let llegaCabeza = () => {};
function pideCabeza(id, traje) {
  const n = id + (traje ? '-traje' : ''); return pedidas[n] || (pedidas[n] = new Promise(ok => { const s = document.createElement('script'); s.src = 'gente/' + n + '.js?v=5'; s.async = true; s.onload = () => { ok(true); llegaCabeza(id); }; s.onerror = () => { s.remove(); delete pedidas[n]; ok(false); }; document.head.append(s); }));
}
const trajeDe = {}, viene = (id, l) => { MALLA[id] = l; if (trajeDe[id]) l.push(...trajeDe[id]); }, vieneTraje = (id, l) => { trajeDe[id] = l; if (MALLA[id]) MALLA[id].push(...l); };
function escultura(p) {   // [piezas con contorno, piezas finas, ojos]
  if (!MALLA[p.cabeza || p.id]) { pideCabeza(p.cabeza || p.id); return [[geo('liso', b => persona(b, { ...P('', '', '', {}, '', '', ''), c1: 11, pelo: 0 }))], null, null, 1.05]; }
  if (p.vestido && !p.oro && !trajeDe[p.cabeza || p.id]) pideCabeza(p.cabeza || p.id, true);
  const id = p.cabeza || p.id, v = p.vestido && MALLA[id].length > 6, K = .62, Y = 1.05, ge = (n, l, y = Y) => l.some(i => MALLA[id][i]) ? geo('m' + n + id, malla(id, l, K, y)) : null;
  const l = [v ? ge('t', [0, ...(CON_PELO[id] ? [1] : []), 6, 8]) : ge('c', [0, 1, 2])]; if (p.extra > 4 && (!v || id === 'jokannon')) l.push(geo('mm' + p.extra, b => { soloMano = true; try { persona(b, p); } finally { soloMano = false; } }, g => { const n = g.attributes.position, R = new Float32Array(n.count * 3); for (let i = 0; i < n.count; i++) { R[i * 3] = 1; R[i * 3 + 2] = 3; } g.setAttribute('rd', new T3.BufferAttribute(R, 3)); }));
  const f = ge(v ? 'u' : 'f', v ? [3, 7, 9] : [3, 4]); return [p.oro ? l.map((g, i) => dora('oro' + i + id, g)) : l, p.oro && f ? dora('orof' + id, f) : f, ge('o', [5], 0), Y];
}
const TANQUES = ['pura', 'kiko', 'blanca', 'gambin'], CAMPOS = ['base', 'piel', 'pelo', 'cpelo', 'barba', 'gafas', 'gorro', 'cgorro', 'ropa', 'c1', 'c2', 'extra', 'muni', 'baile', 'voz', 'boca'];
const TOPE = k => (k === 'cgorro' || k === 'c1' || k === 'c2' ? TELA : OPC[k]).length;
// Todo lo que llega de fuera (código pegado o guardado) se valida campo a campo
function limpia(o) {
  if (!o || typeof o !== 'object') return null; const t = (v, n, d) => (typeof v === 'string' ? v.replace(/[\u0000-\u001f\u200b-\u200f\u202a-\u202e]/g, '').trim().slice(0, n) : '') || d;
  const r = { id: /^c[a-z0-9]{1,14}$/.test(o.id) ? o.id : 'c' + Math.random().toString(36).slice(2, 10), n: t(o.n, 12, 'Sin nombre'), tank: TANQUES.includes(o.tank) ? o.tank : 'pura', go: t(o.go, 30, '¡A merendar!'), kill: t(o.kill, 30, '¡Toma!'), die: t(o.die, 30, '¡Ay!') };
  for (const k of CAMPOS) r[k] = Number.isInteger(o[k]) && o[k] >= 0 && o[k] < TOPE(k) ? o[k] : 0; r.poder = Object.prototype.hasOwnProperty.call(PODER, o.poder) ? o.poder : 'aguanta';
  // Copia de un miembro: lleva su cabeza esculpida y su retrato
  if ([...EQUIPO, ...TODOS, ...FAMOSOS].some(p => p.id === o.cabeza && p.cara)) { r.cabeza = o.cabeza; r.cara = 'caras/' + o.cabeza + '.webp'; } return r;
}
const aCodigo = p => 'MB1-' + btoa(String.fromCharCode(...new TextEncoder().encode(JSON.stringify([p.n, TANQUES.indexOf(p.tank), CAMPOS.map(k => p[k].toString(36)).join(''), p.go, p.kill, p.die, p.poder, ...(p.cabeza ? [p.cabeza] : [])])))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
function deCodigo(s) { try { const m = /MB1-([\w-]{8,600})/.exec(s); if (!m) return null; const a = JSON.parse(new TextDecoder().decode(Uint8Array.from(atob(m[1].replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)))); if (!Array.isArray(a) || a.length < 6 || a.length > 8 || typeof a[2] !== 'string' || a[2].length !== CAMPOS.length && a[2].length !== CAMPOS.length - 1) return null; const o = { n: a[0], tank: TANQUES[a[1]], go: a[3], kill: a[4], die: a[5], poder: a[6], cabeza: a[7] }; CAMPOS.forEach((k, i) => o[k] = parseInt(a[2][i], 36)); return limpia(o); } catch { return null; } }
const azar = () => { const r = n => Math.random() * n | 0, o = { n: ['Migas', 'Churro', 'Tapita', 'Bravas', 'Horchata', 'Pincho', 'Buñuelo', 'Gominola'][r(8)], tank: TANQUES[r(4)], go: ['¡Que empiece la pista!', '¿Quién ha traído hielo?', 'Vengo sin merendar.'][r(3)], kill: ['¡Pa casa!', '¡Otra ronda!', '¡Ni las migas!'][r(3)], die: ['¡Mi bocata!', '¡Se me enfría!', '¡Ay, mi peinado!'][r(3)] }; for (const k of CAMPOS) o[k] = r(TOPE(k)); o.poder = Object.keys(PODER)[r(12)]; if (r(6) || SIN_BASE.has(o.base)) o.base = 0; if (r(5)) o.piel = r(5); return limpia(o); };

// ---------- Dibujo de una persona ----------
function persona(b, s, soloCuerpo) {
  const S = OPC.piel[s.piel], H = OPC.cpelo[s.cpelo], A = TELA[s.c1], B = TELA[s.c2], G = TELA[s.cgorro], ORO = '#ffd34d';
  const E = (a, v, k = 1) => [1.15 * .62 * k * Math.cos(v) * Math.sin(a), .1 + .8 * .62 * k * Math.sin(v), .92 * .62 * k * Math.cos(v) * Math.cos(a)];
  const torso = c => b.add(sph(.62), c, 0, .1, 0, 0, 0, 0, 1.15, .8, .92), banda = (c, y, g = .06) => { const k = Math.sqrt(1 - ((y - .1) / .496) ** 2); b.add(tor(.6 * k, g), c, 0, y, 0, PI / 2, 0, 0, 1.15, .94, 1); };
  const cuello = c => b.add(tor(.3, .1), c, 0, .53, .02, PI / 2);
  if (!soloMano) {
  if (s.ropa === 0) { torso(A); cuello(B); }
  if (s.ropa === 1) { torso(A); cuello('#ffffff'); for (let r = 0; r < 3; r++) for (let i = -3; i < 4; i++) { const [x, y, z] = E(i * .42 + (r % 2) * .21, .52 - r * .42); b.add(new T3.OctahedronGeometry(.13), B, x, y, z, 0, i * .42 + (r % 2) * .21, 0, .8, 1.15, .3); } }
  if (s.ropa === 2) { torso(A); b.add(sph(.3), '#ffffff', 0, .28, .4, 0, 0, 0, .7, .95, .6).add(rbox(.12, .5, .1, .04), B, -.24, .27, .52, -.35, 0, .4).add(rbox(.12, .5, .1, .04), B, .24, .27, .52, -.35, 0, -.4); for (const q of [-1, 1]) b.add(new T3.ConeGeometry(.12, .22, 8), B, q * .1, .5, .5, 0, 0, q * PI / 2); }
  if (s.ropa === 3) { torso('#f7f5ee'); cuello('#f7f5ee'); for (const q of [-1, 1]) b.add(sph(.5), A, q * .47, .14, -.1, 0, 0, 0, .75, 1, 1.15).add(rbox(.09, .72, .12, .04), B, q * .3, .16, .44, -.3, 0, q * -.12).add(sph(.08, 8, 6), ORO, q * .55, .02, .5); }
  if (s.ropa === 4) { torso(A); b.add(sph(.72), B, 0, .06, -.24, 0, 0, 0, 1.15, .95, .7); banda('#ffc98a', .32); for (const q of [-1, 1]) b.add(sph(.15, 10, 8), ORO, q * .46, .44, .24); }
  if (s.ropa === 5) { torso(A); cuello('#ffffff'); banda(B, .05, .075); banda(B, .28, .06); b.add(rbox(.05, .6, .06, .02), INK, 0, .15, .6, -.25); }
  if (s.ropa === 6) { torso(A); cuello('#ffffff'); b.add(rbox(.72, .17, .1, .04), B, 0, .2, .56, -.2); for (let i = 0; i < 5; i++) b.add(rbox(.07, .09, .05, .02, 2), INK, i * .13 - .26, .21, .62, -.2); b.add(tor(.2, .06), B, .68, .1, .05, 0, PI / 2, .3); }
  if (s.ropa === 7) { torso(A); banda('#f0433a', .32, .05); banda('#3cc45b', .19, .05); banda('#1f8fe0', .06, .05); }
  if (soloCuerpo) { b.add(cyl(.16, .3), S, 0, .52, 0); return; }
  }
  if (!soloMano) {
  // Cabeza
  b.add(cyl(.2, .25), S, 0, .52, 0).add(sph(.56), S, 0, 1, 0).add(sph(.1, 10, 8), S, 0, .96, .57);
  for (const q of [-1, 1]) b.add(sph(.13, 10, 8), S, q * .57, .98, 0, 0, 0, 0, .6, 1.1, 1).add(rbox(.25, .085, .08, .035, 2), H, q * .22, 1.265, .5, -.3, 0, q * -.12).add(dome(.155, 12), S, q * .21, 1.075, .455, .35, 0, 0, 1.06, .8, .8);
  const tapa = [1, 2, 3, 4, 8, 9].includes(s.gorro), rap = c => b.add(sph(.575), c, 0, 1.05, -.05, 0, 0, 0, 1, 1, .95), corto = () => b.add(sph(.6), H, 0, 1.15, -.1, 0, 0, 0, 1.02, .85, .95), h = s.pelo;
  if (h === 1) rap(H); if (h === 2) { rap(new T3.Color(H).lerp(new T3.Color(S), .45).getStyle()); if (!tapa) b.add(rbox(.8, .3, .8, .14), H, 0, 1.5, -.04); }
  if ([3, 4, 6, 7, 9, 10].includes(h)) corto();
  if (h === 4 && !tapa) for (let i = 0; i < 9; i++) { const a = i * 2.4, r = .1 + (i % 3) * .15; b.add(new T3.ConeGeometry(.16, .42, 7), H, Math.sin(a) * r, 1.72 - r * .35, Math.cos(a) * r - .05, Math.cos(a) * r * 1.5, 0, -Math.sin(a) * r * 1.5); }
  if (h === 5) for (let i = 0; i < 22; i++) { const v = .15 + (i % 4) * .36, a = i * 1.7; if (Math.cos(a) * Math.cos(v) > .62 && v < .5) continue; if (tapa && v > .5) continue; b.add(sph(.2, 8, 6), H, Math.sin(a) * Math.cos(v) * .6, 1.1 + Math.sin(v) * .56, Math.cos(a) * Math.cos(v) * .56 - .08); }
  if (h === 6) b.add(tor(.12, .06), INK, 0, 1.25, -.66).add(sph(.2), H, 0, 1.12, -.82, .4, 0, 0, .8, 1.2, .8).add(sph(.17), H, 0, .82, -.88, 0, 0, 0, .7, 1.4, .7);
  if (h === 7 && !tapa) for (let i = -2; i < 3; i++) b.add(new T3.ConeGeometry(.14, .36, 7), H, i * .17, 1.42 - Math.abs(i) * .03, .43 - Math.abs(i) * .05, 2.7, 0, i * .12);
  if (h === 8) tapa ? corto() : b.add(sph(.86), H, 0, 1.4, -.22, 0, 0, 0, 1, .95, .85); if (h === 9 && !tapa) b.add(sph(.27), H, 0, 1.78, -.12); if (h === 10) for (const q of [-1, 1]) b.add(sph(.3), H, q * .5, .8, -.1, 0, 0, 0, .7, 1.7, .9);
  // Barba y boca
  const w = s.barba; if (w > 3) b.add(sph(.53), H, 0, .86, .03, 0, 0, 0, 1.02, .95, 1); if (w === 5) b.add(sph(.36), H, 0, .5, .4, -.2, 0, 0, 1, 1.25, .7); if (w === 1 || w > 2) for (const q of [-1, 1]) b.add(sph(.13, 10, 8), H, q * .1, .87, .56, 0, 0, q * -.25, 1.15, .4, .6); if (w === 2 || w === 3) b.add(sph(.13, 10, 8), H, 0, .58, .45, 0, 0, 0, .8, 1.1, .7);
  const B0 = w > 3 ? .57 : .53, bc = w > 3 ? '#fff4ea' : '#8a2f35', bo = s.boca || 0; if (bo === 0) b.add(tor(.14, .045, PI, 10), bc, 0, .82, B0, 0, 0, PI); if (bo === 1) b.add(sph(.15, 12, 8), '#7a2530', 0, .76, B0 - .05, 0, 0, 0, 1.15, .75, .5).add(rbox(.24, .06, .06, .02, 2), '#ffffff', 0, .83, B0); if (bo === 2) b.add(rbox(.26, .05, .06, .02, 2), bc, 0, .77, B0, 0, 0, .12); if (bo === 3) b.add(rbox(.32, .13, .08, .04, 2), '#ffffff', 0, .78, B0 - .01).add(rbox(.33, .025, .09, .01, 2), INK, 0, .78, B0);
  // Gafas
  const g = s.gafas; for (const q of [-1, 1]) { if (g === 1) b.add(tor(.21, .03, PI * 2, 18), '#8a5a32', q * .22, 1.05, .6, 0, 0, 0, 1.05, .85, 1); if (g === 5) b.add(tor(.215, .03), '#f0433a', q * .22, 1.05, .6); if (g === 2) b.add(sph(.22), '#6b4024', q * .22, 1.03, .6, 0, 0, q * .15, 1, .95, .55).add(tor(.215, .025), ORO, q * .22, 1.03, .62, 0, 0, q * .15, 1, .95, 1); if (g === 3) b.add(rbox(.42, .27, .2, .06), '#17141c', q * .22, 1.05, .63); if (g) b.add(rbox(.04, .05, .56, .02, 2), g === 5 ? '#f0433a' : INK, q * .52, 1.08, .34); }
  if (g && g !== 4) b.add(rbox(.14, .05, .05, .02, 2), g === 5 ? '#f0433a' : INK, 0, 1.08, .66); if (g === 4) ['#f0433a', '#3cc45b', '#1f8fe0'].forEach((c, i) => b.add(rbox(.33, .27, .2, .07), c, (i - 1) * .3, 1.06, i === 1 ? .66 : .6, 0, (i - 1) * .35, 0));
  // Gorros
  const k = s.gorro; if (k === 1) b.add(dome(.65), G, 0, 1.18, -.04, -.1).add(tor(.6, .1), G, 0, 1.23, -.03, PI / 2 - .1).add(sph(.1, 8, 6), B, 0, 1.83, -.1);
  if (k === 2) b.add(dome(.68), G, 0, 1.2, -.03).add(cyl(.76, .07), G, 0, 1.21, .04).add(rbox(.14, .12, 1.1, .05), G, 0, 1.84, -.03).add(rbox(.3, .06, .4, .03), G, 0, 1.2, .7);
  if (k === 3) { b.add(dome(.68), '#c98a3e', 0, 1.14, -.05).add(tor(.64, .06), '#e8b566', 0, 1.2, -.05, PI / 2); for (const q of [-1, 1]) b.add(rbox(.1, .7, .36, .05), '#c98a3e', q * .6, .92, .17); for (let i = 0; i < 9; i++) { const a = i * .33 - .7; b.add(rbox(.16, .42, .26, .06), G, 0, 1.18 + Math.cos(a) * .82, -.05 - Math.sin(a) * .82, -a, 0, 0); } }
  if (k === 4) b.add(dome(.65), G, 0, 1.18, -.04).add(rbox(.8, .08, .56, .04), B, 0, 1.24, .72, .12).add(sph(.07, 8, 6), B, 0, 1.83, -.04);
  if (k === 5) { b.add(tor(.66, .07, PI, 20), INK, 0, 1.1, -.03); for (const q of [-1, 1]) b.add(cyl(.24, .2), G, q * .67, 1, 0, 0, 0, PI / 2).add(cyl(.15, .22), B, q * .68, 1, 0, 0, 0, PI / 2); }
  if (k === 6) { b.add(tor(.46, .07), INK, 0, .54, .04, PI / 2 - .25); for (const q of [-1, 1]) b.add(cyl(.2, .18), '#3a3542', q * .34, .42, .46, PI / 2 - .3).add(cyl(.12, .2), '#c9d2dc', q * .34, .42, .47, PI / 2 - .3); }
  if (k === 7) { b.add(cyl(.42, .22), ORO, 0, 1.6, -.02); for (let i = 0; i < 6; i++) b.add(new T3.ConeGeometry(.12, .3, 6), ORO, Math.sin(i * 1.05) * .36, 1.82, Math.cos(i * 1.05) * .36 - .02).add(sph(.06, 6, 6), G, Math.sin(i * 1.05 + .5) * .42, 1.6, Math.cos(i * 1.05 + .5) * .42 - .02); }
  if (k === 8) b.add(cyl(.5, .2), G, 0, 1.47, 0).add(cyl(.46, .24, .64), '#ffffff', 0, 1.68, -.02).add(sph(.1, 8, 6), ORO, 0, 1.5, .47); if (k === 9) { b.add(cyl(.48, .34), '#ffffff', 0, 1.55, -.02); for (let i = 0; i < 6; i++) b.add(sph(.3), '#ffffff', Math.sin(i * 1.05) * .3, 1.9, Math.cos(i * 1.05) * .3 - .02); }
  }
  // Complementos
  const x = s.extra; if (x === 1) b.add(tor(.4, .06), ORO, 0, .4, .16, PI / 2 - .5).add(cyl(.13, .06), ORO, 0, .2, .62, PI / 2 - .2); if (x === 2) b.add(cyl(.022, .4, .022, 6), '#e9c27a', .2, .78, .68, 1.2, 0, -.4); if (x === 3) for (const q of [-1, 1]) b.add(tor(.1, .028), '#dfe6ee', q * .62, .8, 0, 0, .5, 0);
  if (x === 4) b.add(tor(.36, .06), '#ffe14a', 0, .47, .06, PI / 2 - .2).add(rbox(.12, .6, .05, .02), '#ffe14a', .24, .18, .57, -.3).add(rbox(.12, .5, .05, .02), '#ffe14a', -.24, .22, .57, -.3);
  const mano = c => b.add(sph(.18, 10, 8), c, .86, .28, .24); if (x === 5) b.add(rbox(.5, .5, .55, .1), '#ff8a1f', .92, .36, .26).add(rbox(.54, .06, .6, .02), '#ffb066', .92, .28, .26).add(rbox(.54, .06, .6, .02), '#ffb066', .92, .44, .26).add(cyl(.13, .1, .13, 6), '#7d8796', .92, .36, .56, PI / 2);
  if (x === 6) { mano(S); b.add(cyl(.05, 1.2, .05, 8), '#a5652c', .9, .6, .28).add(rbox(.42, .36, .1, .05), '#dfe6ee', 1.08, 1.05, .28).add(rbox(.1, .46, .12, .04), '#f0433a', 1.28, 1.05, .28); } if (x === 7) { mano(S); b.add(cyl(.1, .5), '#26232b', .88, .36, .45, PI / 2).add(cyl(.17, .16, .13), '#ffe27a', .88, .36, .75, PI / 2); }
  if (x === 8) { mano(S); b.add(rbox(.3, .3, .44, .06), '#26232b', .88, .62, .3).add(cyl(.12, .16), '#1f8fe0', .88, .62, .57, PI / 2).add(sph(.05, 6, 6), '#f0433a', .98, .8, .45); }
}
// ---------- Personajes que no son personas ----------
const ceja = (b, y, z, c = INK, k = .32) => { for (const s of [-1, 1]) b.add(rbox(.26, .07, .08, .03, 2), c, s * .23, y, z, -.2, 0, s * k); };
const CARA2 = {
  5: [b => { b.add(sph(.66), '#9fcf6a', 0, .1, 0, 0, 0, 0, 1.25, .85, .95).add(tor(.66, .09), '#ff8a1f', 0, -.12, 0, PI / 2, 0, 0, 1.15, .9, 1).add(sph(.5), '#b4dc82', 0, .85, 0, 0, 0, 0, 1, 1.1, .95); for (const s of [-1, 1]) b.add(sph(.4), '#9fcf6a', s * .92, .25, .05, 0, 0, s * .4, .9, 1.15, .95).add(sph(.28), '#b4dc82', s * 1.05, .02, .42); for (let i = 0; i < 13; i++) { const a = i * 2.4, r = Math.sqrt(i / 13) * .68; b.add(sph(.34, 9, 7), i % 2 ? '#3f9a45' : '#57b04f', Math.sin(a) * r, 1.62 - r * .35, Math.cos(a) * r - .06); } ceja(b, 1.18, .5, '#2f7a38'); b.add(rbox(.42, .16, .1, .05), '#fff', 0, .62, .46).add(rbox(.44, .03, .12, .01, 2), INK, 0, .62, .47); }, [.2, .98, .42, .14]],
  6: [b => { b.add(sph(.68), '#ffd83d', 0, .08, 0, 0, 0, 0, 1.05, .8, 1).add(sph(.58), '#ffd83d', 0, .95, 0).add(sph(.3), '#ff8a1f', 0, .82, .62, 0, 0, 0, 1.25, .3, .9).add(sph(.27), '#e06a12', 0, .72, .58, 0, 0, 0, 1.1, .28, .8).add(dome(.6), '#e5493a', 0, 1.2, -.02, -.12).add(cyl(.86, .08, .7), '#e5493a', 0, 1.22, 0, -.14).add(cyl(.08, .5), '#fff', .42, 1.1, -.4, .3); for (const s of [-1, 1]) b.add(sph(.32), '#ffc21a', s * .7, .15, -.05, 0, 0, s * .4, .4, .9, 1); ceja(b, 1.22, .55, INK, .4); }, [.22, 1.02, .48, .16]],
  7: [b => { persona(b, { piel: 2, pelo: 10, cpelo: 0, barba: 0, gafas: 0, gorro: 0, cgorro: 0, ropa: 0, c1: 3, c2: 1, extra: 0 }); b.add(sph(.6), '#e5493a', 0, 1.06, .02, 0, 0, 0, 1, .3, 1).add(rbox(.34, .34, .1, .04), '#ffc233', 0, .2, .55, -.2, 0, PI / 4); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) b.add(rbox(.36, .34, .08, .03, 2), (i + j) % 2 ? '#fff' : '#e5493a', (i - 1.5) * .36, .42 - j * .32, -.62 - j * .13, .4); }, [.21, 1.06, .5, .14]],
  8: [b => { b.add(sph(.7), '#c4673f', 0, .7, 0, 0, 0, 0, 1, .98, .95).add(cyl(.42, .3), '#a9502c', 0, .02, 0).add(tor(.67, .07), '#e6b08a', 0, .38, 0, PI / 2).add(tor(.32, .1, PI, 12), '#c4673f', 0, 1.32, 0).add(cyl(.12, .45, .2), '#c4673f', .58, 1.25, 0, 0, 0, .8 + PI / 2 - 1.57).add(cyl(.03, .4, .03, 6), '#c9d2dc', -.35, 1.45, 0).add(sph(.1, 8, 6), '#f0433a', -.35, 1.68, 0); for (let i = 0; i < 4; i++) b.add(rbox(.08, .14, .06, .02, 2), '#2f3440', i * .12 - .18, .46, .64); for (const s of [-1, 1]) b.add(tor(.22, .05), '#c9d2dc', s * .24, .85, .6).add(cyl(.12, .16), '#c9d2dc', s * .72, .7, 0, 0, 0, PI / 2); }, [.24, .85, .52, .17]],
  9: [b => { b.add(sph(.62), '#2a2530', 0, .02, 0, 0, 0, 0, 1.15, .8, .9).add(rbox(1.06, 1.05, .95, .12), '#bfe6f7', 0, .95, 0).add(rbox(.24, .3, .06, .03), '#ffffff', -.3, 1.25, .47).add(rbox(1.1, .3, 1, .1), INK, 0, 1.42, -.03).add(new T3.ConeGeometry(.2, .36, 4), INK, 0, 1.24, .44, PI); for (const s of [-1, 1]) b.add(rbox(.1, .7, .7, .05), '#a82030', s * .72, .62, -.2, 0, s * .3, -s * .3).add(new T3.ConeGeometry(.06, .18, 6), '#fff', s * .13, .58, .5, PI); b.add(rbox(.4, .06, .06, .02, 2), '#8a2f35', 0, .67, .49).add(sph(.12, 8, 6), '#a82030', 0, .32, .5); }, [.23, .98, .46, .15]],
  10: [b => { b.add(sph(.62), '#fff', 0, .08, 0, 0, 0, 0, 1.05, .8, 1).add(sph(.52), '#fff', 0, 1, 0, 0, 0, 0, .95, 1.12, .95).add(sph(.36), '#ffd9e6', 0, .78, .42, 0, 0, 0, 1.05, .75, .9).add(new T3.ConeGeometry(.12, .62, 10), '#ffd34d', 0, 1.78, .2, .25); for (const s of [-1, 1]) b.add(new T3.ConeGeometry(.12, .32, 6), '#fff', s * .33, 1.58, 0, 0, 0, -s * .3).add(sph(.05, 6, 6), '#c96a88', s * .13, .82, .74); for (let i = 0; i < 9; i++) b.add(sph(.22, 9, 7), ['#ff8fb8', '#8fd9f2', '#ffe27a'][i % 3], Math.sin(i * 1.3) * .12, 1.62 - i * .19, -.25 - Math.sin(i * .36) * .32); smile(b, .68, .72, .1, '#c96a88'); }, [.23, 1.1, .42, .16]],
  11: [b => { b.add(cyl(.58, 1.5), '#f4f1e8', 0, .72, 0).add(cyl(.24, 1.54), '#b98a5a', 0, .72, 0).add(cyl(.17, 1.56), '#6d4a2c', 0, .72, 0); for (let i = 0; i < 5; i++) b.add(tor(.57, .045), '#dcd6c6', 0, .15 + i * .3, 0, PI / 2 + (i % 2 ? .14 : -.12)); b.add(rbox(.5, .9, .05, .02), '#f4f1e8', .5, -.05, .35, -.2, .8, .1).add(rbox(.8, .3, .1, .05), '#4b4450', 0, 1.02, .53); b.add(sph(.1, 8, 6), '#8a2f35', 0, .62, .56, 0, 0, 0, 1, 1.3, .5); }, [.2, 1.02, .5, .14]],
  12: [b => { b.add(sph(.64), '#f4f6fa', 0, .06, 0, 0, 0, 0, 1.15, .85, .95).add(rbox(.5, .26, .12, .05), '#5d6573', 0, .15, .56, -.2).add(sph(.06, 6, 6), '#f0433a', -.12, .17, .64).add(sph(.06, 6, 6), '#3cc45b', .1, .17, .64).add(tor(.5, .11), '#c9d2dc', 0, .5, 0, PI / 2).add(sph(.54), '#ff9f4a', 0, 1.02, 0).add(sph(.24), '#fff', 0, .86, .42, 0, 0, 0, 1.25, .75, .8).add(sph(.07, 8, 6), '#ff789f', 0, .95, .62); for (const s of [-1, 1]) b.add(new T3.ConeGeometry(.2, .42, 5), '#ff9f4a', s * .32, 1.6, 0, 0, 0, -s * .25).add(rbox(.3, .02, .02, .01, 2), INK, s * .48, .87, .5, 0, s * .4, 0); for (let i = -1; i < 2; i++) b.add(rbox(.07, .22, .05, .02, 2), '#c8702a', i * .14, 1.46, .32, -.8); b.add(tor(.74, .08), '#f4f6fa', 0, 1.08, -.12, .15); }, [.21, 1.1, .44, .16]],
  13: [b => { b.add(sph(.66), '#fbfaf4', 0, .55, 0, 0, 0, 0, 1.05, 1.05, .95).add(rbox(1.35, .34, 1.5, .16), '#ff8a5c', 0, 1.32, -.02, .08); for (let i = 0; i < 4; i++) b.add(rbox(1.2, .05, .09, .02, 2), '#ffc3a6', 0, 1.49, -.5 + i * .32, .08, .25, 0); b.add(sph(.69), '#26302c', 0, .78, 0, 0, 0, 0, 1.03, .3, .96).add(rbox(.12, .5, .06, .02), '#26302c', .2, .62, -.72, .4, 0, .3).add(rbox(.12, .6, .06, .02), '#26302c', -.05, .58, -.74, .5, 0, -.1); ceja(b, 1.02, .6, '#26302c', .45); }, [.22, .8, .55, .14]],
  14: [b => { b.add(sph(.6), '#5b2a6e', 0, 0, 0, 0, 0, 0, 1.15, .8, .9).add(rbox(1.3, .95, 1, .2), '#a9dbe8', 0, .85, 0).add(rbox(1.42, .2, 1.12, .08), '#2f6fb0', 0, 1.36, 0); for (const s of [-1, 1]) b.add(rbox(.1, .32, .4, .04), '#2f6fb0', s * .7, 1.2, 0).add(tor(.16, .045, PI * 1.3, 10), INK, s * .2, .72, .54, 0, 0, s > 0 ? 3.4 : PI - 1.2).add(new T3.ConeGeometry(.12, .22, 8), '#f0433a', s * .1, .36, .5, 0, 0, s * PI / 2); b.add(cyl(.42, .6), INK, .05, 1.78, 0, 0, 0, -.08).add(cyl(.66, .07), INK, .03, 1.5, 0, 0, 0, -.08).add(cyl(.43, .12), '#f0433a', .04, 1.6, 0, 0, 0, -.08).add(tor(.24, .04), '#ffd34d', .26, .98, .56); ceja(b, 1.24, .52, INK, .4); }, [.26, .98, .48, .16]]
};
// Avatar: una imagen propia (por ejemplo, el cabezón de DANZPORTER) recortada como una pegatina de juguete
const AVG = (() => { const g = new T3.PlaneGeometry(1.9, 1.9, 8, 1), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, -(p.getX(i) ** 2) * .16); return g; })(), avt = {};
function avatar(url) { let m = avt[url]; if (!m) { const t = new T3.Texture(), im = new Image(); im.onload = () => { t.image = im; t.needsUpdate = true; }; im.src = url; m = avt[url] = new T3.MeshBasicMaterial({ map: t, alphaTest: .5, side: T3.DoubleSide }); } const a = new T3.Mesh(AVG, m), z = new T3.Mesh(AVG, m); a.position.set(0, 1.3, .16); z.position.set(0, 1.3, -.02); z.rotation.y = PI; a.castShadow = true; return [a, z]; }
async function pegatina(file) {
  if (!file || !/^image\//.test(file.type)) throw 0; const bm = await createImageBitmap(file), N = 224, mk = () => { const c = document.createElement('canvas'); c.width = c.height = N; return [c, c.getContext('2d')]; };
  const [c, x] = mk(), R = N - 28, e = document.createElement('canvas'); e.width = e.height = 32; const ex = e.getContext('2d', { willReadFrequently: true }); ex.drawImage(bm, 0, 0, 32, 32); const d = ex.getImageData(0, 0, 32, 32).data, trans = [0, 31, 992, 1023].filter(i => d[i * 4 + 3] < 40).length > 2;
  // Si ya viene recortada se respeta entera; si es una foto o un dibujo con fondo, se recorta en óvalo
  if (!trans) { x.beginPath(); x.ellipse(N / 2, N / 2, R * .43, R * .5, 0, 0, 7); x.clip(); } const k = (trans ? Math.min : Math.max)(R / bm.width, R / bm.height), w = bm.width * k, h = bm.height * k; x.drawImage(bm, (N - w) / 2, trans ? (N - h) / 2 : Math.min(14, (N - h) / 3), w, h);
  const borde = (col, r) => { const [s, y] = mk(); for (let i = 0; i < 24; i++) y.drawImage(c, Math.sin(i * PI / 12) * r, Math.cos(i * PI / 12) * r); y.globalCompositeOperation = 'source-in'; y.fillStyle = col; y.fillRect(0, 0, N, N); return s; }; const [o, z] = mk(); z.drawImage(borde(INK, 11), 0, 0); z.drawImage(borde('#ffffff', 7), 0, 0); z.drawImage(c, 0, 0);
  const u = o.toDataURL('image/webp', .86); return u.startsWith('data:image/webp') ? u : o.toDataURL('image/png');
}
const CARAS = [null, 'pura', 'kiko', 'blanca', 'gambin'], EYE = [.21, 1.05, .47, .118], pkeys = [];
const guarda = (k, f) => { if (!cache[k]) { pkeys.push(k); if (pkeys.length > 24) { const q = pkeys.shift(); cache[q].dispose(); delete cache[q]; } } return geo(k, f); };
// Versión dorada de una pieza: mismos tonos claros y oscuros, en oro
function dora(k, g) { if (!cache[k]) { const q = g.clone(), c = q.attributes.color.array, d = new Float32Array(c.length); for (let i = 0; i < c.length; i += 3) { const l = Math.min(1, .35 + .75 * (c[i] * .3 + c[i + 1] * .59 + c[i + 2] * .11)); d[i] = Math.min(1, l * 1.06); d[i + 1] = l * .8; d[i + 2] = l * l * .3; } q.setAttribute('color', new T3.Float32BufferAttribute(d, 3)); cache[k] = q; } return cache[k]; }
function pilotGeo(p) {   // [cuerpo, ojos, altura de los ojos]
  if (p.oro) { const [g, e, y] = pilotGeo({ ...p, oro: false }); return [dora('oro' + p.id, g), e, y]; }
  if (p.img) return [guarda('q' + [p.ropa, p.c1, p.c2, p.piel].join('_'), b => persona(b, p, true)), null, 1];
  if (p.base > 4) { const [f, e] = CARA2[p.base]; return [geo('c' + p.base, f), geo('e' + p.base, eyesOf(e)), e[1]]; }
  if (p.base) { const k = CARAS[p.base], e = HEAD[k][2]; return [geo('c' + k, HEAD[k][0]), geo('e' + k, eyesOf(e)), e[1]]; }
  return [guarda('p' + [...CAMPOS.slice(1, 12), 'boca'].map(f => (p[f] || 0).toString(36)).join(''), b => persona(b, p)), geo('ep', eyesOf(EYE)), EYE[1]];
}
