// Letra pequeña: el pueblo giratorio, los personajes y la cámara.
'use strict';
const PIE = 12, CASA = 9.05, NC = Motor.N, ang = i => i / NC * Math.PI * 2;
const en = (a, r, y = 0) => new T3.Vector3(Math.sin(a) * r, y, Math.cos(a) * r);
const CREMA = '#fff3da', MADERA = '#8a5230', LIBRE = '#b9b2ab';

// ---------- tiendas ----------
const PARED = [0, '#f6b04a', '#58b7c9', '#ff9fb5', '#c9b27a', 0, '#a8cf6a', '#f08a4b', 0, '#7f6bc4', 0, '#e58a5b', '#d8504a', '#8fc7f2', '#4fae8b', 0, '#ffd04d', 0, '#b98bd6', '#ff8f6b'];
const ROTULO = { // el objeto gigante del tejado dice qué tienda es
  1: b => { for (let k = -2; k <= 2; k++) b.add(sph(.36, 12, 10), k % 2 ? '#e29a45' : '#c97b2c', k * .34, .42 - Math.abs(k) * .1, Math.abs(k) * .13, 0, 0, k * -.3, .78, 1 - Math.abs(k) * .14, 1 - Math.abs(k) * .14); },
  2: b => { b.add(sph(.55), '#3f8fd6', 0, .55, 0, 0, 0, 0, 1.25, .72, .5).add(sph(.5), '#cfe9f7', .08, .47, 0, 0, 0, 0, 1.12, .6, .5).add(prism([[-.55, 0], [-1.15, .42], [-1, 0], [-1.15, -.42]], .1, .05), '#2a6cab', 0, .55, 0).add(prism([[-.2, .3], [.25, .3], [-.15, .7]], .08, .04), '#2a6cab', 0, .55, 0); for (const z of [-1, 1]) b.add(sph(.1), '#fff', .42, .66, z * .22).add(sph(.055), INK, .45, .66, z * .3); },
  3: b => { b.add(cyl(.05, 1, .4), '#dd9a4e', 0, .5, 0).add(tor(.39, .06), '#c07c34', 0, .98, 0, Math.PI / 2).add(sph(.42), '#ff7fa5', 0, 1.18, 0).add(sph(.34), '#fff0d2', .05, 1.6, 0).add(sph(.24), '#7a4326', 0, 1.92, 0).add(sph(.1), '#e2382b', .02, 2.15, 0); },
  4: b => { b.add(cyl(.72, .3), '#e0a52c', 0, .74, 0, Math.PI / 2).add(cyl(.6, .34), CREMA, 0, .74, 0, Math.PI / 2).add(rbox(.09, .46, .05, .02), INK, 0, .92, .2).add(rbox(.36, .09, .05, .02), '#e2382b', .15, .74, .2).add(sph(.18), '#e0a52c', -.45, 1.45, 0).add(sph(.18), '#e0a52c', .45, 1.45, 0); for (let k = 0; k < 12; k++) b.add(sph(.045, 6, 5), INK, Math.sin(k * .5236) * .5, .74 + Math.cos(k * .5236) * .5, .18); },
  6: b => { b.add(cyl(.07, .7), '#3f9a4a', 0, .3, 0); for (let k = 0; k < 7; k++) { const a = k * .8976; b.add(sph(.27, 12, 10), k % 2 ? '#ff5f8f' : '#ff86ab', Math.sin(a) * .42, 1.02 + Math.cos(a) * .42, 0, 0, 0, 0, 1, 1, .55); } b.add(sph(.28), '#ffcf3b', 0, 1.02, .1); for (const s of [-1, 1]) b.add(sph(.25), '#58b84f', s * .32, .3, 0, 0, 0, s * .6, 1.2, .5, .4); },
  9: b => { b.add(cyl(.95, .12), '#2f2440', 0, .1, 0).add(cyl(.55, 1.05, .62), '#3d2f55', 0, .62, 0).add(cyl(.58, .22, .585), '#e2382b', 0, .28, 0).add(cyl(.62, .06), '#4d3c6b', 0, 1.15, 0); },
  11: b => { b.add(rbox(.62, .95, .6, .2), '#c6532e', -.3, .72, 0).add(rbox(1.3, .5, .62, .24), '#c6532e', .05, .36, 0).add(rbox(1.42, .16, .7, .07), '#5a2f1c', .05, .08, 0).add(rbox(.7, .18, .68, .08), '#ffd9a0', -.3, 1.16, 0); for (let k = 0; k < 3; k++) b.add(rbox(.3, .06, .1, .03), CREMA, .1, .55 + k * .16, .28, 0, 0, .3); },
  12: b => { b.add(prism([[-.5, 0], [.5, 0], [.66, 1], [-.66, 1]], .75, .06), CREMA, 0, .02, 0); for (let k = -1; k <= 1; k++) b.add(prism([[-.1, 0], [.1, 0], [.13, 1], [-.13, 1]], .8, .06), '#e2382b', k * .4, .02, 0); for (let k = 0; k < 13; k++) b.add(sph(.2, 8, 7), k % 3 ? '#fff2c4' : '#ffe08a', Math.sin(k * 2.4) * .12 * Math.sqrt(k) * 1.2, 1.16 + (k % 4) * .08, Math.cos(k * 2.4) * .2); },
  14: b => { b.add(sph(.6), '#57d39a', 0, .6, 0).add(sph(.5), '#8df0c0', -.1, .68, .16).add(cyl(.2, .5), '#c4f5de', 0, 1.25, 0).add(tor(.21, .06), '#e0a52c', 0, 1.45, 0, Math.PI / 2).add(cyl(.17, .24), '#b9824d', 0, 1.6, 0); for (const [x, y, r] of [[.15, .85, .09], [-.2, .55, .12], [.25, .45, .07]]) b.add(sph(r), '#fff', x, y, .56); },
  16: b => { b.add(sph(.45), '#b97a43', 0, .45, 0).add(sph(.42), '#c98a50', 0, 1.1, 0).add(sph(.17), '#f2d2a2', 0, 1.02, .36).add(sph(.06), INK, 0, 1.09, .52).add(sph(.26), '#f2d2a2', 0, .45, .26); for (const s of [-1, 1]) b.add(sph(.17), '#b97a43', s * .32, 1.45, 0).add(sph(.06), INK, s * .15, 1.22, .36).add(sph(.19), '#c98a50', s * .4, .6, .2).add(sph(.21), '#c98a50', s * .3, .14, .3); },
  7: b => { b.add(prism([[-.85, 1.25], [.85, 1.25], [0, -.1]], .16, .06), '#ffd45e', 0, .1, 0).add(rbox(1.95, .3, .34, .14), '#c97b2c', 0, 1.42, 0); for (const [x, y] of [[-.32, 1.02], [.36, .98], [0, .62], [.02, 1.12]]) b.add(cyl(.15, .1, .15, 14), '#e2382b', x, y, .14, Math.PI / 2); },
  13: b => { b.add(new T3.ConeGeometry(.78, .95, 8), '#5fc9ff', 0, .55, 0, Math.PI).add(cyl(.5, .34, .78, 8), '#a5e4ff', 0, 1.19, 0); for (const [x, y] of [[-.9, 1.5], [.95, .8]]) b.add(sph(.1), '#ffffff', x, y, .2); },
  18: b => { b.add(rbox(1.35, .34, .95, .08), '#e2382b', 0, .2, 0).add(rbox(1.25, .24, .97, .04), CREMA, .07, .2, .02).add(rbox(1.2, .34, .9, .08), '#2f7fd0', -.05, .56, 0, 0, .25).add(rbox(1.1, .24, .92, .04), CREMA, .02, .56, .02, 0, .25).add(rbox(1.1, .32, .85, .08), '#ffc93c', .03, .9, 0, 0, -.2).add(rbox(1, .22, .87, .04), CREMA, .09, .9, .02, 0, -.2); },
  19: b => { b.add(sph(.55), '#d9772f', -.12, .5, 0, 0, 0, 0, 1, .95, .35).add(sph(.42), '#d9772f', .16, 1.02, 0, 0, 0, 0, 1, .9, .38).add(cyl(.19, .06), INK, .02, .72, .19, Math.PI / 2).add(rbox(.16, 1.15, .12, .04), MADERA, .52, 1.7, .05, 0, 0, -.42).add(rbox(.3, .34, .14, .05), INK, .84, 2.32, .05, 0, 0, -.42).add(rbox(.4, .08, .1, .02), INK, -.18, .3, .2, 0, 0, -.42); }
};
const OJOS = { 1: [.17, .56, .33, .12], 3: [.16, 1.25, .37, .13], 4: [.23, .92, .22, .13], 6: [.11, 1.08, .33, .09], 7: [.24, 1.43, .2, .13], 9: [.19, .72, .55, .13], 11: [.15, .86, .32, .12, -.3], 12: [.19, .62, .47, .14], 13: [.2, 1.12, .7, .13], 14: [.2, .74, .55, .14], 18: [.2, .6, .5, .12], 19: [.14, 1.08, .19, .11, .14] }; // x, y, z, radio, centro
function tienda(i, s, color) { // s = {o,f}; mira hacia fuera (+z)
  const b = new Build(), w = 2.15, d = 1.7, h = 1.75, own = s.o >= 0, c = own ? color : LIBRE, pared = own ? PARED[i] : '#d9d0c4', osc = '#' + new T3.Color(pared).multiplyScalar(.78).getHexString();
  b.add(rbox(w + .24, .16, d + .3, .06), '#b9a68c', 0, .08, 0).add(rbox(w, h, d, .1), pared, 0, h / 2 + .1, 0);
  b.add(rbox(.62, 1.12, .12, .06), MADERA, -.56, .7, d / 2).add(rbox(.42, .5, .1, .05), '#ffe9a0', -.56, .92, d / 2 + .05).add(sph(.055, 8, 6), '#ffc93c', -.35, .62, d / 2 + .1);
  b.add(rbox(1.02, .82, .12, .06), CREMA, .42, .82, d / 2).add(rbox(.86, .66, .1, .04), own ? '#ffe28a' : '#8fa3ad', .42, .82, d / 2 + .05).add(rbox(.05, .66, .05, .01), CREMA, .42, .82, d / 2 + .11).add(rbox(1.1, .12, .28, .05), MADERA, .42, .38, d / 2 + .1);
  for (let k = 0; k < 6; k++) { const x = -.94 + k * .376, q = k % 2 ? CREMA : c; b.add(rbox(.376, .09, .72, .03), q, x, 1.6, d / 2 + .3, .42).add(cyl(.188, .08, .188, 12), q, x, 1.44, d / 2 + .62, Math.PI / 2); }
  for (let f = 1; f < s.f; f++) { const y = h + .1 + (f - 1) * 1.2; b.add(rbox(w + .14, .14, d + .14, .05), CREMA, 0, y, 0).add(rbox(w - .12, 1.15, d - .12, .08), f % 2 ? osc : pared, 0, y + .6, 0); for (const x of [-.5, .5]) b.add(rbox(.6, .66, .1, .05), CREMA, x, y + .62, d / 2 - .06).add(rbox(.46, .52, .1, .04), '#ffe28a', x, y + .62, d / 2 - .02).add(rbox(.66, .1, .22, .04), c, x, y + .27, d / 2 + .02); }
  const top = h + .1 + (s.f - 1) * 1.2;
  b.add(rbox(w + .2, .2, d + .2, .08), own ? c : '#a79d92', 0, top + .06, 0);
  let rot = null, ojos = null; const O = OJOS[i];
  if (own) { const r = new Build(); ROTULO[i](r); if (O) { const q = new Build(); for (const z of [-1, 1]) { r.add(sph(O[3], 12, 9), '#fff', (O[4] || 0) + z * O[0], O[1], O[2]); q.add(sph(O[3] * .55, 8, 6), INK, (O[4] || 0) + z * O[0], 0, 0, 0, 0, 0, 1, 1, .5); } ojos = solid(q.geo(), { line: false, cast: false }); ojos.position.set(0, O[1], O[2] + O[3] * .82); } rot = solid(r.geo()); if (ojos) rot.add(ojos); rot.position.y = top + .14; }
  else b.add(cyl(.05, 1), MADERA, 0, top + .5, 0).add(rbox(1.35, .62, .1, .05), CREMA, 0, top + .95, 0).add(rbox(1.05, .12, .04, .02), '#e2382b', 0, top + 1.04, .07).add(rbox(.7, .1, .04, .02), '#8a7f75', 0, top + .84, .07);
  const m = solid(b.geo(), { recv: true }); Object.assign(m.userData, { rot, ojos, mx: O ? O[3] * .4 : 0 }); if (rot) m.add(rot); return m;
}

