// Cabezas de persona, orco y mole: la forma sale de sumar volúmenes suaves (cráneo, mandíbula, pómulos, nariz…) y
// lanzar un rayo por vértice hasta su superficie. Una unidad de estos números mide UC en el juego.
const UC = .22, CC = [0, .03, -.10], RC = [.66, .95, .80];
const smn = (a, b, k) => { const h = Math.min(1, Math.max(0, .5 + .5 * (b - a) / k)); return b + (a - b) * h - k * h * (1 - h); }, smx = (a, b, k) => -smn(-a, -b, k);
const elp = (x, y, z, a, b, c) => { const p = x / a, q = y / b, r = z / c, k0 = Math.sqrt(p * p + q * q + r * r), u = p / a, v = q / b, w = r / c; return k0 * (k0 - 1) / Math.max(1e-4, Math.sqrt(u * u + v * v + w * w)); };
const bol = (x, y, z, r) => Math.sqrt(x * x + y * y + z * z) - r;
const cps = (x, y, z, ax, ay, az, bx, by, bz, ra, rb) => { const dx = bx - ax, dy = by - ay, dz = bz - az, t = Math.min(1, Math.max(0, ((x - ax) * dx + (y - ay) * dy + (z - az) * dz) / (dx * dx + dy * dy + dz * dz))), u = x - ax - t * dx, v = y - ay - t * dy, w = z - az - t * dz; return Math.sqrt(u * u + v * v + w * w) - ra - (rb - ra) * t; };
const cja = (x, y, z, a, b, c, r) => { const u = Math.abs(x) - a + r, v = Math.abs(y) - b + r, w = Math.abs(z) - c + r, U = Math.max(u, 0), V = Math.max(v, 0), W = Math.max(w, 0); return Math.sqrt(U * U + V * V + W * W) + Math.min(Math.max(u, v, w), 0) - r; };
// Medidas de cada cara. w,h cráneo · ck pómulos · jw,jy mandíbula · chw,chy,chz barbilla · hue mejilla hundida · mof mofletes · n* nariz · er,ex ojos
const CARA0 = { w: .67, h: .70, ck: .60, jw: .43, jy: -.52, chy: -.76, chw: .19, chz: .44, hue: .1, mof: 0, nl: 0, nw: 1, ny: -.24, pu: 0, er: .172, ex: .272, cb: 0, ore: 1 };
const CARAS_H = { normal: {}, fina: { w: .65, h: .70, ck: .55, jw: .29, jy: -.50, chy: -.80, chw: .13, hue: .35 }, cuadrada: { jw: .56, jy: -.58, chy: -.82, chw: .32, chz: .50, hue: .25, cb: .02 }, redonda: { w: .69, h: .67, ck: .68, jw: .54, jy: -.48, chy: -.68, chw: .24, chz: .40, hue: 0, mof: .07 } };
const NARICES = { normal: {}, chata: { nw: 1.4, nl: -.07, ny: -.21 }, larga: { nw: 1.02, nl: .13, ny: -.30, pu: .05 }, patata: { nw: 1.65, nl: .05, ny: -.25 } };
function medidas(k) {
  const T = k.t, c = { ...CARA0, ...CARAS_H[k.ma], ...NARICES[k.na] }; if (T === 'orco') Object.assign(c, { w: .67, h: .62, ck: .70, jw: .62, jy: -.56, chy: -.80, chw: .34, chz: .52, hue: 0, nw: 1.6, nl: -.07, ny: -.18, ex: .29, er: .152, cb: .05, ore: 0 }); if (T === 'mole') Object.assign(c, { w: .70, h: .58, ck: .72, jw: .66, jy: -.54, chy: -.78, chw: .40, chz: .50, hue: 0, nw: 1.5, nl: -.09, ny: -.17, ex: .28, er: .145, cb: .07, ore: .8 });
  if (k.oj === 'grandes') c.er *= 1.2; if (k.oj === 'pestanas') { c.er *= 1.08; c.jw *= .88; c.chw *= .85; c.nw *= .85; c.nl -= .03; } return c;
}
function piel3(c, x, y, z) {
  x = Math.abs(x); let d = smn(elp(x, y - .28, z + .12, c.w, c.h, .80), elp(x, y + .10, z - .06, c.ck, .60, .66), .2);
  d = smn(d, cja(x, y - c.jy, z - .08, c.jw, .17, .36, .16), .24); d = smn(d, elp(x, y - c.chy, z - c.chz, c.chw, .14, .17), .16);
  if (z > -.25) {
    d = smn(d, cps(x, y, z, .10, .17 - c.cb * .5, .66 + c.cb, .42, .16, .52 + c.cb, .075 + c.cb, .07 + c.cb * .6), .10); d = smn(d, bol(x - .45, y + .13, z - .40, .15), .14);
    if (c.mof) d = smn(d, bol(x - .40, y + .30, z - .42, .17 + c.mof), .16); if (c.hue) d = smx(d, -bol(x - .66, y + .42, z - .44, .12 + .1 * c.hue), .16);
    d = smx(d, -elp(x - c.ex, y, z - .80, .215, .135, .20), .09); d = smn(d, elp(x, y + .46, z - .50, .27, .20, .19), .12);
    const n = .80 + c.nl, m = .70 + c.nl * .7 + c.pu; d = smn(d, cps(x, y, z, 0, .12, .64, 0, c.ny + .10, m, .055, .075 * c.nw), .07); d = smn(d, cps(x, y, z, 0, c.ny + .10, m, 0, c.ny, n, .075 * c.nw, .095 * c.nw), .04); d = smn(d, bol(x - .095 * c.nw, y - c.ny + .015, z - n + .10, .068 * c.nw), .035); d = smx(d, -elp(x - .055 * c.nw, y - c.ny + .095, z - n + .05, .03, .03, .045), .015);
  }
  return d;
}
// Forma compatible con enSup, esculpir, mancha y tira: el radio se busca desde fuera hasta tocar la piel.
function humana(k) { const c = medidas(k); return { sd: (x, y, z) => piel3(c, x, y, z), rx: RC[0] * UC, ry: RC[1] * UC, rz: RC[2] * UC, g: [], c, id: JSON.stringify(c) }; }
function radioPiel(d, x, y, z) { const X = x * RC[0], Y = y * RC[1], Z = z * RC[2], l = Math.hypot(X, Y, Z); let r = 1.75; for (let i = 0; i < 26; i++) { const e = d.sd(CC[0] + X * r, CC[1] + Y * r, CC[2] + Z * r); if (e < .003) break; r -= e / l * .9; } return Math.max(.3, r); }
// Los radios de una misma cara se reutilizan: la piel, el pelo, el gorro y la barba comparten rejilla.
const REJILLAS = new Map(); function rejilla(d, w, h, a, P) { const id = [d.id, w, h, a].join(); let q = REJILLAS.get(id); if (!q) { q = new Float32Array(P.count); for (let i = 0; i < P.count; i++) q[i] = radioPiel(d, P.getX(i), P.getY(i), P.getZ(i)); if (REJILLAS.size > 60) REJILLAS.clear(); REJILLAS.set(id, q); } return q; }
const aM = (x, y, z) => [(x - CC[0]) * UC, (y - CC[1]) * UC + CY, (z - CC[2]) * UC];
const frente = (c, x, y) => { let z = 1.4; for (let i = 0; i < 40; i++) { const e = c.sd ? c.sd(x, y, z) : piel3(c, x, y, z); if (e < .002) break; z -= e * .8; } return z; };
// Trozo de esfera mirando hacia n, entre dos ángulos.
function gajo(R, n, t0, t1, w = 18, h = 5) { w = Math.max(8, Math.round(w * DETALLE)); h = Math.max(2, Math.round(h * DETALLE)); const g = new THREE.SphereGeometry(R * UC, w, h, 0, PI * 2, t0, t1 - t0); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...n).normalize())); return g; }
// Cordón redondo que sigue una lista de puntos con su grosor (cejas, labios, dedos).
function cordon(pts, rs, m = 8) {
  if (DETALLE < 1) m = Math.min(m, 5);
  const v = pts.map(p => new THREE.Vector3(...p)), P = [], I = [], cu = new THREE.CatmullRomCurve3(v), n = (v.length - 1) * (DETALLE < 1 ? 1 : 2), F = cu.computeFrenetFrames(n), R = t => { const q = t * (rs.length - 1), i = Math.min(rs.length - 2, Math.floor(q)); return rs[i] + (rs[i + 1] - rs[i]) * (q - i); };
  const aro = (q, r, j) => { for (let i = 0; i <= m; i++) { const w = i / m * PI * 2, a = Math.cos(w) * r, b = Math.sin(w) * r, N = F.normals[j], B = F.binormals[j]; P.push(q.x + N.x * a + B.x * b, q.y + N.y * a + B.y * b, q.z + N.z * a + B.z * b); } };
  const pun = (t, s) => cu.getPoint(t).addScaledVector(F.tangents[t ? n : 0], s * R(t) * .8); aro(pun(0, -1), .0003, 0); aro(pun(0, -.6), R(0) * .75, 0); for (let j = 0; j <= n; j++) aro(cu.getPoint(j / n), R(j / n), j); aro(pun(1, .6), R(1) * .75, n); aro(pun(1, 1), .0003, n);
  const f = n + 5; for (let j = 0; j < f - 1; j++) for (let i = 0; i < m; i++) { const u = j * (m + 1) + i, w = u + m + 1; I.push(u, u + 1, w + 1, u, w + 1, w); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return coser(g, f, m);
}
// Oreja: elipse con el pabellón hundido.
function oreja(s, t) { const g = new THREE.SphereGeometry(1, 16, 14), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), e = Math.hypot(y * 1.05, z - .1), h = x > 0 ? .75 * suave(.72, .3, e) : 0; p.setXYZ(i, s * (x - h) * .075 * UC, y * (.185 - .03 * (y < 0 ? -y : 0)) * t * UC, z * .13 * t * UC); } if (s < 0) { const q = g.index.array; for (let i = 0; i < q.length; i += 3) { const a = q[i]; q[i] = q[i + 1]; q[i + 1] = a; } } g.computeVertexNormals(); return coser(g, 15, 16); }

