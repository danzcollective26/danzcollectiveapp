// Animales del catálogo: cada uno es una ficha de medidas sobre la misma técnica que las demás cabezas.
// w ancho del cráneo · ck mofletes · m hocico [y, z, ancho, alto, fondo] · o orejas · e ojos {x, y, r, iris, bl, raja} · n nariz · b boca [y, ancho] · t cola
const tri = v => Math.abs(((v % 1) + 1) % 1 - .5) * 2;
const ANIMALES = {
  perro: { w: .66, ck: .60, m: [-.36, .52, .30, .25, .40], o: 'caida', e: { x: .27, y: .08, r: .185, iris: '#5a3418' }, n: '#1c1618', b: [-.42, .20], t: 'fina', p: (X, Y, W, c) => X > .06 && elp(X - .32, Y - .08, 0, .24, .27, 1) < 0 && W > .1 ? c.os : 0 },
  conejo: { w: .62, ck: .66, m: [-.32, .56, .27, .19, .24], o: 'larga', e: { x: .30, y: .06, r: .20, iris: '#8a3a4a' }, n: '#e88a98', nr: .7, b: [-.42, .13], t: 'pompon', dientes: 1 },
  oso: { w: .74, ck: .72, m: [-.32, .56, .30, .24, .32], o: 'redonda', e: { x: .28, y: .08, r: .155, iris: '#4a2a14' }, n: '#1c1618', nr: 1.2, b: [-.38, .17], t: 'pompon' },
  panda: { w: .74, ck: .72, m: [-.32, .54, .27, .21, .30], o: 'redonda', oc: '#1f1d22', e: { x: .28, y: .06, r: .16, iris: '#3a2416' }, n: '#1c1618', b: [-.45, .15], t: 'pompon', p: (X, Y, W) => W > .2 && elp(X - .30 - (Y - .02) * -.35, Y - .02, 0, .20, .27, 1) < 0 ? '#1f1d22' : 0 },
  zorro: { w: .66, ck: .70, m: [-.36, .62, .19, .17, .44], o: 'punta', on: '#2a1c1a', e: { x: .29, y: .06, r: .17, iris: '#c9871c', bl: '#fff3d8', raja: 1 }, n: '#1c1618', b: [-.39, .13], t: 'gorda', cl: '#fff4e4', p: (X, Y, W, c) => W > .0 && Y < -.12 - .1 * Math.cos(X * 7) && X > .1 ? c.cl : 0 },
  lobo: { w: .68, ck: .70, m: [-.36, .60, .24, .20, .44], o: 'punta', e: { x: .29, y: .06, r: .165, iris: '#5fa8d8', bl: '#f4f2e4', raja: 1 }, n: '#1c1618', b: [-.48, .17], t: 'gorda', cl: '#eceef2', p: (X, Y, W, c) => W > 0 && Y < -.36 + .45 * X ? c.cl : Y > .3 && X < .13 + .2 * (Y - .3) ? c.os : 0 },
  leon: { w: .68, ck: .64, m: [-.34, .56, .28, .22, .32], o: 'redonda', e: { x: .28, y: .06, r: .17, iris: '#c98a1c', bl: '#fff6e0', raja: 1 }, n: '#5a2a22', nr: 1.2, b: [-.40, .18], t: 'mechon', melena: '#9a4a1c' },
  tigre: { w: .72, ck: .70, m: [-.34, .54, .28, .21, .28], o: 'redonda', e: { x: .30, y: .05, r: .18, iris: '#7fae3a', bl: '#f4f2c8', raja: 1 }, n: '#d9807a', b: [-.45, .17], t: 'fina', cl: '#fff6e6', p: (X, Y, W, c) => W > .3 && (elp(X - .30, Y - .27, 0, .17, .10, 1) < 0) ? c.cl : (X > .40 && tri(Y * 3.1 + X * .7) > .66 || Y > .34 && tri(X * 4.2) > .62 || W < 0 && tri(Y * 2.6) > .66) ? '#231a1c' : 0 },
  mono: { w: .68, ck: .62, m: [-.34, .50, .40, .30, .34], o: 'lado', e: { x: .22, y: .10, r: .17, iris: '#5a3418' }, n: 0, b: [-.36, .24], t: 'fina', cl: '#e8b98a', p: (X, Y, W, c) => W > .22 && elp(X - .20, Y - .12, 0, .27, .27, 1) < 0 ? c.cl : 0, fosas: 1 },
  rana: { w: .78, ck: .80, h: .52, m: [-.34, .34, .60, .30, .42], o: '', e: { x: .38, y: .60, r: .25, iris: '#e0b81c', bl: '#fbf7e0', raja: 1 }, bultos: 1, n: 0, b: [-.30, .42], t: '', cl: '#e9f0b8', p: (X, Y, W, c) => Y < -.38 ? c.cl : Y > .1 && W < .3 && Math.sin(X * 14) * Math.sin(Y * 13) > .55 ? c.os : 0, fosas: 1 },
  cerdo: { w: .72, ck: .74, m: [-.30, .56, .25, .21, .34], o: 'doblada', e: { x: .30, y: .10, r: .15, iris: '#4a2a1a' }, n: 0, b: [-.49, .18], t: 'rizo', morro: 1 },
  vaca: { w: .68, ck: .60, m: [-.42, .50, .42, .27, .38], o: 'lado2', e: { x: .31, y: .12, r: .175, iris: '#3a2416' }, n: 0, b: [-.55, .24], t: 'mechon', cl: '#f2b8a8', cuernos: '#f2e6c8', fosas: 1.6, p: (X, Y, W, c, x) => elp(x - .36, Y - .20, 0, .34, .40, 1) < 0 || W < -.2 && Math.sin(x * 6) * Math.sin(Y * 6 + 1) > .3 ? '#2a2428' : 0 },
  koala: { w: .74, ck: .70, m: [-.34, .42, .30, .22, .30], o: 'peluda', e: { x: .33, y: .06, r: .14, iris: '#4a2a14' }, n: '#25212a', nr: 2, na: 1.9, b: [-.47, .14], t: '' },
  mapache: { w: .70, ck: .72, m: [-.36, .58, .21, .17, .38], o: 'punta2', e: { x: .28, y: .05, r: .165, iris: '#3a2416' }, n: '#1c1618', b: [-.45, .13], t: 'anillos', cl: '#f0f0ee', p: (X, Y, W, c) => W > .0 && Math.abs(Y - .02 + X * .28) < .165 && X > .09 ? '#25222a' : W > 0 && (Math.abs(Y - .24 + X * .22) < .08 && X > .08 || Y < -.2 && X > .2) ? c.cl : 0 },
  raton: { w: .62, ck: .62, m: [-.32, .60, .17, .15, .40], o: 'grande', e: { x: .26, y: .08, r: .17, iris: '#2a1c1a' }, n: '#e8707e', nr: .9, b: [-.42, .11], t: 'fina', dientes: 1 },
  elefante: { w: .72, ck: .62, m: [-.30, .44, .22, .24, .30], o: 'abanico', e: { x: .34, y: .10, r: .15, iris: '#5a3a24' }, n: 0, b: [-.56, .20], t: 'fina', trompa: 1, colm: 1 },
  tiburon: { w: .66, ck: .70, m: [-.12, .50, .44, .26, .56], o: '', e: { x: .46, y: .16, r: .135, iris: '#16141a' }, n: 0, b: [-.42, .34], t: 'aleta', cl: '#f2f5f7', aleta: 1, sierra: 1, p: (X, Y, W, c) => Y < -.24 + (W < .2 ? .06 : 0) ? c.cl : X > .56 && Y < .1 && W < .1 && tri(W * 6) > .75 ? c.os : 0 },
  dino: { w: .66, ck: .58, m: [-.30, .56, .38, .26, .48], o: '', e: { x: .34, y: .20, r: .185, iris: '#e07a1c', bl: '#fdf6d0', raja: 1 }, n: 0, b: [-.42, .33], t: 'lagarto', cl: '#e8e2a8', cresta: '#e8703a', sierra: 1, fosas: 1.2, p: (X, Y, W, c) => Y < -.46 ? c.cl : Y > -.1 && Math.sin(X * 12 + W * 5) * Math.sin(Y * 11) > .6 ? c.os : 0 },
  pinguino: { w: .70, ck: .68, m: 0, o: '', e: { x: .27, y: .04, r: .16, iris: '#2a1c1a' }, n: 0, b: 0, t: '', pico: ['#f29a2a', .11, .24, .055, -.19], cl: '#fbfaf6', p: (X, Y, W, c) => W > .05 && (elp(X - .27, Y - .02, 0, .30, .32, 1) < 0 || elp(X, Y + .34, 0, .55, .40, 1) < 0) ? c.cl : 0 },
  pato: { w: .64, ck: .62, m: 0, o: '', e: { x: .28, y: .12, r: .18, iris: '#2a6ab8' }, n: 0, b: 0, t: '', pico: ['#f5a01c', .23, .30, .075, -.24], flequillo: 1 },
  buho: { w: .74, ck: .70, m: 0, o: 'penacho', e: { x: .27, y: .06, r: .235, iris: '#f0a81c' }, n: 0, b: 0, t: '', pico: ['#e0a03a', .07, .13, .13, -.22], cl: '#f0dcb8', p: (X, Y, W, c) => W > .1 && elp(X - .27, Y - .05, 0, .33, .34, 1) < 0 ? c.cl : Math.sin(X * 15) * Math.sin(Y * 17) > .5 ? c.os : 0 },
  unicornio: { w: .60, ck: .54, m: [-.42, .56, .27, .25, .46], o: 'punta2', e: { x: .31, y: .10, r: .185, iris: '#8a4fd0' }, n: 0, b: [-.56, .17], t: 'crin', cl: '#f7c9d8', cuerno: '#ffd23f', crin: 1, fosas: 1.2 },
};
function sdAnimal(s) {
  const h = s.h || .64, E = s.e, M = s.m;
  return (x, y, z) => {
    x = Math.abs(x); let d = smn(elp(x, y - .22 + (.64 - h) * .8, z + .08, s.w, h, .76), elp(x, y + .20, z - .02, s.ck, .46, .60), .2);
    if (s.bultos) d = smn(d, bol(x - E.x, y - E.y + .04, z - .22, E.r * 1.12), .1); else d = smx(d, -elp(x - E.x, y - E.y, z - .90, .18, .16, .20), .07);
    if (M) d = smn(d, elp(x, y - M[0], z - M[1], M[2], M[3], M[4]), .11); return d;
  };
}
for (const [id, s] of Object.entries(ANIMALES)) SERES[id] = ser(id, sdAnimal(s));
// Cara completa de un animal sobre su molde d. l guarda piezas grandes y l.o las pequeñas; p es el color del pelaje.
function carAnimal(l, d, k, p) {
  const s = ANIMALES[k.t], cl = s.cl || mezcla(p, '#fff4e6', .72), os = mezcla(p, '#1a1210', .5), c = { cl, os }, E = s.e, M = s.m, W3 = v => v.map(q => q * UC), en = (x, y, e = 0) => aM(x, y, frente(d, x, y) + e);
  l.push([esculpir(d, (x, y, z, r) => { const xx = x * RC[0] * r, X = Math.abs(xx), Y = CC[1] + y * RC[1] * r, W = CC[2] + z * RC[2] * r; if (M && !s.sierra && k.t !== 'rana' && k.t !== 'elefante' && W > .28 && elp(X, Y - M[0] + .03, 0, M[2] * 1.02, M[3] * 1.04, 1) < 0) return cl; return s.p && s.p(X, Y, W, c, xx) || p; }, undefined, DETALLE < 1 ? 84 : 132, DETALLE < 1 ? 64 : 100, .55)]);
  ojazos(l, d, k, p, { x: E.x, y: E.y, r: E.r, iris: k.io >= 0 ? IRIS[k.io] : E.iris, bl: E.bl || '#fbf8f2', raja: E.raja }); if (!s.bultos && !['sonrisa', 'lengua'].includes(k.ge)) cejado(l, d, k, k.t === 'panda' ? '#1f1d22' : os, E.x, E.y + E.r + .10);
  if (s.n) { const nr = s.nr || 1, y = M[0] + M[3] * .55, q = en(0, y, .02); l.o.push(['esf', s.n, ...q, .024 * nr, .017 * nr * (s.na || 1), .015 * nr], ['esf', mezcla(s.n, '#ffffff', .6), q[0] - .006, q[1] + .008 * nr, q[2] + .012 * nr, .006, .004, .003]); }
  if (s.morro) { const y = M[0] + .02, q = en(0, y, -.01); l.o.push(['esf', mezcla(p, '#e0607a', .35), ...q, .062, .050, .020]); for (const a of [-1, 1]) l.o.push(['esf', '#7a2f3c', q[0] + a * .021, q[1], q[2] + .017, .009, .015, .006]); }
  if (s.fosas) for (const a of [-1, 1]) l.o.push(['esf', '#3a2420', ...en(a * .085 * s.fosas, M[0] + M[3] * .55, .0), .008, .006, .005]);
  if (s.b && !s.sierra) bocaza(l, d, k, s.b[0], s.b[1], .22);
  if (s.sierra) { // boca grande con dientes
    const g = { lengua: 'sonrisa', guino: 'pillo' }[k.ge] || k.ge, ab = g === 'grito' ? .20 : g === 'sonrisa' ? .13 : .055, an = s.b[1], y0 = s.b[0], cu = u => y0 + (g === 'serio' ? -.06 : .10) * u * u;
    for (let i = -6; i <= 6; i++) { const u = i / 6, h = ab * Math.sqrt(Math.max(.05, 1 - u * u)); l.o.push(['esf', '#5a1420', ...en(u * an, cu(u) - h * .5, -.012), an / 6 * .75 * UC, (h * .5 + .012) * UC, .03 * UC]); }
    for (let i = -5; i <= 5; i++) { const u = i / 5.6, q = en(u * an, cu(u) - .02, .02); l.o.push(['cono', '#ffffff', q[0], q[1] - .004, q[2], .0088, .020, .006, PI]); }
  }
  if (s.dientes) for (const a of [-1, 1]) l.o.push(['caja', '#fffdf4', ...en(a * .035, s.b[0] - .06, .02), .0135, .026, .006]);
  if (s.pico) { const [co, w, la, h, y] = s.pico, q = en(0, y, -.02), a = k.ge === 'grito' || k.ge === 'sonrisa' ? .16 : .04; if (k.t === 'buho') l.o.push([mechon([q[0], q[1] + .02, q[2]], [q[0], q[1], q[2] + .05], [q[0], q[1] - .045, q[2] + .03], .024, 1, .1), co]); else l.push(['esf', co, q[0], q[1] + .004, q[2] + la * UC * .42, w * UC, h * UC * .75, la * UC, -.12], ['esf', mezcla(co, '#7a3a10', .28), q[0], q[1] - .010 - a * .04, q[2] + la * UC * .32, w * UC * .86, h * UC * .55, la * UC * .86, a * 1.6]); }
  for (const a of [-1, 1]) {
    const oi = mezcla(p, '#e89a94', .6), oc = s.oc || p;
    if (s.o === 'punta' || s.o === 'punta2') { const h = s.o === 'punta' ? .15 : .105, w = s.o === 'punta' ? .066 : .050, g = new THREE.ConeGeometry(1, 1, 14, 4); l.push([g, s.on || oc, ...aM(a * .43, .86, -.12), w, h, .034, .05, a * .25, a * -.24], ['cono', s.on ? '#f7ded0' : oi, ...aM(a * .425, .81, .0), w * .62, h * .66, .016, .05, a * .25, a * -.24]); }
    if (s.o === 'redonda') l.push(['esf', oc, ...aM(a * .53, .72, -.14), .058, .058, .030, 0, a * .3], ['esf', s.oc ? mezcla(oc, '#ffffff', .18) : cl, ...aM(a * .53, .71, -.02), .035, .036, .014, 0, a * .3]);
    if (s.o === 'peluda') { for (let i = 0; i < 9; i++) { const w = i / 9 * PI * 2; l.push(['chi', i % 2 ? p : cl, ...aM(a * (.78 + .17 * Math.cos(w)), .52 + .2 * Math.sin(w), -.12), .036, .038, .030]); } l.push(['esf', '#f0c4c8', ...aM(a * .77, .52, .0), .040, .044, .016, 0, a * .3]); }
    if (s.o === 'larga') l.push([mechon(aM(a * .24, .72, -.12), aM(a * .36, 1.35, -.16), aM(a * .44, 1.86, -.02), .046, .55, .5), p], [mechon(aM(a * .24, .82, -.02), aM(a * .35, 1.35, -.05), aM(a * .42, 1.74, .06), .026, .4, .4), '#f2a8b4']);
    if (s.o === 'caida') l.push([mechon(aM(a * .42, .74, -.05), aM(a * .92, .66, .02), aM(a * .80, -.34, .16), .060, .42, .7), os]);
    if (s.o === 'doblada') l.push([mechon(aM(a * .36, .74, -.08), aM(a * .60, 1.10, .06), aM(a * .62, .58, .50), .056, .45, .2), mezcla(p, '#d0506a', .18)]);
    if (s.o === 'lado') l.push(['esf', cl, ...aM(a * .74, .08, -.06), .046, .058, .024, 0, a * .4], ['esf', mezcla(cl, '#a85a4a', .3), ...aM(a * .76, .08, .03), .027, .036, .010, 0, a * .4]);
    if (s.o === 'lado2') l.push([mechon(aM(a * .52, .40, -.08), aM(a * .92, .50, -.02), aM(a * 1.14, .28, .06), .044, .5, .2), k.t === 'vaca' && a > 0 ? '#2a2428' : p]);
    if (s.o === 'grande') l.push(['esf', p, ...aM(a * .60, .82, -.12), .098, .098, .022, 0, a * .2], ['esf', '#f0a8ae', ...aM(a * .60, .81, -.03), .072, .074, .012, 0, a * .2]);
    if (s.o === 'abanico') l.push(['esf', p, ...aM(a * 1.02, .16, -.16), .098, .128, .020, 0, a * -.35], ['esf', mezcla(p, '#e8a0a0', .45), ...aM(a * 1.00, .14, -.08), .072, .098, .012, 0, a * -.35]);
    if (s.o === 'penacho') l.push([mechon(aM(a * .34, .66, .10), aM(a * .52, .92, .08), aM(a * .66, 1.18, -.02), .040, .6, .05), os]);
    if (s.cuernos) l.push([mechon(aM(a * .34, .78, -.06), aM(a * .66, .92, -.04), aM(a * .62, 1.28, .02), .030, 1, .1), s.cuernos]);
    if (s.colm) l.o.push([mechon(aM(a * .24, -.34, .52), aM(a * .34, -.58, .88), aM(a * .36, -.44, 1.18), .024, 1, .15), '#fbf4e0']);
    if (['perro', 'conejo', 'zorro', 'leon', 'tigre', 'mapache', 'raton'].includes(k.t)) for (let i = -1; i < 2; i++) l.o.push([cordon([en(a * .20, M[0] - .03 + i * .045, -.01), aM(a * .56, M[0] + i * .10, .62), aM(a * .84, M[0] - .02 + i * .16, .48)], W3([.011, .008, .003]), 4), '#fffaf0']);
  }
  if (['gafas', 'sol', 'parche'].includes(k.cara)) { // a la medida de sus ojos, que van más separados
    const co = k.cara === 'gafas' ? '#8a2a2a' : '#15131a', z = Math.max(frente(d, E.x, E.y), frente(d, 0, E.y)) + E.r * .5 + .12, R = E.r + .05;
    for (const a of k.cara === 'parche' ? [-1] : [-1, 1]) { const q = aM(a * E.x, E.y, z); if (k.cara === 'gafas') l.o.push(['fino', co, ...q, R * UC, R * UC, .06]); else l.push(['esf', co, ...q, R * UC, R * .92 * UC, .012]); l.o.push([cordon([aM(a * (E.x + R * .9), E.y + .03, z), aM(a * .74, E.y + .06, .45), aM(a * .70, E.y + .06, -.05)], W3([.022, .022, .022]), 5), co]); }
    l.o.push([cordon([aM(-E.x + R * (k.cara === 'parche' ? 0 : .9), E.y + .03, z), aM(0, E.y + .07, z + .02), aM(k.cara === 'parche' ? .6 : E.x - R * .9, E.y + (k.cara === 'parche' ? .35 : .03), k.cara === 'parche' ? .55 : z)], W3([.022, .022, .022]), 5), co]);
  }
  if (s.melena) for (let v = 0; v < 3; v++) for (let i = 0; i < 15; i++) { const w = (i + v * .5) / 15 * PI * 2, R = .74 + v * .10, x = Math.sin(w), y = Math.cos(w); l.push([mechon(aM(x * R * .92, .10 + y * R * .98, .22 - v * .24), aM(x * (R + .26), .10 + y * (R + .28), .14 - v * .26), aM(x * (R + .36), .02 + y * (R + .36), -.12 - v * .24), .054, .75, .1), (i + v) % 3 ? s.melena : mezcla(s.melena, '#e8903a', .4)]); }
  if (s.trompa) l.push([cordon([aM(0, -.10, .62), aM(0, -.26, 1.02), aM(0, -.62, 1.16), aM(.02, -.96, 1.10), aM(.05, -1.10, 1.32)], W3([.20, .175, .14, .115, .10]), 14), p], ...[0, 1, 2].map(i => ['toro', os, ...aM(0, -.42 - i * .16, 1.13 + i * .01), (.158 - i * .013) * UC, (.158 - i * .013) * UC, .015, PI / 2 - .15]));
  if (s.aleta) l.push([mechon(aM(0, .72, .12), aM(0, 1.20, -.05), aM(0, 1.52, -.50), .062, .35, .1), p]);
  if (s.cresta) for (let i = 0; i < 6; i++) { const t = -.35 + i * .40, y = .14 + Math.cos(t) * .74, z = -.10 - Math.sin(t) * .78; l.push([mechon(aM(0, y - .06, z), aM(0, y + .16 * Math.cos(t), z - .16 * Math.sin(t)), aM(0, y + .30 * Math.cos(t) - .02, z - .30 * Math.sin(t) - .06), .040, .5, .05), s.cresta]); }
  if (s.flequillo) for (const a of [-1, 0, 1]) l.push([mechon(aM(a * .08, .80, .0), aM(a * .16, 1.08, .02), aM(a * .26 + .08, 1.16, -.18), .026, 1, .05), p]);
  if (s.cuerno) { l.push(['cono', s.cuerno, ...aM(0, 1.10, .34), .026, .18, .026, .35]); for (let i = 0; i < 3; i++) l.o.push(['toro', '#e8a41c', ...aM(0, .86 + i * .17, .25 + i * .065), (.022 - i * .005), (.022 - i * .005), .02, PI / 2 + .35]); }
  if (s.crin) { const co = ['#ff7ab8', '#9a7af0', '#5ac8f0', '#ffd23f']; for (let i = 0; i < 9; i++) { const t = -.25 + i * .30, y = .14 + Math.cos(t) * .72, z = -.10 - Math.sin(t) * .74, a = i % 2 ? 1 : -1; l.push([mechon(aM(0, y, z), aM(a * .14, y + .22 * Math.cos(t), z - .22 * Math.sin(t)), aM(a * .24, y - .16, z - .26 * Math.sin(t) - .04), .052, .8, .1), co[i % 4]]); } }
}
// Cola, colgada de la cadera.
function colaAnimal(k, p) {
  const s = ANIMALES[k.t], os = mezcla(p, '#1a1210', .5), l = [];
  switch (s.t) {
    case 'fina': l.push([mechon([0, 0, -.08], [.05, -.25, -.45], [.12, .25, -.5], .026, 1, .6), p]); break;
    case 'gorda': l.push([mechon([0, -.02, -.08], [.04, -.22, -.40], [.10, .22, -.46], .085, 1, .3), p], ['esf', s.cl, .095, .19, -.455, .045, .06, .045]); break;
    case 'pompon': l.push(['esf', k.t === 'conejo' ? '#ffffff' : p, 0, -.02, -.15, .055, .055, .055]); break;
    case 'mechon': l.push([mechon([0, 0, -.08], [.05, -.25, -.42], [.12, .18, -.46], .018, 1, .7), p], ['esf', s.melena || '#2a2428', .12, .19, -.46, .036, .052, .036]); break;
    case 'rizo': l.push(['toro', p, 0, .0, -.17, .032, .032, .10, 0, PI / 2], ['toro', p, .012, .02, -.20, .024, .024, .10, .4, PI / 2]); break;
    case 'anillos': for (let i = 0; i < 7; i++) l.push(['esf', i % 2 ? '#25222a' : p, .012 * i, -.06 + .012 * i * i, -.13 - i * .05 + i * i * .002, .052, .050, .038]); break;
    case 'aleta': l.push([mechon([0, 0, -.06], [0, -.05, -.24], [0, .22, -.44], .050, .4, .1), p], [mechon([0, -.02, -.10], [0, -.12, -.26], [0, -.20, -.40], .040, .4, .1), p]); break;
    case 'lagarto': l.push([mechon([0, .02, -.02], [0, -.16, -.36], [.10, -.20, -.66], .105, .95, .08), p]); for (let i = 0; i < 3; i++) l.push(['cono', s.cresta, .01 * i, .01 - i * .055, -.17 - i * .10, .016, .06, .03, -.6]); break;
    case 'crin': for (const [i, c] of ['#ff7ab8', '#9a7af0', '#5ac8f0'].entries()) l.push([mechon([(i - 1) * .02, 0, -.08], [(i - 1) * .06, .02, -.36], [(i - 1) * .10, -.34, -.34], .045, .9, .1), c]); break;
  }
  return l;
}