// ---------- personajes ----------
function muneco(ch, gorro) {
  if (Gente.es(ch)) return Object.assign(Gente.muneco(ch, gorro), ANIMO());
  const col = Motor.CHARS[ch].color, dk = '#' + new T3.Color(col).multiplyScalar(.7).getHexString(), root = new T3.Group(), J = { root, ch };
  const piel = { remedios: '#f7cfa4', kiko: '#fff8ec', manolo: '#7d4f35', lola: '#f3e7d0', paca: '#7ccb4a', nico: '#d8d0ca', dolores: '#f9bfd2', bartolo: '#cdb592' }[ch], pie = { remedios: '#5a2f1c', kiko: '#f2a324', manolo: '#2b1a2e', lola: '#4a3a30', paca: '#4f9a34', nico: '#8d8580', dolores: '#f2a324', bartolo: '#5c402c' }[ch];
  const body = new T3.Group(); root.add(body); J.body = body;
  const t = new Build().add(lathe([[0, .2], [.42, .22], [.47, .45], [.4, .85], [.24, 1.12], [0, 1.16]]), col);
  if (ch === 'remedios') { t.add(tor(.44, .05), CREMA, 0, .3, 0, Math.PI / 2).add(sph(.09), CREMA, 0, 1.02, .28); for (let k = 0; k < 9; k++) t.add(sph(.05, 6, 5), '#e7c8ff', Math.sin(k * 2.1) * .43, .45 + (k % 3) * .17, Math.cos(k * 2.1) * .42); }
  if (ch === 'kiko') t.add(prism([[-.12, .5], [.12, .5], [.2, 1.02], [-.2, 1.02]], .06, .03), '#fff8ec', 0, 0, .36).add(tor(.4, .05), '#ffc93c', 0, .36, 0, Math.PI / 2).add(sph(.22), '#fff8ec', 0, .5, -.45, .6, 0, 0, .7, 1.7, .7);
  if (ch === 'manolo') t.add(prism([[-.14, .55], [.14, .55], [.2, 1.02], [-.2, 1.02]], .06, .03), CREMA, 0, 0, .36).add(prism([[-.05, .5], [.05, .5], [.07, .95], [-.07, .95]], .05, .02), '#e2382b', 0, 0, .42);
  if (ch === 'lola') t.add(prism([[-.1, .45], [.1, .45], [.18, 1], [-.18, 1]], .06, .03), piel, 0, 0, .36).add(sph(.045, 6, 5), '#ffc93c', .17, .62, .44).add(sph(.045, 6, 5), '#ffc93c', .17, .45, .46);
  if (ch === 'paca') { t.add(sph(.36), '#e9f7a8', 0, .6, .17, 0, 0, 0, .9, 1.05, .75); for (let k = 0; k < 9; k++) t.add(sph(.055, 8, 6), '#fff', Math.sin(k * .7) * .3, 1.02 - Math.cos(k * .7) * .05, Math.cos(k * .7) * .3); }
  if (ch === 'nico') t.add(prism([[-.13, .5], [.13, .5], [.2, 1.02], [-.2, 1.02]], .06, .03), CREMA, 0, 0, .36).add(prism([[-.17, .1], [-.17, -.1], [0, 0]], .06, .03), '#7a3fb0', 0, .98, .42).add(prism([[.17, .1], [.17, -.1], [0, 0]], .06, .03), '#7a3fb0', 0, .98, .42).add(sph(.14), '#fff', 0, .42, -.46);
  if (ch === 'dolores') { for (let k = 0; k < 12; k++) t.add(sph(.13, 8, 6), k % 2 ? '#fff' : '#ffd9e6', Math.sin(k * .5236) * .3, 1.03, Math.cos(k * .5236) * .28); for (let k = -1; k <= 1; k++) t.add(sph(.2), '#fff', k * .2, .55, -.46, .7, 0, k * -.4, .6, 1.8, .6); }
  if (ch === 'bartolo') t.add(sph(.33), '#e8d5b5', 0, .62, .19, 0, 0, 0, .85, 1.05, .75).add(tor(.41, .05), '#fff3da', 0, .8, 0, Math.PI / 2);
  body.add(solid(t.geo()));
  for (const s of [-1, 1]) {
    const f = new T3.Group(); f.position.set(s * .2, .2, 0); f.add(solid(new Build().add(cyl(.09, .22), piel, 0, 0, 0).add(sph(.17), pie, 0, -.1, .07, 0, 0, 0, 1, .62, 1.4).geo())); root.add(f); J[s < 0 ? 'fI' : 'fD'] = f;
    const a = new T3.Group(); a.position.set(s * .36, .95, 0); a.rotation.z = s * .35; a.add(solid(new Build().add(rbox(.2, .5, .2, .1), dk, 0, -.2, 0).add(sph(.14), ch === 'manolo' ? '#4c2c1b' : ch === 'dolores' ? '#fff' : piel, 0, -.5, 0).geo())); body.add(a); J[s < 0 ? 'bI' : 'bD'] = a;
  }
  const H = new T3.Group(); H.position.y = 1.08; body.add(H); J.head = H;
  const h = new Build(), Y = .48; let ey = Y + .06, ex = .2, ez = .43, er = .145, iris = '#3a2a20';
  if (ch === 'remedios') {
    h.add(sph(.52, 22, 16), piel, 0, Y, 0, 0, 0, 0, 1, .95, .94).add(sph(.55, 20, 14), '#d8d3e6', 0, Y + .09, -.09, 0, 0, 0, 1.02, .96, .92).add(sph(.27), '#c5bedb', 0, Y + .66, -.08).add(tor(.17, .05), col, 0, Y + .47, -.07, Math.PI / 2).add(sph(.1), '#efae8c', 0, Y - .06, .52);
    for (const s of [-1, 1]) h.add(sph(.09, 8, 6), '#f29b8c', s * .34, Y - .14, .37, 0, 0, 0, 1, .7, .4).add(sph(.06, 8, 6), '#ffc93c', s * .52, Y - .16, .02);
    h.add(rbox(.26, .05, .05, .02), '#a3304a', 0, Y - .27, .46);
    const g = new Build(); for (const s of [-1, 1]) g.add(tor(.185, .035), INK, s * .21, 0, 0); g.add(rbox(.09, .04, .04, .01), INK, 0, .02, 0); J.gafas = new T3.Group(); J.gafas.position.set(0, ey, ez + .13); J.gafas.add(solid(g.geo(), { line: false })); H.add(J.gafas);
  } else if (ch === 'kiko') {
    h.add(sph(.47, 22, 16), piel, 0, Y, 0, 0, 0, 0, 1, 1.06, .96).add(new T3.ConeGeometry(.17, .36, 14), '#ffb01f', 0, Y - .06, .58, Math.PI / 2).add(sph(.1), '#e2382b', -.07, Y - .28, .44, 0, 0, 0, .8, 1.35, .8).add(sph(.1), '#e2382b', .07, Y - .28, .44, 0, 0, 0, .8, 1.35, .8); ez = .39;
    const c = new Build(); [[-.02, .1, .24], [-.22, .16, .02], [-.12, .13, -.22]].forEach(([, r, z]) => c.add(sph(r + .07), '#e2382b', 0, r + .06, z, 0, 0, 0, .55, 1.25, 1)); J.cresta = new T3.Group(); J.cresta.position.set(0, Y + .4, 0); J.cresta.add(solid(c.geo())); H.add(J.cresta);
  } else if (ch === 'manolo') {
    h.add(sph(.54, 22, 16), piel, 0, Y, 0, 0, 0, 0, 1.03, .92, .92).add(sph(.33), '#e9b893', 0, Y - .18, .33, 0, 0, 0, 1.15, .78, .85).add(sph(.24), '#4c2c1b', 0, Y + .46, .1, 0, 0, 0, 1.3, .6, 1).add(tor(.1, .028), '#ffc93c', 0, Y - .22, .62).add(rbox(.3, .045, .05, .02), '#5a2f1c', 0, Y - .37, .52); ey = Y + .12; ez = .42;
    for (const s of [-1, 1]) h.add(sph(.055, 8, 6), '#4c2c1b', s * .12, Y - .1, .6).add(new T3.ConeGeometry(.1, .46, 12), '#fff3da', s * .62, Y + .5, 0, 0, 0, s * -.35).add(sph(.12), '#fff3da', s * .54, Y + .28, 0, 0, 0, 0, 1.3, 1, 1).add(sph(.16), piel, s * .62, Y + .08, -.05, 0, 0, s * -.3, 1.3, .6, .5);
    J.humo = [-1, 1].map(s => { const p = new T3.Mesh(sph(.12, 10, 8), new T3.MeshBasicMaterial({ color: '#fff', transparent: true, opacity: 0 })); p.userData.s = s; H.add(p); return p; });
  } else if (ch === 'paca') {
    h.add(sph(.54, 22, 16), piel, 0, Y - .04, 0, 0, 0, 0, 1.08, .78, .95).add(rbox(.62, .05, .06, .02), '#2f6b2a', 0, Y - .16, .48); ey = Y + .36; ex = .25; ez = .16; er = .17;
    for (const s of [-1, 1]) h.add(sph(.215), piel, s * ex, ey - .03, ez - .07).add(sph(.1, 8, 6), '#ff9d8a', s * .4, Y - .1, .33, 0, 0, 0, 1, .7, .5).add(sph(.025, 6, 5), '#2f6b2a', s * .06, Y + .06, .51);
    J.papada = solid(new Build().add(sph(.3, 16, 12), '#e9f7a8').geo()); J.papada.position.set(0, Y - .36, .3); J.papada.scale.setScalar(.45); H.add(J.papada);
  } else if (ch === 'nico') {
    h.add(sph(.47, 22, 16), piel, 0, Y, 0, 0, 0, 0, 1, .98, .94).add(sph(.2), '#fffaf4', -.12, Y - .15, .34, 0, 0, 0, 1, .8, .8).add(sph(.2), '#fffaf4', .12, Y - .15, .34, 0, 0, 0, 1, .8, .8).add(sph(.065), '#ff8fa8', 0, Y - .04, .5, 0, 0, 0, 1.3, .9, .8).add(rbox(.075, .13, .04, .015), '#fff', -.042, Y - .32, .46).add(rbox(.075, .13, .04, .015), '#fff', .042, Y - .32, .46); er = .15;
    J.orejas = [-1, 1].map(s => { const g = new T3.Group(); g.position.set(s * .2, Y + .38, -.02); g.add(solid(new Build().add(sph(.15), piel, 0, .36, 0, 0, 0, 0, 1, 2.9, .6).add(sph(.09), '#ffb3c4', 0, .36, .07, 0, 0, 0, 1, 3.2, .4).geo())); g.rotation.z = s * -.14; g.userData.s = s; H.add(g); return g; });
  } else if (ch === 'dolores') {
    const q = J.cuello = solid(new Build().add(cyl(.13, 1, .11), piel, 0, .5, 0).geo()); q.position.set(0, 1.05, 0); q.scale.y = .39; body.add(q); J.alto = .16;
    h.add(sph(.38, 20, 14), piel, 0, Y, 0, 0, 0, 0, 1, .92, .98).add(sph(.2), '#f2a324', 0, Y - .08, .4, 0, 0, 0, 1.15, .42, 1.15); ex = .17; ey = Y + .1; ez = .27; er = .15;
    for (let k = -1; k <= 1; k++) h.add(sph(.09), '#fff', k * .11, Y + .47, -.06, 0, 0, k * -.45, .8, 2.1, .8); for (const s of [-1, 1]) for (let k = 0; k < 3; k++) h.add(rbox(.03, .13, .03, .01), INK, s * (ex + .06 + k * .045), ey + .14 - k * .035, ez + .06, 0, 0, s * (-.3 - k * .35));
  } else if (ch === 'bartolo') {
    h.add(sph(.52, 22, 16), piel, 0, Y, 0, 0, 0, 0, 1.03, .9, .92).add(sph(.36), '#8a6a4a', 0, Y + .3, -.1, 0, 0, 0, 1.25, .75, 1.1).add(sph(.1), '#3a2620', 0, Y - .06, .5, 0, 0, 0, 1.3, .85, .7).add(tor(.17, .022, Math.PI), '#5a3a28', 0, Y - .13, .47, 0, 0, Math.PI); ez = .4; ey = Y + .07; ex = .21; er = .13;
    for (const s of [-1, 1]) h.add(sph(.2), '#6b4a32', s * .25, Y + .03, .34, 0, 0, s * .5, .85, 1.15, .5); for (let k = -2; k <= 2; k++) h.add(sph(.09, 8, 6), '#8a6a4a', k * .13, Y + .44, .3 - Math.abs(k) * .05, 0, 0, k * -.25, .7, 1.4, .7);
    J.guino = solid(new Build().add(sph(er * 1.3), '#6b4a32', ex, ey, ez + .02).add(rbox(.2, .035, .03, .01), INK, ex, ey - .01, ez + er * 1.38).geo(), { line: false, cast: false }); J.guino.visible = false; H.add(J.guino);
  } else {
    h.add(sph(.46, 22, 16), piel, 0, Y, 0, 0, 0, 0, .95, 1.06, .92).add(sph(.3), '#fffaf0', 0, Y - .2, .3, 0, 0, 0, .9, .85, .95).add(sph(.06), '#d97b7b', 0, Y - .07, .58, 0, 0, 0, 1.5, .8, .7).add(new T3.ConeGeometry(.11, .36, 10), '#cdb48c', 0, Y - .56, .36, Math.PI).add(rbox(.2, .04, .05, .02), '#8a4a4a', 0, Y - .26, .55).add(sph(.2), '#cdb48c', 0, Y + .46, .14, 0, 0, 0, 1, .7, 1); ex = .21; er = .15; iris = '#1f8a5a';
    for (const s of [-1, 1]) h.add(tor(.26, .075, 2.4, 14), '#a88a5e', s * .2, Y + .5, -.18, 0, Math.PI / 2, s * .2).add(sph(.16), piel, s * .55, Y + .06, -.04, 0, 0, s * -.45, 1.5, .55, .45);
  }
  for (const s of [-1, 1]) h.add(sph(er), '#fff', s * ex, ey, ez);
  H.add(solid(h.geo()));
  const pu = new T3.Group(), pb = new Build(); for (const s of [-1, 1]) pb.add(sph(er * .62, 10, 8), iris, s * ex, 0, 0, 0, 0, 0, 1, 1.05, .5).add(sph(er * .36, 8, 6), '#120c14', s * ex, 0, er * .24, 0, 0, 0, 1, 1.05, .5).add(sph(er * .16, 6, 5), '#fff', s * ex + .035, .04, er * .38); pu.position.set(0, ey, ez + er * .8); pu.add(solid(pb.geo(), { line: false })); H.add(pu); J.ojos = pu; J.ojosX = 0;
  const bo = { remedios: [-.27, .46], kiko: [-.2, .46], manolo: [-.37, .52], lola: [-.27, .53], paca: [-.17, .47], nico: [-.27, .43], dolores: [-.17, .38], bartolo: [-.24, .46] }[ch]; J.boca = solid(new Build().add(sph(.11, 10, 8), '#5a1524', 0, 0, 0, 0, 0, 0, 1.25, 1, .5).add(sph(.06, 8, 6), '#ff7f8f', 0, -.05, .03, 0, 0, 0, 1.2, .6, .5).geo(), { line: false, cast: false }); J.boca.position.set(0, Y + bo[0], bo[1]); J.boca.visible = false; H.add(J.boca);
  const lb = new Build(); for (const s of [-1, 1]) lb.add(sph(er * 1.1), ch === 'bartolo' ? '#6b4a32' : piel, s * ex, ey, ez + .015).add(rbox(er * 1.5, .03, .03, .01), INK, s * ex, ey - .02, ez + er * 1.08); J.lid = solid(lb.geo(), { line: false, cast: false }); J.lid.visible = false; H.add(J.lid);
  // párpados: medio cerrados dan cara de pillo; `ceja` los mueve según el ánimo
  J.cejas = [-1, 1].map(s => { const g = new T3.Group(); g.position.set(s * ex, ey + er * 1.15, ez + er * .62); g.add(solid(new Build().add(rbox(.27, .075, .1, .03), ch === 'remedios' ? '#b9b1d3' : ch === 'kiko' ? '#c22a20' : { manolo: '#2f1a10', paca: '#4f9a34', nico: '#8d8580', dolores: '#c22f6e', bartolo: '#3f2a1c' }[ch] || '#a88a5e').geo(), { line: false })); g.userData.s = s; H.add(g); return g; });
  const pap = solid(new Build().add(rbox(.46, .58, .03, .01), '#fffbe9').add(rbox(.3, .05, .02, .005), '#a89f8b', 0, .17, .02).add(rbox(.3, .035, .02, .005), '#cfc5ad', 0, .06, .02).add(rbox(.3, .035, .02, .005), '#cfc5ad', 0, -.02, .02).add(sph(.07), '#e2382b', .1, -.17, .03, 0, 0, 0, 1, 1, .4).geo()); pap.position.set(-.06, -.74, .16); pap.rotation.set(1.2, 0, .12); pap.visible = false; J.bD.add(pap); J.papel = pap;
  if (J.alto) { H.position.y += J.alto; H.userData.y = H.position.y; } if (gorro) ponGorro(J, gorro);
  root.traverse(o => { if (o.isMesh) o.frustumCulled = false; });
  return Object.assign(J, ANIMO());
}
const ANIMO = () => ({ tic: false, animo: 'normal', anda: 0, fase: Math.random() * 6, ticT: 0, gesto: null, gT: 0, sq: 0, sv: 0, plano: 0, parp: 1 });
const ANDAR = { remedios: [21, .05], kiko: [18, .15], manolo: [12, .12], lola: [14, .3], paca: [13, .34], nico: [20, .24], dolores: [16, .12], bartolo: [8, .05] }; // ritmo y bote al caminar
const DURA = { baila: 1.8, bosteza: 1.6, reloj: 1.7, salta: .8, saluda: 1.4, come: 1.5 };
function mover(J, t, dt) {
  const k = J.anda, AN = J.D?.paso || ANDAR[J.ch], w = Math.sin(t * AN[0]), L = T3.MathUtils.lerp, f = t + J.fase; let bdx = -w * k * .8, bix = w * k * .8, bdz = .35, biz = -.35, hx = Math.sin(f * 1.7) * .03, hz = Math.sin(f * 1.1) * .04, hy = 0, by = Math.abs(w) * k * AN[1] + Math.sin(f * 2.4) * .012, ox = 0, oy = 0, ceja = -.12, alt = 0;
  J.fI.rotation.x = w * k * .9; J.fD.rotation.x = -w * k * .9;
  if (J.papel.visible) { bdx = -1.15; bdz = -.1; }
  if (J.habla) { hx += Math.sin(t * 13) * .05; bix = -.7 + Math.sin(t * 7) * .3; biz = -.6; }
  if (J.animo === 'feliz') { by += Math.abs(Math.sin(t * 9)) * .28; bix = -2.7; bdx = -2.7; hz += Math.sin(t * 9) * .12; ceja = .1; alt = .05; }
  if (J.animo === 'triste') { hx += .42; ceja = -.42; bix = bdx = .15; }
  if (J.animo === 'enfado') { ceja = .5; hx += .1; bix = -1.4; hz += Math.sin(t * 40) * .025; }
  if (J.animo === 'duda') { hz += .2; ceja = .3; alt = .05; bix = -2.1; biz = -.15; }
  let boca = J.habla ? .35 + Math.abs(Math.sin(t * 17)) * .8 : 0, ojo = 1, ry = 0;
  if (J.animo === 'feliz') boca = .9; if (J.animo === 'enfado') boca = .7;
  if (J.animo === 'susto') { ojo = .5; boca = 1.3; bix = bdx = -2.9 + Math.sin(t * 45) * .12; ceja = -.3; alt = .13; by += .05; J.body.position.x = Math.sin(t * 60) * .025; } else J.body.position.x = 0;
  if (J.gesto) { // payasadas sueltas; ninguna se parece al gesto de mentir
    const g = J.gesto, u = (J.gT += dt) / DURA[g], e = Math.sin(Math.min(1, u) * Math.PI);
    if (u >= 1 || k || J.tic || J.habla) { J.gesto = null; J.papel.scale.setScalar(1); }
    else if (g === 'baila') { hz += Math.sin(t * 11) * .22 * e; by += Math.abs(Math.sin(t * 11)) * .16 * e; bix = -1.6 + Math.sin(t * 11) * .9; bdx = -1.6 - Math.sin(t * 11) * .9; ry = Math.sin(t * 5.5) * .5 * e; }
    else if (g === 'bosteza') { boca = 1.6 * e; hx -= .3 * e; bdx = -2.2 * e; J.lid.visible = true; ojo = 0; }
    else if (g === 'reloj') { bix = -1.5; biz = .3; hx += .25; hz -= .12; by += Math.max(0, Math.sin(t * 16)) * .03; }
    else if (g === 'salta') { by += e * .55; bix = bdx = -2.4 * e; ry = u * 6.283; }
    else if (g === 'saluda') { bix = -2.8; biz = -.5 + Math.sin(t * 14) * .45; boca = .6; }
    else if (g === 'come') { bdx = -2.05; bdz = .35; boca = Math.abs(Math.sin(t * 16)) * 1.1; J.papel.scale.setScalar(Math.max(.01, 1 - u * 1.25)); }
  }
  if ((J.parp -= dt) < 0) J.parp = 1.6 + Math.random() * 3; const cierra = J.parp < .11 || J.gesto === 'bosteza' || J.plano > .3; J.lid.visible = cierra; J.ojos.visible = !cierra; J.ojos.scale.set(ojo || 1, ojo || 1, 1);
  J.boca.visible = boca > .08; J.boca.scale.set(.9 + boca * .15, Math.max(.05, boca), 1); J.body.rotation.y = ry;
  J.sv += (-230 * J.sq - 11 * J.sv) * dt; J.sq = T3.MathUtils.clamp(J.sq + J.sv * dt, -.55, .5); if (J.plano > 0) { J.plano -= dt; J.sq = -.72; J.sv = 0; if (J.plano <= 0) J.sv = 9; } J.body.scale.set(1 - J.sq * .6, 1 + J.sq, 1 - J.sq * .6);
  const c = J.tic ? (J.ticT += dt) % 2.1 : 0, on = J.tic && c < 1.25, p = on ? Math.sin(c / 1.25 * Math.PI) : 0;
  if (J.D) ({ bdx = bdx, bix = bix, bdz = bdz, biz = biz, hx = hx, hy = hy, hz = hz, ox = ox } = Gente.cara(J, on, p, c, t));
  else if (J.gafas) { J.gafas.position.y = .54 + (on ? Math.sin(c * 16) * .05 * p : 0); J.gafas.rotation.z = on ? Math.sin(c * 11) * .14 * p : 0; if (on) { bix = -2.55 * p; biz = .42 * p; } }
  if (J.cresta) { J.cresta.rotation.z = on ? Math.sin(c * 24) * .75 * p : Math.sin(f * 2) * .04; J.cresta.scale.y = 1 + p * .45; }
  if (J.humo) J.humo.forEach(m => { const u = on ? c / 1.25 : 1; m.material.opacity = on ? (1 - u) * .95 : 0; m.position.set(m.userData.s * (.14 + u * .85), .36 + u * .5, .62 + u * .3); m.scale.setScalar(.6 + u * 2.1); });
  if (J.ch === 'lola' && on) { ox = .085 * Math.min(1, p * 2); oy = .05 * p; hy = .5 * Math.min(1, p * 1.6); }
  if (J.ch === 'manolo' && on) hx -= .16 * p;
  if (J.papada) J.papada.scale.setScalar(.45 + p * 1.05 + (J.habla ? Math.abs(Math.sin(t * 13)) * .1 : 0));
  if (J.orejas) J.orejas.forEach(g => { const s = g.userData.s; g.rotation.z = s * -.14 + Math.sin(f * 2 + s) * .03 + (s > 0 ? -2.1 * Math.min(1, p * 1.8) : 0); });
  if (J.cuello) { const e = -.38 * Math.min(1, p * 1.8); J.head.position.y = J.head.userData.y + e; J.cuello.scale.y = .39 + e; }
  if (J.guino) J.guino.visible = on;
  const q = Math.min(1, dt * 14), go = (o, a, v) => { o[a] = L(o[a], v, q); };
  go(J.bD.rotation, 'x', bdx); go(J.bI.rotation, 'x', bix); go(J.bD.rotation, 'z', bdz); go(J.bI.rotation, 'z', biz); go(J.head.rotation, 'x', hx); go(J.head.rotation, 'z', hz); go(J.head.rotation, 'y', hy); go(J.ojos.position, 'x', ox);
  J.ojos.position.y += ((J.ojosY ??= J.ojos.position.y) + oy - J.ojos.position.y) * q; J.body.position.y = by; for (const e of J.cejas) { e.rotation.z = L(e.rotation.z, e.userData.s * ceja, q); e.position.y = L(e.position.y, (e.userData.y ??= e.position.y) + alt, q); }
}