// ---------- rostro ----------
// Mirada de cada gesto: [párpado, inclinación, altura de ceja, inclinación de ceja]
const MIRADA = { sonrisa: [.20, -.02, .285, -.035], pillo: [.40, .08, .235, .07], serio: [.44, .12, .215, .10], grito: [.06, 0, .32, -.03] };
function rostro(l, d, k, p, ceja, o) {
  const F = l.o, c = d.c, g0 = k.ge, g = { lengua: 'sonrisa', guino: 'pillo' }[g0] || g0, m = o.masc, T = k.t, som = mezcla(p, '#9a3a2a', .42), duro = T === 'orco' || T === 'mole', [li, ti, al, ic] = MIRADA[g], r = c.er, zo = frente(c, c.ex, 0) - r * .5 + (m ? .1 : 0);
  for (const s of [-1, 1]) {
    if (m === 'mascara' || m === 'total') { const X = s * .37, Y = -.02; F.push([mancha(d, [[X - s * .23, Y - .06], [X - s * .06, Y - .13], [X + s * .14, Y - .07], [X + s * .27, Y + .17], [X + s * .08, Y + .13], [X - s * .13, Y + .05]], .03), TINTA], [mancha(d, [[X - s * .18, Y - .045], [X - s * .05, Y - .095], [X + s * .11, Y - .045], [X + s * .21, Y + .125], [X + s * .07, Y + .095], [X - s * .1, Y + .03]], .045), '#ffffff']); continue; }
    const O = aM(s * c.ex, 0, zo), pon = (geo, col) => F.push([geo, col, ...O]), cerrado = g0 === 'guino' && s > 0, lid = cerrado ? 1.35 : k.oj === 'dormidos' ? .82 : li * (k.oj === 'pestanas' ? .8 : 1) + (duro ? .08 : 0) + (g0 === 'pillo' && s > 0 ? .14 : 0), t = cerrado ? -.12 : k.oj === 'dormidos' ? -.10 : ti + (duro ? .08 : 0), fr = [0, .1, 1];
    pon(gajo(r, fr, 0, 1.75, 20, 9), o.bl || '#fbf7f0'); const mi = k.oj === 'bizcos' ? [-s * .42, -.05, 1] : [-s * .11, -.02, 1], ir = .62; pon(gajo(r + .010, mi, 0, ir, 18, 3), mezcla(o.iris, '#0d0a12', .55)); pon(gajo(r + .014, mi, 0, ir * .84, 18, 3), o.iris); pon(gajo(r + .019, mi, 0, ir * .5, 14, 3), '#0d0a12'); pon(gajo(r + .025, [mi[0] + .30, .34, .92], 0, .17, 10, 2), '#ffffff');
    // párpado de arriba, raya de la pestaña y párpado de abajo
    const N = [-s * 1.6 * t, 1, 0], L = Math.hypot(...N), h = r * (1 - lid * 1.25) / L, an = (v, R) => Math.acos(Math.max(-1, Math.min(1, v / R))); pon(gajo(r + .042, N, 0, an(h, r + .042), 22, 6), mezcla(p, som, .35)); pon(gajo(r + .056, N, an(h + .030, r + .056), an(h - .016, r + .056), 24, 2), '#1b1216'); if (g !== 'grito') pon(gajo(r + .030, [0, -1, 0], 0, an(r * (g === 'sonrisa' ? .5 : .62), r + .030), 20, 4), p);
    if (k.oj === 'pestanas') for (let i = 0; i < 3; i++) { const a = .55 + i * .28, R = r + .05, X = s * Math.sin(a) * R, y = Math.min(h + s * X * 1.6 * t, R * .8), z = Math.sqrt(Math.max(.001, R * R - X * X - y * y)); F.push([cordon([aM(s * c.ex + X, y, zo + z), aM(s * c.ex + X * 1.16 + s * .02, y + .05, zo + z), aM(s * c.ex + X * 1.3 + s * .05, y + .13 - i * .02, zo + z * .95)], [.016 * UC, .013 * UC, .004 * UC], 5), '#1b1216']); }
    // ceja: un cordón grueso pegado a la frente
    if (!m && k.ce !== 'nada') { const gr = (duro ? .085 : k.oj === 'pestanas' ? .042 : .062) * ({ finas: .6, gruesas: 1.42 }[k.ce] || 1), xs = [.08, .15, .22, .29, .36, .42, .47], alza = al + c.cb * .5 + (r - .172) * .8 + (g0 === 'pillo' && s < 0 ? .06 : 0), pt = xs.map((x, i) => { const u = i / 6, y = alza + u * ic * 1.6 - Math.max(0, u - .6) ** 2 * .9 + .035 * Math.sin(u * PI); return aM(s * x, y, frente(c, x, y) - .006); }), rs = [.72, 1.05, 1.12, 1.05, .9, .62, .22].map(v => v * gr * UC); if (k.ce === 'partida' && s > 0) F.push([cordon(pt.slice(0, 4), rs.slice(0, 4)), ceja], [cordon(pt.slice(5), rs.slice(5)), ceja]); else F.push([cordon(pt, rs), ceja]); if (k.ce === 'uniceja' && s > 0) F.push([cordon([-.12, -.04, .04, .12].map(x => aM(x, alza - .01, frente(c, x, alza - .01))), [.7, .6, .6, .7].map(v => v * gr * UC)), ceja]); }
  }
  if (!m || m === 'antifaz') marca(F, d, k, p); if (m === 'total') return; if (k.cara === 'payaso') F.push(['esf', '#e8262f', ...aM(0, c.ny, .84 + c.nl), .15 * UC * 1.2]);
  // boca
  const by = -.46, lab = duro ? mezcla(p, '#2a2018', .3) : mezcla(p, '#b8403c', k.oj === 'pestanas' ? .55 : .36), en = (x, y, e) => aM(x, y, frente(c, x, y) + e);
  if (g === 'sonrisa' || g === 'grito') {
    const G = g === 'grito', w = G ? .235 : .27, sup = u => by + (G ? .10 * Math.sqrt(1 - u * u) - .0 : -.01 + .085 * u * u), inf = u => by - (G ? .235 : .155) * Math.sqrt(Math.max(0, 1 - u * u)) + (G ? 0 : .075 * u * u);
    const zona = (f, e, y0, y1) => { const n = 14, h = 5, P = [], I = [], N = []; for (let i = 0; i <= n; i++) { const u = (-1 + 2 * i / n) * f, a = y0(u), b = y1(u); for (let j = 0; j <= h; j++) { const y = b + (a - b) * j / h; P.push(...en(u * w, y, e)); N.push(u * .3, .1, 1); } } for (let i = 0; i < n; i++) for (let j = 0; j < h; j++) { const q = i * (h + 1) + j, v = q + h + 1; I.push(q, v, v + 1, q, v + 1, q + 1); } const q = new THREE.BufferGeometry(); q.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); q.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); q.setIndex(I); return q; };
    F.push([zona(1, .012, sup, inf), '#4a1018'], [zona(.94, .022, sup, u => Math.max(sup(u) - (G ? .07 : .085), inf(u) + .012)), T === 'orco' ? '#efe6c4' : '#fffdf6'], [zona(.6, .024, u => inf(u) + .075 - .05 * u * u, u => inf(u) + .012), '#e8646c']);
    const bor = f => Array.from({ length: 9 }, (_, i) => { const u = -1 + i / 4; return en(u * w * 1.02, f(u), .004); }); F.push([cordon(bor(sup), [.010, .02, .024, .024, .022, .024, .024, .02, .010].map(v => v * UC), 6), lab], [cordon(bor(inf), [.010, .022, .03, .034, .036, .034, .03, .022, .010].map(v => v * UC), 6), lab]);
    if (!G) for (const s of [-1, 1]) F.push([cordon([en(s * .285, by + .03, 0), en(s * .315, by + .085, 0), en(s * .31, by + .14, 0)], [.006 * UC, .014 * UC, .005 * UC], 5), som]);
    if (g0 === 'lengua') F.push([cordon([en(.04, by - .06, .0), en(.05, by - .12, .09), en(.055, by - .25, .10), en(.06, by - .34, .05)], [.075, .085, .08, .05].map(v => v * UC), 8), '#ef5a68']);
  } else {
    const an = duro ? .26 : .20, L = [], A = [], B = []; for (let i = 0; i <= 8; i++) { const u = -1 + i / 4, y = by + (g === 'pillo' ? .05 * u + .05 * u * u : -.035 * u * u); L.push(en(u * an, y, -.004)); if (Math.abs(u) < .8) { A.push(en(u * an * .85, y - .058 + .02 * u * u, -.020)); B.push(en(u * an * .85, y + .042 - .015 * u * u, -.022)); } }
    F.push([cordon(B, [.010, .026, .028, .024, .028, .026, .010].map(v => v * UC), 6), lab], [cordon(A, [.014, .032, .040, .043, .040, .032, .014].map(v => v * UC), 6), lab], [cordon(L, [.010, .018, .02, .02, .02, .02, .02, .018, .010].map(v => v * UC), 6), '#4a1a20']); if (g === 'pillo') F.push([cordon([en(an + .01, by + .06, 0), en(an + .045, by + .12, 0), en(an + .03, by + .18, 0)], [.005 * UC, .016 * UC, .005 * UC], 5), som]);
  }
}
// Barbas: una capa sobre la piel. zona() da distancia con signo al borde del vello (positivo, dentro) en medidas de la cara.
function barba(d, tipo, col) {
  const lin = a => { const X = [0, .22, .55, .95, 1.32, 1.7], Y = [-.33, -.33, -.37, -.27, -.02, .05]; let i = 0; while (i < 4 && a > X[i + 1]) i++; return Y[i] + (Y[i + 1] - Y[i]) * Math.min(1, Math.max(0, (a - X[i]) / (X[i + 1] - X[i]))); };
  const oval = (x, y, cy, a, b) => { const u = x / a, v = (y - cy) / b, k = Math.hypot(u, v); return (k - 1) * Math.min(a, b); }, by = -.455;
  const Z = { barba: (x, y, a) => Math.min(lin(a) - y, 1.52 - a, oval(x, y, by, .215, .088)), larga: (x, y, a) => Math.min(lin(a) - y, 1.52 - a, oval(x, y, by, .215, .088)), perilla: (x, y, a) => Math.min(-oval(x, y, -.80, .21, .22), oval(x, y, by, .215, .10)), patillas: (x, y, a) => Math.min(.22 - y, y + .60 - .1 * (1.4 - a), 1.50 - a, a - 1.02 + .25 * Math.max(0, -.05 - y)) }[tipo];
  const largo = tipo === 'larga' ? .85 : tipo === 'perilla' ? .16 : .05;
  return esculpir(d, (x, y, z) => mezcla(col, '#ffffff', .07 * Math.max(0, Math.sin(Math.atan2(x, z + .15) * 17))), (x, y, z, r) => { const X = CC[0] + x * RC[0] * r, Y = CC[1] + y * RC[1] * r, W = CC[2] + z * RC[2] * r, a = Math.atan2(Math.abs(X), W + .08), q = Z(X, Y, a); if (q < 0 || z < -.45) return Math.max(-.12, q * 1.3); return Math.min(q * 1.3, .075 + .03 * Math.sin(X * 26 + Math.sin(Y * 9) * 2) * suave(0, .1, q)) + largo * suave(-.45, -1, y - .25 * Math.max(0, z)) * suave(.75, .1, Math.abs(x)) * (1 + .05 * Math.sin(X * 30)); }, 84, 64, .55);
}
function bigote(d, tipo, col, serio) {
  const c = d.c, M = tipo === 'mostacho', an = M ? .36 : .25, l = [], g = M ? .078 : .052, y0 = c.ny - .13; for (const s of [-1, 1]) l.push([cordon([0, .2, .4, .6, .8, 1].map(t => { const x = .012 + an * t, y = y0 - (M ? .07 * Math.sin(t * PI) - .15 * Math.max(0, t - .55) * 2 : serio ? .11 * t ** 1.6 : .05 * Math.sin(t * PI * .9)); return aM(s * x, y, frente(c, x, y) + g * .25); }), [.75, 1.15, 1.2, 1, .7, .2].map(v => v * g * UC), 8), col]); return l;
}
// Gafas: dos cristales con su forma, puente y patillas.
function gafas(l, d, tipo, col) {
  const c = d.c, F = l.o, sol = tipo === 'sol', cor = tipo === 'corazones', z0 = Math.max(.86, frente(c, c.ex, -.02) + c.er * .5 + .10), f = new THREE.Shape(), R = Math.max(.19, c.er + .02) * UC;
  if (cor) { f.moveTo(0, -1.05 * R); f.bezierCurveTo(-1.7 * R, 0, -.95 * R, 1.35 * R, 0, .5 * R); f.bezierCurveTo(.95 * R, 1.35 * R, 1.7 * R, 0, 0, -1.05 * R); } else if (sol) { f.moveTo(-1.12 * R, .72 * R); f.quadraticCurveTo(0, .9 * R, 1.12 * R, .72 * R); f.quadraticCurveTo(1.2 * R, -.2 * R, .75 * R, -.72 * R); f.quadraticCurveTo(0, -.98 * R, -.75 * R, -.72 * R); f.quadraticCurveTo(-1.2 * R, -.2 * R, -1.12 * R, .72 * R); } else f.absarc(0, 0, R, 0, PI * 2);
  const pts = f.getSpacedPoints(26).slice(0, -1); for (const s of [-1, 1]) { const O = aM(s * (c.ex + .015), -.015, z0), g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p => new THREE.Vector3(p.x, p.y, 0)), true), 36, .024 * UC, 6, true); F.push([g, col, ...O, 1, 1, 1, 0, s * .16]); if (sol || cor) F.push([new THREE.ExtrudeGeometry(f, { depth: .008 * UC, bevelEnabled: false, curveSegments: 8 }), cor ? '#ff8cc0' : '#15131c', ...O, 1, 1, 1, 0, s * .16], ['caja', cor ? '#ffe3f0' : '#6a6a80', O[0] - .3 * R, O[1] + .28 * R, O[2] + .012 * UC + .003, .1 * R, .55 * R, .002, 0, s * .16, -.6]); F.push([cordon([aM(s * (c.ex + .19), .05, z0 - .02), aM(s * (c.w + .05), .05, z0 - .28), aM(s * (c.ck + .11), .04, .1), aM(s * (c.ck + .10), .02, -.12)], [.02 * UC, .02 * UC], 5), col]); }
  F.push([cordon([aM(-c.ex + .17, .03, z0 + .01), aM(0, .07, z0 + .02), aM(c.ex - .17, .03, z0 + .01)], [.022 * UC, .022 * UC], 6), col]);
}
// Piezas fijas del cuerpo, esculpidas una sola vez: puño y zapatilla.
function bulto(sd, C, R, r0, w, h) { const g = new THREE.SphereGeometry(1, w, h), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i) * R[0], y = p.getY(i) * R[1], z = p.getZ(i) * R[2], l = Math.hypot(x, y, z); let r = r0; for (let n = 0; n < 40; n++) { const e = sd(C[0] + x * r, C[1] + y * r, C[2] + z * r); if (e < .002) break; r -= e / l * .85; } r = Math.max(.05, r); p.setXYZ(i, C[0] + x * r, C[1] + y * r, C[2] + z * r); } g.computeVertexNormals(); return coser(g, h + 1, w); }
const MOLDES = {}, fija = (id, f) => MOLDES[id + (DETALLE < 1 ? 'b' : '')] ||= f(), mll = (a, b) => DETALLE < 1 ? b : a;
// Puño con la palma hacia el cuerpo y el pulgar delante; mide 1 de la muñeca a los nudillos.
const puno = s => fija('puno' + s, () => bulto((x, y, z) => { x *= -s; let d = smn(cps(x, y, z, 0, .1, 0, 0, -.35, 0, .27, .32), elp(x, y + .42, z, .26, .32, .40), .12); for (let i = 0; i < 4; i++) { const Z = (i - 1.5) * .215, e = i === 0 || i === 3 ? .05 : 0; d = smn(d, Math.min(cps(x, y, z, -.02, -.58 + e, Z, .10, -.86 + e, Z, .125, .125), cps(x, y, z, .10, -.86 + e, Z, .34, -.74 + e, Z, .125, .12), cps(x, y, z, .34, -.74 + e, Z, .32, -.52 + e, Z, .12, .11)), .02); } return smn(d, Math.min(cps(x, y, z, .06, -.30, .34, .22, -.52, .44, .14, .13), cps(x, y, z, .22, -.52, .44, .42, -.70, .26, .13, .11)), .03); }, [.10, -.48, 0], [1, 1, 1], 1.1, mll(40, 20), mll(34, 17)));
const zapaS = (x, y, z) => smn(smn(elp(x, y + .005, z - .02, .078, .085, .10), elp(x, y + .038, z - .135, .080, .058, .115), .05), cps(x, y, z, 0, .02, 0, 0, .075, -.012, .066, .068), .03);
const zapato = () => fija('zapato', () => bulto((x, y, z) => smx(zapaS(x, y, z), -y - .062, .01), [0, -.01, .06], [1, 1, 1.4], .3, mll(34, 20), mll(26, 14)));
const suela = () => fija('suela', () => bulto((x, y, z) => smx(cja(x, y + .078, z - .085, .088, .030, .165, .029), smn(elp(x, y + .08, z, .088, .2, .10), elp(x, y + .08, z - .15, .094, .2, .115), .09), .01), [0, -.078, .085], [1, .5, 2], .3, mll(30, 18), mll(14, 8)));
const cordones = () => fija('cordones', () => { const l = []; for (let i = 0; i < 3; i++) { const z = .072 + i * .036, al = x => { let y = .2; for (let n = 0; n < 30; n++) { const e = zapaS(x, y, z); if (e < .001) break; y -= e * .8; } return y + .004; }; l.push([cordon([-.042, -.02, .02, .042].map(x => [x, al(x), z]), [.0085, .0095, .0095, .0085], 5), '#fff']); } return l; });
// ---------- calavera y gato, con la misma técnica ----------
const sdHueso = (x, y, z) => {
  x = Math.abs(x); let d = smn(elp(x, y - .30, z + .10, .66, .66, .78), elp(x, y + .06, z - .16, .54, .46, .56), .18); d = smn(d, cps(x, y, z, .30, -.16, .54, .52, -.10, .20, .11, .10), .10); d = smn(d, cja(x, y + .42, z - .34, .30, .16, .28, .12), .12);
  d = smn(d, cja(x, y + .68, z - .28, .36, .13, .32, .12), .10); d = smx(d, -elp(x - .62, y + .44, z - .30, .20, .22, .34), .10); d = smn(d, cps(x, y, z, .08, .20, .64, .44, .20, .50, .08, .08), .08);
  d = smx(d, -elp(x - .27, y - .02, z - .70, .20, .185, .30), .06); d = smx(d, -elp(x, y + .20, z - .72, .10, .13, .22), .04); return d;
};
const sdGato = (x, y, z) => {
  x = Math.abs(x); let d = smn(elp(x, y - .22, z + .10, .72, .64, .76), elp(x, y + .18, z - .04, .70, .48, .62), .2); d = smn(d, bol(x - .52, y + .28, z - .18, .24), .16); d = smn(d, elp(x, y + .60, z - .34, .22, .16, .20), .14);
  d = smx(d, -elp(x - .30, y - .03, z - .84, .22, .17, .20), .08); d = smn(d, elp(x - .13, y + .32, z - .60, .19, .15, .19), .06); return smn(d, cps(x, y, z, 0, .12, .58, 0, -.16, .72, .07, .08), .08);
};
const ser = (id, sd) => ({ sd, c: { ex: .27 }, id, rx: RC[0] * UC, ry: RC[1] * UC, rz: RC[2] * UC, g: [] }), SERES = { suplente: ser('hueso', sdHueso), gato: ser('gato', sdGato) };
function cejado(l, d, k, col, X, Y) { const [, , , ic] = MIRADA[{ lengua: 'sonrisa', guino: 'pillo' }[k.ge] || k.ge]; for (const s of [-1, 1]) l.o.push([cordon([-.16, -.06, .06, .17].map((u, i) => { const x = X + u, y = Y + ic * (i / 3 - .3) * 1.8 + (k.ge === 'grito' ? .05 : 0); return aM(s * x, y, frente(d, x, y) + .005); }), [.040, .058, .052, .018].map(v => v * UC), 7), col]); }
function ojazos(l, d, k, p, o) {
  const g = { lengua: 'sonrisa', guino: 'pillo' }[k.ge] || k.ge, zo = frente(d, o.x, o.y) - o.r * .45; for (const s of [-1, 1]) {
    const O = aM(s * o.x, o.y, zo), pon = (q, c) => l.o.push([q, c, ...O]), ce = k.ge === 'guino' && s > 0; pon(gajo(o.r, [0, .1, 1], 0, 1.75, 20, 9), o.bl); const f = [-s * .12, 0, 1]; pon(gajo(o.r + .01, f, 0, .80, 18, 3), o.iris);
    const O2 = aM(s * (o.x - .025), o.y, zo + o.r * .985); l.o.push(['esf', TINTA, ...O2, (o.raja ? .034 : .07) * UC * (g === 'grito' ? 1.7 : 1), .115 * UC, .03 * UC]); pon(gajo(o.r + .04, [.28, .36, .9], 0, .16, 8, 2), '#ffffff');
    const t = { sonrisa: 0, pillo: .16, serio: .30, grito: 0 }[g], N = [-s * t * 1.4, 1, 0]; pon(gajo(o.r + .045, N, 0, ce ? 1.9 : { sonrisa: .82, pillo: 1.05, serio: 1.08, grito: .5 }[g], 20, 6), mezcla(p, '#5a2a1a', .18)); const c = ce ? 1.9 : { sonrisa: .82, pillo: 1.05, serio: 1.08, grito: .5 }[g]; pon(gajo(o.r + .056, N, c - .05, c + .09, 22, 2), '#1b1216');
  }
}
function bocaza(l, d, k, y, an, h) {
  const en = (x, v, e) => aM(x, v, frente(d, x, v) + e), g = { lengua: 'sonrisa', guino: 'pillo' }[k.ge] || k.ge, col = '#4a1a20', W = v => v.map(q => q * UC);
  if (g === 'grito' || g === 'sonrisa') l.o.push(['esf', col, ...en(0, y - .07, -.01), an * .75 * UC, (g === 'grito' ? .11 : .07) * UC, .05 * UC], ['esf', '#ef6a72', ...en(0, y - (g === 'grito' ? .12 : .10), .012), an * .45 * UC, .035 * UC, .04 * UC]);
  for (const s of [-1, 1]) l.o.push([cordon([en(0, y + .06, .004), en(s * an * .45, y - (g === 'serio' ? .02 : .045), .004), en(s * an * 1.15, y + (g === 'serio' ? -.07 : .03), .004)], W([.018, .02, .008]), 6), col]);
}