// ---------- poli, plátano, dados y dibujos de las jugarretas ----------
function perro() { // Agente Chusco, el perro policía
  const root = new T3.Group(), az = '#2458b8', pe = '#c98b4e', t = new Build().add(rbox(.8, .8, 1.25, .28), az, 0, .75, 0).add(sph(.42), pe, 0, 1.45, .62).add(sph(.25), '#f0cf9f', 0, 1.33, .97).add(sph(.1), INK, 0, 1.42, 1.2).add(cyl(.42, .2, .46), az, 0, 1.86, .58).add(cyl(.5, .07), '#173d85', 0, 1.77, .68).add(sph(.09), '#ffc93c', 0, 1.88, 1).add(sph(.12), '#ffc93c', .2, .85, .62).add(cyl(.09, .5), pe, 0, 1.25, -.72, -.7);
  for (const s of [-1, 1]) t.add(sph(.2), '#8a5a2d', s * .42, 1.42, .55, 0, 0, s * .3, .55, 1.4, .8).add(sph(.1), '#fff', s * .17, 1.55, .96).add(sph(.055), INK, s * .16, 1.55, 1.05);
  root.add(solid(t.geo())); const J = { root, pat: [], anda: 0 }; for (const [x, z] of [[-.26, .4], [.26, .4], [-.26, -.42], [.26, -.42]]) { const g = new T3.Group(); g.position.set(x, .45, z); g.add(solid(new Build().add(rbox(.24, .5, .26, .1), pe, 0, -.2, 0).geo())); root.add(g); J.pat.push(g); } return J;
}
function moverPoli(J, t) { J.pat.forEach((g, k) => g.rotation.x = J.anda * Math.sin(t * 16 + (k % 3 ? 0 : Math.PI)) * .8); J.root.scale.y = 1 + Math.sin(t * 3) * .015; }
function platano(b) { for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2 + .6; for (let j = 0; j < 8; j++) { const u = j / 2.3, q = .1 + u * .2; b.add(sph(.2 - u * .03, 10, 8), j === 7 ? '#8a6a1e' : '#ffd62e', Math.sin(a) * q, .72 - u * u * .062, Math.cos(a) * q); } } b.add(cyl(.15, .5, .12), '#fff0b0', 0, .95, 0).add(sph(.13), '#fff0b0', 0, 1.2, 0); }
function dado(n) { // la cara +z enseña n
  const b = new Build().add(rbox(.82, .82, .82, .16), '#fffdf4'), P = { 1: [[0, 0]], 2: [[-1, 1], [1, -1]], 3: [[-1, 1], [0, 0], [1, -1]], 4: [[-1, 1], [1, -1], [1, 1], [-1, -1]], 5: [[-1, 1], [1, -1], [1, 1], [-1, -1], [0, 0]], 6: [[-1, 1], [1, -1], [1, 1], [-1, -1], [-1, 0], [1, 0]] };
  const l = [0, 2, 3, 1, 1, 3, 2][n]; const pip = (x, y, z) => b.add(sph(.09, 10, 6), n === 1 && z > .3 ? '#e2382b' : INK, x, y, z, 0, 0, 0, Math.abs(x) > .3 ? .25 : 1, Math.abs(y) > .3 ? .25 : 1, Math.abs(z) > .3 ? .25 : 1);
  for (const [x, y] of P[n]) pip(x * .22, y * .22, .4); for (const [x, y] of P[l]) pip(x * .22, .4, y * .22); for (const [x, y] of P[7 - l === n || 7 - l === 7 - n ? l : [0, 3, 1, 2, 2, 1, 3][n]]) { pip(.4, x * .22, y * .22); pip(-.4, x * .22, y * .22); } for (const [x, y] of P[7 - n]) pip(x * .22, y * .22, -.4); return solid(b.geo());
}
const DIBUJO = {
  dados: b => { for (const [x, y, z, n] of [[-.42, .35, .1, 6], [.42, .75, -.2, 5]]) { b.add(rbox(.82, .82, .82, .16), n > 5 ? '#fffdf4' : '#ff8f8a', x, y, z); const P = n > 5 ? [[-1, 1], [1, -1], [1, 1], [-1, -1], [-1, 0], [1, 0]] : [[-1, 1], [1, -1], [1, 1], [-1, -1], [0, 0]]; for (const [u, v] of P) b.add(sph(.085, 8, 6), INK, x + u * .22, y + v * .22, z + .4); } },
  mangar: b => b.add(sph(.62), '#b98a52', 0, .55, 0, 0, 0, 0, 1, .95, .9).add(cyl(.2, .3, .34), '#b98a52', 0, 1.2, 0).add(tor(.24, .06), '#e2382b', 0, 1.1, 0, Math.PI / 2).add(cyl(.3, .08), '#ffc93c', 0, .6, .56, Math.PI / 2).add(cyl(.19, .1), '#e0a52c', 0, .6, .58, Math.PI / 2),
  cascara: b => platano(b),
  marron: b => { [[.62, .25], [.46, .58], [.29, .86]].forEach(([r, y]) => b.add(sph(r), '#8a5230', 0, y, 0, 0, 0, 0, 1, .5, 1)); b.add(new T3.ConeGeometry(.16, .35, 12), '#8a5230', .03, 1.12, 0, 0, 0, -.3); for (const s of [-1, 1]) b.add(sph(.13), '#fff', s * .17, .66, .42).add(sph(.07), INK, s * .16, .66, .53); },
  liar: b => { b.add(cyl(.06, 1), CREMA, 0, .25, 0).add(cyl(.55, .22), '#ff5f8f', 0, 1, 0, Math.PI / 2).add(tor(.38, .06), '#fff', 0, 1, .12).add(tor(.17, .06), '#fff', 0, 1, .12); },
  cambiazo: b => { for (const [x, c] of [[-.5, '#e2382b'], [.5, '#2467c9'], [0, '#ffc93c']]) b.add(cyl(.38, .75, .26), c, x, .5 + (x ? 0 : .5), x ? 0 : -.1).add(tor(.38, .05), CREMA, x, .16 + (x ? 0 : .5), x ? 0 : -.1, Math.PI / 2); b.add(sph(.15), '#fff', 0, .16, .5); }
};

// ---------- escena ----------
// Quitar algo del pueblo no basta: la tarjeta gráfica se queda con ello hasta que se le dice que lo suelte. Lo compartido (`comun`) se queda.
const tira = (...L) => { for (const o of L) { if (!o) continue; o.parent?.remove(o); o.traverse(x => { if (x.isSprite) { x.material.map?.dispose(); x.material.dispose(); } else if (x.isMesh) { if (!x.geometry.userData.comun) x.geometry.dispose(); if (![toon, flat, line].includes(x.material)) x.material.dispose(); } }); } };
const ARO = new T3.RingGeometry(.5, .68, 28); ARO.userData.comun = true; ARO.rotateX(-Math.PI / 2); // disco del color de cada cual bajo su ficha
class Escena {
  constructor(cv) {
    const R = this.R = new T3.WebGLRenderer({ canvas: cv, antialias: true, powerPreference: 'high-performance' });
    this.q = Math.min(devicePixelRatio || 1, 2); R.shadowMap.enabled = true; R.shadowMap.type = T3.PCFSoftShadowMap;
    const S = this.S = new T3.Scene(); this.C = new T3.PerspectiveCamera(40, 1, .3, 200);
    S.add(new T3.HemisphereLight('#ffffff', '#ffd9a8', .5));
    const sol = this.sol = new T3.DirectionalLight('#fff2d6', .62); sol.castShadow = true; sol.shadow.mapSize.set(1024, 1024); sol.shadow.bias = -.001; sol.shadow.normalBias = .05; Object.assign(sol.shadow.camera, { left: -8, right: 8, top: 9, bottom: -6, near: 5, far: 60 }); S.add(sol, sol.target);
    this.mundo(); this.T = []; this.P = []; this.act = []; this.an = []; this.giro = 0; this.toque = 0; this.pie = 0; this.vista = { a: .3, r: 40, h: 16, y: 1.6, f: 40 }; this.v = { ...this.vista }; this.t = 0; this.poblar();
    // Sin tarjeta gráfica pinta el procesador: nitidez mínima, sin sombra y con huecos entre imágenes para que los botones respondan.
    const gl = R.getContext(), info = gl.getExtension('WEBGL_debug_renderer_info');
    this.suave = /swiftshader|llvmpipe|softpipe|software|basic render/i.test(String(info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : '')) && !location.search.includes('entero');
    this.pinta = 0; if (this.suave) { this.q = .5; sol.castShadow = false; }
    this.nubes = []; for (let k = 0; k < 9; k++) { const b = new Build(); for (let j = 0; j < 4; j++) b.add(sph(1 - Math.abs(j - 1.5) * .22, 12, 9), '#ffffff', (j - 1.5) * 1.05, (j % 2) * .3, 0, 0, 0, 0, 1, .75, .8); const n = solid(b.geo(), { flat: true }); const a = k / 9 * 6.28; n.position.copy(en(a, 31 + k % 3 * 5, -3 + (k * 7 % 5) * 2.7)); n.rotation.y = a; n.scale.setScalar(1.1 + k % 3 * .4); S.add(n); this.nubes.push(n); } this.montaNoche();
    let x0 = null; cv.addEventListener('pointerdown', e => { x0 = e.clientX; this.mov = 0; cv.setPointerCapture(e.pointerId); }); cv.addEventListener('pointermove', e => { if (x0 == null) return; const d = e.clientX - x0; x0 = e.clientX; this.mov += Math.abs(d); this.giro -= d * .008; this.toque = 3; });
    cv.addEventListener('pointerup', e => { x0 = null; if (this.mov < 8) this.alTocar?.(e.clientX, e.clientY); }); cv.addEventListener('pointercancel', () => x0 = null);
    addEventListener('resize', () => this.tam()); this.tam(); let last = performance.now(), lentos = 0;
    const loop = n => { requestAnimationFrame(loop); const raw = (n - last) / 1000, dt = Math.min(.05, raw); last = n; if (raw > .042 && raw < 5) { lentos += Math.min(15, raw / .033); if (lentos > 70 && this.aligera(raw > .07)) lentos = 0; } else lentos = Math.max(0, lentos - .5); if (!this.parado) this.cuadro(dt); };
    requestAnimationFrame(loop);
  }
  // Si va lento, baja la nitidez (treinta imágenes por segundo estables no es ir lento); si aun así no llega a 14 imágenes por segundo, quita la sombra y baja un poco más.
  aligera(mucho) {
    if (this.q > 1) this.q = Math.max(1, this.q * .75);
    else if (!mucho) return false;
    else if (this.sol.castShadow) this.sol.castShadow = false;
    else if (this.q > .5) this.q = Math.max(.5, this.q * .7);
    else return false;
    this.tam(); return true;
  }
  tam() { const w = innerWidth, h = innerHeight; this.R.setPixelRatio(this.q); this.R.setSize(w, h, false); this.C.aspect = w / h; this.sw = w; this.sh = h; if (this.parado) this.cuadro(0); }
  mundo() {
    const b = new Build(), S = this.S;
    const cielo = this.cielo = new T3.Mesh(new T3.SphereGeometry(90, 24, 16), new T3.ShaderMaterial({ side: T3.BackSide, depthWrite: false, vertexShader: 'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 p;void main(){float k=smoothstep(-.55,.45,normalize(p).y);gl_FragColor=vec4(mix(vec3(.62,.93,.95),vec3(.10,.62,.82),k),1.);}' })); S.add(cielo);
    b.add(cyl(13.9, .5, 13.9, 72), '#7ccb5a', 0, -.3, 0).add(lathe([[0, -7], [2, -6.3], [4.6, -4.4], [9, -2.6], [13, -1.3], [13.8, -.5]], 40), '#b8743f').add(lathe([[0, -7.4], [1.4, -6.9], [3.4, -5.2], [6, -3.6]], 24), '#8f5530');
    b.add(cyl(13.25, .16, 13.25, 72), '#e9d3a4', 0, -.04, 0).add(cyl(10.45, .2, 10.45, 60), '#8ed468', 0, .0, 0);
    // plaza central: torre del reloj y árboles
    b.add(cyl(1.5, .5, 1.6, 24), '#cbb796', 0, .3, 0).add(rbox(1.7, 5, 1.7, .12), '#f4dfb8', 0, 2.8, 0).add(rbox(2, .25, 2, .08), '#c65a3c', 0, 4.3, 0).add(rbox(1.9, 1.7, 1.9, .12), '#fff3da', 0, 5.6, 0).add(new T3.ConeGeometry(1.75, 2, 4), '#c65a3c', 0, 7.4, 0, 0, Math.PI / 4).add(sph(.2), '#ffc93c', 0, 8.5, 0);
    for (let k = 0; k < 4; k++) { const a = k * Math.PI / 2, p = en(a, .97, 5.6); b.add(cyl(.62, .1, .62, 24), INK, p.x, p.y, p.z, Math.PI / 2, 0, -a).add(cyl(.54, .14, .54, 24), '#fffdf2', p.x, p.y, p.z, Math.PI / 2, 0, -a); const q = en(a, 1.06, 5.75); b.add(rbox(.07, .4, .07, .02), INK, q.x, q.y, q.z); const w = en(a, .86, 2.6); b.add(rbox(.5, .9, .5, .1), '#7a4a33', w.x, w.y, w.z); }
    for (let k = 0; k < 19; k++) { const a = k * 2.4 + .3, r = 2.7 + (k * 1.7) % 4, p = en(a, r); b.add(cyl(.12, .7), MADERA, p.x, .4, p.z).add(sph(.62, 12, 10), k % 3 ? '#4fae4a' : '#f59bb8', p.x, 1.25, p.z).add(sph(.42, 10, 8), k % 3 ? '#66c25a' : '#ffb9cf', p.x + .2, 1.6, p.z + .1); }
    S.add(solid(b.geo(), { recv: true, line: false }));
    // farolas entre casillas
    const f = new Build(); for (let k = 0; k < NC; k++) { const p = en(ang(k + .5), 13.45); f.add(cyl(.05, 1.5), '#40304a', p.x, .75, p.z).add(sph(.17, 10, 8), '#ffe28a', p.x, 1.6, p.z).add(cyl(.14, .1, .22, 10), '#40304a', p.x, 1.42, p.z); } S.add(solid(f.geo()));
    // salida y regalo
    const s = new Build(); for (const x of [-1, 1]) s.add(rbox(.34, 2.6, .34, .08), '#e2382b', x, 1.3, 0).add(sph(.24), '#ffc93c', x, 2.75, 0); s.add(rbox(2.6, .75, .3, .1), CREMA, 0, 2.35, .05).add(prism([[-.75, .1], [.35, .1], [.35, .3], [.8, 0], [.35, -.3], [.35, -.1], [-.75, -.1]], .1, .03), '#e2382b', 0, 2.35, .22); const sm = solid(s.geo()); sm.position.copy(en(0, 10.5)); S.add(sm);
    const g = new Build().add(rbox(1.5, 1.2, 1.5, .1), '#ff5f8f', 0, .7, 0).add(rbox(1.66, .34, 1.66, .08), '#ff86ab', 0, 1.36, 0).add(rbox(.3, 1.3, 1.56, .05), '#ffe28a', 0, .7, 0).add(rbox(1.56, 1.3, .3, .05), '#ffe28a', 0, .7, 0).add(rbox(.32, .4, 1.7, .05), '#ffc93c', 0, 1.37, 0).add(rbox(1.7, .4, .32, .05), '#ffc93c', 0, 1.37, 0); for (const x of [-1, 1]) g.add(tor(.3, .1), '#ffc93c', x * .33, 1.8, 0, 0, 0, 0, 1.1, .8, 1); this.regalo = solid(g.geo()); this.regalo.position.copy(en(Math.PI, 9.6)); this.regalo.rotation.y = Math.PI; S.add(this.regalo);
    this.losa = []; for (let i = 0; i < NC; i++) { const m = solid(new Build().add(rbox(3.15, .16, 2.3, .1), '#ffffff').geo(), { cast: false, recv: true }); m.material = new T3.MeshToonMaterial({ gradientMap: grad, color: { salida: '#ffc93c', calabozo: '#8fa0b3', callejon: '#6b5a8c', regalo: '#ff9fc0', comisaria: '#5aa2ee' }[Motor.ESP[i]] || '#fff3da' }); m.position.copy(en(ang(i), PIE + .05, .06)); m.rotation.y = ang(i); S.add(m); this.losa.push(m); }
    this.especiales();
  }
  // --- montar partida ---
  poner(G) {
    this.F?.forEach(f => tira(f)); this.F = [];
    this.recoge(); this.fiesta = 0; this.ocio = 0; this.visto = false;
    this.quitaDados(); (this.pla ??= []).forEach(b => tira(b)); this.pla = []; this.poli.root.position.copy(en(ang(G.poli), PIE - .9, .14)); this.poli.root.rotation.y = ang(G.poli) + .4; this.duelos = null;
    this.T.forEach(m => m && tira(m, m.userData.cartel)); [...this.P, ...this.act].forEach(j => tira(j.root)); this.G = G; this.T = []; this.P = []; this.act = [];
    G.P.forEach((q, p) => { const J = muneco(q.ch, q.gorro), A = muneco(q.ch, q.gorro); this.S.add(J.root, A.root); A.root.visible = false; J.root.scale.setScalar(.82); this.P.push(J); this.act.push(A); const aro = new T3.Mesh(ARO, new T3.MeshBasicMaterial({ color: Motor.CHARS[q.ch].color })); aro.position.y = .03; J.root.add(aro); J.root.visible = !q.out; this.situar(p); if (q.out) this.muere(p); });
    G.S.forEach((s, i) => { this.tienda(i); if (s.c) this.cascara(i, true); }); this.marcas();
  }
  sitio(p, pos) { if (this.G.P[p].preso) { const a = ang(pos) + (p - 1.5) * .06; return { v: en(a, CASA + .15, .35), a }; } const k = p - 1.5, a = ang(pos) + k * .052; return { v: en(a, PIE + .15 + (p % 2 ? .38 : -.38), .14), a }; }
  especiales() {
    const S = this.S, pon = (i, b, r = CASA) => { const m = solid(b.geo(), { recv: true }); m.position.copy(en(ang(i), r, .05)); m.rotation.y = ang(i); S.add(m); return m; };
    const c = new Build().add(rbox(2.7, .3, 2, .08), '#6d7c8e', 0, .15, 0).add(rbox(2.7, .35, 2, .1), '#6d7c8e', 0, 2.75, 0).add(rbox(2.6, 2.3, .2, .05), '#55616f', 0, 1.5, -.85); for (let k = 0; k < 7; k++) c.add(cyl(.07, 2.3, .07, 10), '#c3ced9', -1.2 + k * .4, 1.5, .85); for (let k = 0; k < 4; k++) for (const x of [-1.2, 1.2]) c.add(cyl(.07, 2.3, .07, 10), '#c3ced9', x, 1.5, -.7 + k * .45); c.add(rbox(2, .62, .15, .06), CREMA, 0, 3.15, .3).add(rbox(.34, .3, .12, .06), '#ffc93c', .9, 1.4, .95).add(tor(.12, .035), '#8a99a8', .9, 1.6, .95); pon(5, c);
    const k = new Build().add(rbox(2.7, 2.3, 1.8, .1), '#3f7fd6', 0, 1.2, 0).add(rbox(2.95, .25, 2.05, .08), CREMA, 0, 2.4, 0).add(rbox(.9, 1.5, .15, .05), '#1e3f77', 0, .85, .92).add(rbox(.5, .6, .12, .04), '#ffe28a', -.9, 1.3, .92).add(rbox(.5, .6, .12, .04), '#ffe28a', .9, 1.3, .92).add(prism(Array.from({ length: 10 }, (_, j) => { const a = j * Math.PI / 5, r = j % 2 ? .3 : .68; return [Math.sin(a) * r, Math.cos(a) * r]; }), .2, .05), '#ffc93c', 0, 3.25, 0); pon(15, k);
    { const cv = document.createElement('canvas'); cv.width = 256; cv.height = 72; const T = new T3.CanvasTexture(cv), pinta = () => { const x = cv.getContext('2d'); x.fillStyle = CREMA; x.fillRect(0, 0, 256, 72); x.fillStyle = INK; x.font = '44px "Titan One",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('CALABOZO', 128, 39, 240); T.needsUpdate = true; }; pinta(); document.fonts?.load('40px "Titan One"').then(pinta, () => {});
      const m = new T3.Mesh(new T3.PlaneGeometry(1.86, .5), new T3.MeshBasicMaterial({ map: T })); m.position.copy(en(ang(5), CASA + .4, 3.2)); m.rotation.y = ang(5); S.add(m); }
    this.luz = new T3.Mesh(sph(.24, 12, 10), new T3.MeshBasicMaterial({ color: '#f00' })); this.luz.position.copy(en(ang(15) + .1, CASA, 2.85)); S.add(this.luz);
    for (const i of [8, 17]) { const b = new Build().add(rbox(.5, 3, 1.8, .08), '#5a4a75', -1.15, 1.5, 0).add(rbox(.5, 3, 1.8, .08), '#5a4a75', 1.15, 1.5, 0).add(rbox(2.8, .5, 1.8, .08), '#6f5c90', 0, 3.1, 0).add(rbox(1.8, 2.8, .2, .02), '#1d1427', 0, 1.4, -.7).add(cyl(.42, .95, .46), '#8a99a8', -.42, .5, .5).add(cyl(.5, .14), '#aab7c4', -.42, 1.03, .5).add(rbox(.8, .6, .7, .06), '#b98a52', .45, .35, .4); for (const s of [-1, 1]) b.add(sph(.13), '#ffe28a', s * .2 + .1, 1.75, -.5).add(sph(.06), INK, s * .2 + .12, 1.75, -.39); pon(i, b); }
    this.poli = perro(); S.add(this.poli.root);
  }
  cascara(i, on) { if (this.pla[i]) { tira(this.pla[i]); this.pla[i] = null; } if (!on) return; const b = new Build(); platano(b); const m = this.pla[i] = solid(b.geo()); m.position.copy(en(ang(i) - .02, PIE + .95, .16)); m.rotation.y = ang(i); m.scale.setScalar(.95); this.S.add(m); this.anim(.5, k => m.position.y = .16 + Math.abs(Math.cos(k * 7)) * (1 - k) * 2); }
  marcas() { // cartel de «se busca» sobre quien huye
    this.P.forEach((J, p) => { const on = this.G.P[p].bus; if (on && !J.marca) { const c = document.createElement('canvas'); c.width = 256; c.height = 96; const x = c.getContext('2d'); x.fillStyle = '#e2382b'; x.strokeStyle = INK; x.lineWidth = 9; x.beginPath(); x.moveTo(20, 8); x.lineTo(236, 8); x.lineTo(236, 84); x.lineTo(20, 84); x.closePath(); x.fill(); x.stroke(); x.fillStyle = '#fff'; x.font = '40px "Titan One",sans-serif'; x.textAlign = 'center'; x.fillText('BUSCADO', 128, 60); J.marca = new T3.Sprite(new T3.SpriteMaterial({ map: new T3.CanvasTexture(c) })); J.marca.scale.set(1.7, .64, 1); J.marca.position.y = 2.75; J.root.add(J.marca); } if (J.marca) J.marca.visible = on; });
  }
  pasoPoli(seg) { const J = this.poli, a0 = Math.atan2(J.root.position.x, J.root.position.z), g = ang(this.G.poli); J.anda = 1; this.mirar('poli'); return this.anim(seg, k => { const z = a0 + Math.atan2(Math.sin(g - a0), Math.cos(g - a0)) * k; J.root.position.copy(en(z, PIE - .9, .14)); J.root.rotation.y = z + Math.PI / 2; if (k === 1) { J.anda = 0; J.root.rotation.y = z + .4; this.polvo(J.root.position, 2); } }); }
  salto(J, d, giro, seg = .7) { const a = J.root.position.clone(), alto = 2 + a.distanceTo(d) * .25; return this.anim(seg, k => { J.root.position.lerpVectors(a, d, k); J.root.position.y = .14 + Math.sin(k * Math.PI) * alto; J.root.rotation.y = giro + (1 - k) * 9; if (k === 1) { if (J.body) this.bote(J, -.55); this.polvo(d, 12); } }); }
  llevar(p) { const { v, a } = this.sitio(p, this.G.P[p].pos); this.mirar('sigue', p); return this.salto(this.P[p], v, a + .35, .8); }
  saltaPoli() { this.mirar('poli'); return this.salto(this.poli, en(ang(this.G.poli), PIE - .9, .14), ang(this.G.poli) + .4); }
  solo(p) { // primer plano de quien tira los dados
    const a = this.sitio(p, this.G.P[p].pos).a; this.P.forEach((J, k) => { J.root.visible = k === p; }); this.P[p].root.rotation.y = a; this.mirar('cara', a); this.caraA = a; }
  todos() { this.P.forEach((J, k) => J.root.visible = !this.G.P[k].out); }
  dados(x, y) {
    this.quitaDados(); const a = this.caraA ?? this.vista.a; this.dd = [x, y].map((n, k) => { const m = dado(n); m.position.copy(en(a, PIE)); m.scale.setScalar(.001); this.S.add(m); const f = en(a + (k ? .036 : -.036), 13.1, .42), q = new T3.Quaternion().setFromEuler(new T3.Euler(0, a + (k ? -.14 : .12), 0)), e = new T3.Euler(9 + k * 3, 7, 5 - k * 2), qe = new T3.Quaternion(); const o = en(a, 12.6, 1.2);
      this.anim(.85, t => { const u = Math.min(1, t / .75), j = 1 - u; m.position.lerpVectors(o, f, u); m.position.y = .42 + Math.abs(Math.cos(u * 8)) * j * 1.6; e.set(j * 11, j * 8, j * 6); m.quaternion.copy(q).multiply(qe.setFromEuler(e)); m.scale.setScalar(Math.min(.8, .3 + u)); }); return m; });
  }
  quitaDados() { tira(...this.dd || []); this.dd = null; }
  situar(p) { const { v, a } = this.sitio(p, this.G.P[p].pos), J = this.P[p]; J.root.position.copy(v); J.root.rotation.y = a + .35; }
  tienda(i, salto) {
    if (!Motor.SHOPS[i]) return; const s = this.G.S[i], col = s.o >= 0 ? Motor.CHARS[this.G.P[s.o].ch].color : LIBRE;
    if (this.T[i]) tira(this.T[i], this.T[i].userData.cartel); const m = this.T[i] = tienda(i, s, col); m.position.copy(en(ang(i), CASA, .05)); m.rotation.y = ang(i); this.S.add(m);
    this.losa[i].material.color.set(s.o >= 0 ? col : '#fff3da').lerp(new T3.Color('#ffffff'), s.o >= 0 ? .25 : 0);
    const c = m.userData.cartel = this.cartel(s); c.position.copy(en(ang(i), CASA + 1.75, 1.95 + (s.f - 1) * 1.2)); c.visible = s.o >= 0; this.S.add(c);
    if (salto) { m.userData.sv = -4.5; this.confeti(en(ang(i), CASA + 1, 2.4)); }
  }
  cartel(s) { // entre cuánto y cuánto puede cobrar; dorado si es tuya
    const c = document.createElement('canvas'); c.width = 128; c.height = 128; const x = c.getContext('2d'), mio = s.o === (this.yo ?? 0); x.lineWidth = 9; x.strokeStyle = INK; x.fillStyle = mio ? '#ffc93c' : '#fffbe9'; x.beginPath(); x.arc(64, 64, 52, 0, 7); x.fill(); x.stroke(); x.fillStyle = INK; x.font = '46px "Titan One",sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(`${s.f}-${s.f * 3}`, 64, 68);
    const e = new T3.Sprite(new T3.SpriteMaterial({ map: new T3.CanvasTexture(c) })); e.scale.setScalar(1.05); return e;
  }
  // --- animaciones ---
  anim(s, f) { if (Red.atrasado()) { f(1); return Promise.resolve(); } return new Promise(r => this.an.push({ t: 0, s, f, r })); }
  async paso(p, seg) { const J = this.P[p], a = J.root.position.clone(), { v, a: g } = this.sitio(p, this.G.P[p].pos); J.anda = 1; const c0 = Math.atan2(a.x, a.z), rad = Math.hypot(v.x, v.z); this.mirar('sigue', p); await this.anim(seg, k => { const z = c0 + Math.atan2(Math.sin(g - c0), Math.cos(g - c0)) * k; J.root.position.copy(en(z, rad, .14 + Math.sin(k * Math.PI) * .22)); J.root.rotation.y = z + Math.PI / 2; }); J.anda = 0; this.polvo(J.root.position, 3); this.botaTienda(this.G.P[p].pos, .5); if (J.ch === 'manolo') this.tiembla(.05); }
  parar(p) { const J = this.P[p]; this.bote(J, -.16); J.root.rotation.y = this.sitio(p, this.G.P[p].pos).a + .35; }
  mirar(m, x = 0) {
    const G = this.G, alto = this.C.aspect < .8; if (m !== this.modo || m === 'duelo' && x !== this.dueloEn) this.zona = { v: 0, p: 0 }; this.dueloEn = x; this.modo = m; this.giro = 0;
    if (m === 'sigue') this.vista = { a: ang(G.P[x].pos) + .1, r: alto ? 26.5 : 23, h: alto ? 9.4 : 7.6, y: 2.1, f: 40 };
    if (m === 'poli') this.vista = { a: ang(G.poli) + .1, r: alto ? 24 : 21, h: 7, y: 1.8, f: 40 };
    if (m === 'tienda') this.vista = { a: ang(x) + .07, r: alto ? 21.2 : 19.2, h: 5.2, y: 2 + ((G.S[x].f || 1) - 1) * .5, f: 40 };
    if (m === 'todo') this.vista = { a: this.vista.a + .6, r: alto ? 44 : 35, h: alto ? 25 : 18, y: 1, f: 40 };
    if (m === 'duelo') this.vista = { a: ang(x), r: alto ? 21.3 : 18.5, h: 2.8, y: 1.66, f: 34 };
    if (m === 'cara') this.vista = { a: x, r: alto ? 20 : 18, h: 2.8, y: 1.35, f: 34 };
    if (m === 'final') this.vista = { a: 0, r: alto ? 33 : 24, h: 4.6, y: alto ? 2.6 : 1.9, f: 34 };
    if (m === 'menu') this.vista = { a: .3, r: alto ? 41 : 33, h: 16, y: 1.2, f: 40 };
  }
  duelo(p, o, i) { // visitante a la izquierda, dueño a la derecha con su contrato
    this.recoge(); this.botaTienda(i, 1.6);
    const a = ang(i), A = this.act[p], B = this.act[o]; this.P.forEach((J, k) => { J.oculto = J.root.visible; J.root.visible = false; });
    A.root.position.copy(en(a - .06, 12.35, .14)); B.root.position.copy(en(a + .06, 12.1, .14)); A.root.rotation.y = a + .5; B.root.rotation.y = a - .38; for (const J of [A, B]) { J.root.visible = true; J.tic = false; J.animo = 'normal'; J.habla = false; J.papel.visible = false; } for (const J of [A, B]) { J.gesto = null; J.papel.scale.setScalar(1); } B.papel.visible = true; if (this.T[i]) this.T[i].userData.cartel.visible = false; this.duelos = i; this.mirar('duelo', i);
    this.anim(.35, k => { B.root.scale.setScalar(.2 + .8 * k + Math.sin(k * Math.PI) * .15); });
  }
  finDuelo() { if (this.duelos == null) return; this.recoge(); this.act.forEach(J => { J.root.visible = false; J.tic = J.habla = false; J.animo = 'normal'; }); this.P.forEach((J, k) => J.root.visible = !this.G.P[k].out); if (this.T[this.duelos]) this.T[this.duelos].userData.cartel.visible = true; this.duelos = null; }
  estudio(f) { // dibuja caras e iconos con los mismos modelos del juego
    const R = this.R, s = new T3.Scene(), c = new T3.PerspectiveCamera(26, 1, .1, 20); s.add(new T3.HemisphereLight('#fff', '#ffd9a8', .55)); const l = new T3.DirectionalLight('#fff', .6); l.position.set(2, 4, 5); s.add(l); R.setPixelRatio(1); R.setSize(160, 160, false);
    const foto = (o, bg, y, z, x = 0, m = y) => { s.add(o); s.background = new T3.Color(bg); c.position.set(x, y, z); c.lookAt(0, m, 0); R.render(s, c); s.remove(o); const url = R.domElement.toDataURL('image/png'); tira(o); return url; };
    f(foto); this.tam();
  }
  retrato(ch, gorro) { let r; this.estudio(foto => { const J = muneco(ch, gorro); mover(J, 1, .2); const d = ch === 'dolores' ? .16 : 0; r = foto(J.root, '#' + new T3.Color(Motor.CHARS[ch].color).lerp(new T3.Color('#fff'), .55).getHexString(), 1.9 + d + (gorro ? .12 : 0), gorro ? 5.1 : 4.3, .7, 1.62 + d + (gorro ? .12 : 0)); }); return r; }
  retratos() {
    const r = {}; for (const ch in Motor.CHARS) r[ch] = Gente.es(ch) ? `gente/${ch}.webp` : this.retrato(ch);
    this.estudio(foto => { const pon = (k, B, bg, z, m, e = 1) => { const b = new Build(); B(b); const o = solid(b.geo()); o.rotation.set(.15, -.25, 0); o.scale.setScalar(e); r[k] = foto(o, bg, m + .38, z, 0, m); };
      for (const k in DIBUJO) pon(k, DIBUJO[k], { mangar: '#9ad6a0', cascara: '#8fd8ea', marron: '#f3b27a', liar: '#ffd0e0', cambiazo: '#c9b4ee', dados: '#9fd3f5' }[k], 4.6, .62);
      for (const k in GORROS) pon('g_' + k, GORROS[k], '#ffe6a3', 3.7, .33); for (const [k, m, e] of [['pato', .6, .8], ['piano', .6, .8], ['abeja', .1, 2.6]]) pon('c_' + k, COSAS[k], '#ffd0c4', 4.2, m, e); });
    return r;
  }
  cuadro(dt) {
    this.t += dt; for (const a of [...this.an]) { a.t += dt; const k = Math.min(1, a.t / a.s); a.f(k); if (k === 1) { this.an.splice(this.an.indexOf(a), 1); a.r(); } }
    for (const J of [...this.P, ...this.act]) if (J.root.visible) mover(J, this.t, dt); moverPoli(this.poli, this.t);
    this.luz.material.color.set(Math.sin(this.t * 9) > 0 ? '#ff4a3d' : '#3d8bff');
    this.regalo.position.y = Math.abs(Math.sin(this.t * 2)) * .12; for (const n of this.nubes) n.position.applyAxisAngle(new T3.Vector3(0, 1, 0), dt * .01);
    if (this.toque > 0) { this.toque -= dt; if (this.toque <= 0 && this.modo !== 'menu') this.giro *= .0; }
    if (this.modo === 'menu' && this.toque <= 0) this.vista.a += dt * .12;
    const cerrado = this.modo === 'duelo' || this.modo === 'cara', ancho = this.sw - (this.lado || 0); let oy = this.pie / 2 - 22;
    if (cerrado) { // primer plano: caras, manos y gestos caben entre el bocadillo y los botones, sea cual sea la pantalla
      const Z = this.zona ?? { v: 0, p: 0 }, y0 = Math.max(Z.v, this.techo || 0) + 6, y1 = this.sh - Z.p - 8, [bajo, altoY, an] = this.modo === 'duelo' ? [.62, 3.02, 3.75] : [.1, 2.95, 2.7];
      const e = Math.max(34, Math.min((y1 - y0) / (altoY - bajo), ancho / an, this.sh * .2)), d = Math.hypot(this.vista.r - 12.2, this.vista.h - this.vista.y);
      this.vista.f = Math.min(75, 2 * Math.atan(this.sh / 2 / (e * d)) * 180 / Math.PI); oy = this.sh / 2 - ((bajo + altoY) / 2 - this.vista.y) * e - (y0 + y1) / 2;
    }
    const V = this.v, q = 1 - Math.exp(-dt * 5); for (const k of ['r', 'h', 'y', 'f']) V[k] += (this.vista[k] - V[k]) * q; const g = this.vista.a + this.giro - V.a; V.a += Math.atan2(Math.sin(g), Math.cos(g)) * q;
    const C = this.C; C.fov = V.f; C.position.copy(en(V.a, V.r, V.h)); const cerca = this.modo === 'duelo' || this.modo === 'cara' || this.modo === 'final' ? 12.1 : this.modo === 'todo' || this.modo === 'menu' ? 0 : 9.8; this.vc = (this.vc ?? 0) + (cerca - (this.vc ?? 0)) * q; C.lookAt(en(V.a, this.vc, V.y));
    this.pieV = (this.pieV ?? 0) + (oy - (this.pieV ?? 0)) * q; this.ladoV = (this.ladoV ?? 0) + ((this.modo === 'menu' ? 0 : (this.lado || 0) / 2) - (this.ladoV ?? 0)) * q; C.setViewOffset(this.sw, this.sh, this.ladoV, this.pieV, this.sw, this.sh); C.updateProjectionMatrix();
    const s = en(V.a - .55, 13, 15), o = en(V.a, this.vc < 3 ? 1 : 9.5); this.sol.position.copy(s).add(o); this.sol.target.position.copy(o); this.sol.shadow.camera.top = this.vc < 3 ? 17 : 9; const an = this.vc < 3 ? 15 : 8; if (this.sol.shadow.camera.right !== an) { this.sol.shadow.camera.right = an; this.sol.shadow.camera.left = -an; this.sol.shadow.camera.updateProjectionMatrix(); }
    this.vivir(dt); this.vivirNoche(dt); if (this.temblor > .004) { C.position.x += Math.sin(this.t * 71) * this.temblor; C.position.y += Math.sin(this.t * 93) * this.temblor; }
    if (this.suave) { const n = performance.now(); if (n < this.pinta) return; this.R.render(this.S, C); const gl = this.R.getContext(); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, this.punto ??= new Uint8Array(4)); const c = performance.now() - n; this.pinta = n + Math.max(120, c * 4); return; } // leer un punto espera a que acabe de pintar: sin eso el coste parece cero
    this.R.render(this.S, C);
  }
}
