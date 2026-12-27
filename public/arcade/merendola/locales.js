// Merendola Blindada: el estudio, el club y la furgoneta de bolo. Cada uno trae su trampa.
// Las trampas salen solo del reloj de la partida (T): en directo todos los móviles ven lo mismo sin mandarse nada.
'use strict';
const TRAMPA = {};
{
  const H = Math.hypot, DARK = '#38343f', pared = (o, Q, i, g, col, u, y, d = 0) => { const a = i * PI / 2, s = Math.sin(a), c = Math.cos(a); o.add(g, col, s * (Q - d) + c * u, y, c * (Q - d) - s * u, 0, a, 0); };
  Object.assign(PROP, {
    altavoz(b, x, z, a, k) { const c = ['#e5493a', '#2fb8a6'][k || 0]; placed(b, x, z, a, l => { l.add(rbox(4.6, 7.2, 3.8, .3), DARK, 0, 3.6, 0); for (const s of [-1, 1]) l.add(cyl(1.65, .3), c, 0, 2.4, s * 1.85, PI / 2).add(cyl(1.35, .4), '#5a5563', 0, 2.4, s * 1.85, PI / 2).add(sph(.6, 12, 8), '#d8d2e2', 0, 2.4, s * 2, 0, 0, 0, 1, 1, .5).add(cyl(.85, .3), c, 0, 5.4, s * 1.85, PI / 2).add(sph(.45, 10, 8), '#d8d2e2', 0, 5.4, s * 1.95, 0, 0, 0, 1, 1, .5); }); cB(x, z, 4.7, 3.9, a, 7.2); },
    platos(b, x, z, a) { placed(b, x, z, a, l => { l.add(rbox(10.4, 2.6, 4.6, .25), DARK, 0, 1.3, 0).add(rbox(2.4, .3, 4.2, .1), '#c9d2dc', 0, 2.75, 0); for (const s of [-1, 1]) l.add(cyl(1.8, .25), '#24222a', s * 3.3, 2.75, 0).add(cyl(.6, .3), s < 0 ? '#ffc233' : '#e5493a', s * 3.3, 2.78, 0).add(rbox(.2, .2, 2.2, .06), '#c9d2dc', s * 3.3 + 1.5, 3, .5, 0, .4, 0); for (let i = 0; i < 6; i++) l.add(cyl(.2, .35, .2, 8), ['#e5493a', '#ffc233', '#8fd9f2'][i % 3], (i % 2 - .5) * 1.2, 3, (i / 2 | 0) * 1.1 - 1.2); }); cB(x, z, 10.4, 4.7, a, 3); },
    micro(b, x, z, a) { placed(b, x, z, a, l => l.add(cyl(.75, 6, 1.05, 18), DARK, -1, 1.35, 0, 0, 0, PI / 2 - .06).add(cyl(1.15, .5), '#ffc233', 2, 1.5, 0, 0, 0, PI / 2).add(sph(1.6, 18, 12), '#b9c0ca', 3.3, 1.6, 0).add(tor(1.6, .14), '#7d8796', 3.3, 1.6, 0, 0, PI / 2)); cB(x, z, 9, 3, a, 3.1); },
    vinilos(b, x, z, a) { placed(b, x, z, a, l => { for (let i = 0; i < 9; i++) { const u = Math.sin(i * 2.1) * .25, v = Math.cos(i * 1.7) * .25; l.add(cyl(2.35, .34, 2.35, 28), i % 2 ? '#24222a' : '#4a4553', u, .25 + i * .37, v); } l.add(cyl(.8, .1), '#e5493a', 0, 3.45, 0); }); cC(x, z, 2.5, 3.6); },
    cascos(b, x, z, a) { placed(b, x, z, a, l => { l.add(tor(2.5, .34, PI, 20), DARK, 0, 1.9, 0); for (const s of [-1, 1]) l.add(cyl(1.5, 1.1), '#2fb8a6', s * 2.5, 1.6, 0, 0, 0, PI / 2).add(cyl(1.2, 1.3), '#efe9dc', s * 2.4, 1.6, 0, 0, 0, PI / 2); }); cB(x, z, 6.6, 3, a, 4.6); },
    teclado(b, x, z, a) { placed(b, x, z, a, l => { l.add(rbox(12, 2.2, 4.4, .25), '#c9584d', 0, 1.1, 0); for (let i = 0; i < 12; i++) l.add(rbox(.82, .4, 2.6, .06), '#fbf4e2', i * .9 - 4.95, 2.35, .7); for (let i = 0; i < 11; i++) if (![2, 6, 9].includes(i)) l.add(rbox(.46, .4, 1.5, .05), '#24222a', i * .9 - 4.5, 2.65, .2); for (let i = 0; i < 5; i++) l.add(cyl(.22, .4, .22, 8), '#ffc233', i * 1.1 - 4.6, 2.4, -1.5); }); cB(x, z, 12, 4.5, a, 2.9); },
    tambor(b, x, z, a, k) { placed(b, x, z, a, l => { l.add(cyl(2.7, 3.4, 2.7, 28), ['#d9a13a', '#4d86b8'][k || 0], 0, 1.9, 0).add(cyl(2.6, .2, 2.6, 28), '#f7f5ee', 0, 3.7, 0).add(tor(2.72, .17), '#c9d2dc', 0, 3.6, 0, PI / 2).add(tor(2.72, .17), '#c9d2dc', 0, .3, 0, PI / 2).add(cyl(.12, 4.4, .2, 8), '#d9a566', .4, 4, 0, 0, .5, PI / 2 - .12); for (let i = 0; i < 8; i++) l.add(cyl(.12, 2.6, .12, 6), '#c9d2dc', Math.sin(i * .785) * 2.75, 1.9, Math.cos(i * .785) * 2.75); }); cC(x, z, 2.85, 3.8); },
    vaso(b, x, z, a, k) { const c = ['#e58a4d', '#7fb56a'][k || 0]; placed(b, x, z, a, l => l.add(lathe([[0, 0], [1.6, 0], [2.3, 4.8], [2.1, 4.8], [2, 4.2], [0, 4.2]]), '#dfeaf0').add(cyl(1.75, 2.6, 2.05), c, 0, 2.7, 0, 0, 0, 0, 1.06, 1, 1.06).add(rbox(1.1, 1.1, 1.1, .15), '#f3fbff', -.6, 4.5, .4, .3, .4, 0).add(cyl(.18, 5.6, .18, 8), '#e5493a', .8, 5, 0, 0, 0, -.25)); cC(x, z, 2.2, 4.9); },
    maleta(b, x, z, a, k) { placed(b, x, z, a, l => { l.add(rbox(7, 4.4, 4, .12), ['#4a4553', '#7a4b2c'][k || 0], 0, 2.4, 0); for (const y of [.35, 4.5]) for (const s of [-1, 1]) l.add(rbox(7.2, .32, .32, .06), '#c9d2dc', 0, y, s * 1.95).add(rbox(.32, .32, 4.1, .06), '#c9d2dc', s * 3.45, y, 0); for (const s of [-1, 1]) l.add(rbox(1.6, .5, .3, .1), '#c9d2dc', 0, 3.2, s * 2.08).add(rbox(2.6, .9, .1, .04), '#fff6df', -1.6, 1.7, s * 2.04).add(cyl(.35, .4), '#24222a', s * 3, .2, 1.5, PI / 2).add(cyl(.35, .4), '#24222a', s * 3, .2, -1.5, PI / 2); }); cB(x, z, 7.2, 4.2, a, 4.7); },
    cono(b, x, z, a) { placed(b, x, z, a, l => l.add(rbox(3.6, .45, 3.6, .15), '#e5672d', 0, .25, 0).add(cyl(1.5, 4.6, .35, 20), '#e5672d', 0, 2.7, 0).add(cyl(1.02, .9, .78, 20), '#ffffff', 0, 3, 0, 0, 0, 0, 1.05, 1, 1.05)); cC(x, z, 1.8, 4.9); },
    ruedas(b, x, z, a) { placed(b, x, z, a, l => { for (let i = 0; i < 3; i++) l.add(tor(1.8, .68, PI * 2, 24), i % 2 ? '#4a4553' : DARK, Math.sin(i * 2) * .15, .7 + i * 1.2, 0, PI / 2); l.add(cyl(1.2, .2), '#c9d2dc', 0, 3.4, 0); }); cC(x, z, 2.5, 3.8); }
  });
  Object.assign(ESCENA, {
    estudio: { n: 'El estudio', sky: ['#ddd6cc', '#b8b0ae'], suelo: '#c0a988', bumps: [], rep: 9, hem: '#7a5b44', muro: ['#5a5563', '#6d6478', '#c9584d'], bajos: ['tambor', 'vinilos', 'mug', 'can', 'vaso'],
      map: [['altavoz', -17, 13, .3, 0], ['teclado', 8, 26, .15], ['tambor', -27, -3, 0, 0], ['micro', -22, 27, -.5], ['vinilos', 1, 19, 0], ['cascos', 21, 10, -.4], ['altavoz', 33, 20, 1.2, 1], ['mug', -13, -15, 1, 0], ['platos', -6, 35, .1], ['tambor', -38, 13, 0, 1], ['vinilos', 23, 34, 0], ['cascos', -38, 30, .8]],
      tex: (c, n) => { for (let i = 0; i < 4; i++) { c.fillStyle = ['#c0a988', '#b89f7c', '#c6b092', '#bba381'][i]; c.fillRect(0, i * n / 4, n, n / 4); c.fillStyle = '#a58d6c'; c.fillRect(0, i * n / 4, n, 2); c.fillRect((i * 97) % n, i * n / 4, 2, n / 4); } } },
    club: { n: 'El club', sky: ['#8f84a6', '#5d5475'], suelo: '#857a9b', bumps: [], rep: 10, hem: '#3f3852', muro: ['#5d5475', '#6f658a', '#ff789f'], bajos: ['vaso', 'can', 'tambor', 'vinilos', 'vaso'],
      map: [['platos', 7, 26, .15], ['altavoz', -17, 12, .35, 0], ['vaso', 19, 12, 0, 0], ['altavoz', 32, 21, -.9, 1], ['vaso', -27, -4, 0, 1], ['vinilos', 1, 18, 0], ['maleta', -23, 27, .5, 0], ['can', -13, -16, 0, 1], ['cascos', -38, 12, .2], ['vaso', 23, 35, 0, 0], ['micro', -7, 36, .5], ['altavoz', -38, 31, .8, 0]],
      tex: (c, n) => { for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { c.fillStyle = (i + j) % 2 ? '#8d82a4' : '#7f7496'; c.fillRect(i * n / 2, j * n / 2, n / 2, n / 2); c.strokeStyle = '#6f658a'; c.lineWidth = 4; c.strokeRect(i * n / 2, j * n / 2, n / 2, n / 2); } } },
    furgoneta: { n: 'La furgoneta de bolo', sky: ['#dfe6e6', '#a9bcc4'], suelo: '#9aa19f', bumps: [], rep: 14, hem: '#5b625f', muro: ['#c98f55', '#b67c45', '#ffc233'], bajos: ['cono', 'ruedas', 'can', 'tambor', 'cono'],
      map: [['maleta', -16, 13, .4, 0], ['ruedas', 1, 19, 0], ['maleta', 8, 27, .1, 1], ['cono', -27, -3, .3], ['altavoz', 20, 11, -.3, 0], ['micro', -22, 27, .6], ['ruedas', 32, 20, 0], ['cono', -13, -15, 0], ['maleta', -38, 12, 1.4, 0], ['can', 24, 34, 0, 0], ['platos', -6, 36, -.1], ['cono', -37, 31, .5]],
      tex: (c, n) => { c.fillStyle = '#9aa19f'; c.fillRect(0, 0, n, n); c.strokeStyle = '#aeb5b2'; c.lineWidth = n / 18; c.lineCap = 'round'; for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) { const x = (i + .5) * n / 2, y = (j + .5) * n / 2, d = (i + j) % 2 ? 1 : -1, r = n / 9; c.beginPath(); c.moveTo(x - r, y - r * d); c.lineTo(x + r, y + r * d); c.stroke(); } } }
  });
  Object.assign(CENTRO, {
    estudio: b => placed(b, 0, 0, 0, l => { l.add(cyl(3.3, .8, 3.4, 30), DARK, 0, .7, 0).add(cyl(.5, 1.6), '#c9d2dc', 0, 1.8, 0).add(cyl(1.7, 3.2, 1.7, 26), '#c9d2dc', 0, 4, 0).add(sph(1.7, 22, 12), '#9aa3b0', 0, 5.6, 0).add(cyl(1.78, .5, 1.78, 26), '#ffc233', 0, 4.1, 0).add(tor(2.5, .18), '#e5493a', 0, 4.4, 0, PI / 2); for (let i = 0; i < 4; i++) l.add(rbox(.9, .14, .14, .04), '#e5493a', Math.sin(i * PI / 2) * 2.1, 4.4, Math.cos(i * PI / 2) * 2.1, 0, i * PI / 2 + PI / 2, 0); }),
    club: b => placed(b, 0, 0, 0, l => { l.add(cyl(3.2, 1.2, 3.4, 30), DARK, 0, .9, 0).add(tor(3.25, .16), '#ff789f', 0, 1.5, 0, PI / 2).add(sph(2.5, 16, 10), '#aab2c4', 0, 4, 0); for (let i = 0; i < 9; i++) for (let j = 0; j < 14; j++) { const f = (i + 1) * PI / 10, q = j * PI / 7 + (i % 2) * .22; if ((i * 5 + j * 3) % 4) l.add(rbox(.5, .5, .1, .03, 1).rotateX(f - PI / 2).rotateY(q), ['#f3f6fa', '#cfd8e6', '#ffc6d8', '#c6ecf5'][(i + j) % 4], Math.sin(f) * Math.sin(q) * 2.5, 4 + Math.cos(f) * 2.5, Math.sin(f) * Math.cos(q) * 2.5); } }),
    furgoneta: b => placed(b, 0, 0, 0, l => { l.add(cyl(3.2, .9, 3.4, 30), '#ffc233', 0, .75, 0).add(tor(.5, .5, PI * 2, 14), '#c9d2dc', 0, 1.5, 0, PI / 2).add(cyl(.4, 1.6), '#7a4b2c', 0, 2, 0); [[2.9, 2.6], [2.3, 4], [1.6, 5.3]].forEach(([r, y], i) => l.add(prism([[-r, 0], [r, 0], [0, 2.4]], .9, .12), ['#2f8f4e', '#36a058', '#3fae62'][i], 0, y, 0, 0, .5, 0)); l.add(tor(.35, .1), '#fff6df', 0, 7.9, 0, 0, .5, 0); })
  });
  Object.assign(FONDO, {
    estudio(W) {
      const o = new Build(true), Q = 92; o.add(rbox(260, 1, 260, .2), '#a78c6b', 0, -1.4, 0);
      for (let i = 0; i < 4; i++) { const put = (g, c, u, y, d) => pared(o, Q, i, g, c, u, y, d); put(rbox(200, 120, 2, .2), '#cfc7bd', 0, 50); for (let j = -5; j < 6; j++) for (let f = 0; f < 3; f++) if ((i + j + f) % 2) put(rbox(14, 14, 2, .8, 2), ['#8d8496', '#a59caa'][f % 2], j * 16, 18 + f * 17, 2); put(rbox(200, 6, 3, .5), '#8a6a4c', 0, 2, 2); }
      o.add(rbox(60, 24, 1, .3), '#b9d3dc', 0, 32, 88).add(rbox(64, 3, 3, .5), '#8a6a4c', 0, 19, 88).add(rbox(64, 3, 3, .5), '#8a6a4c', 0, 45, 88); for (const [x, z] of [[-66, 62], [66, -62], [-68, -60], [68, 58]]) o.add(rbox(22, 44, 18, 1), '#6b6474', x, 20, z).add(cyl(7, 1), '#9d94a8', x, 14, z + (z > 0 ? -9.5 : 9.5), PI / 2).add(cyl(4, 1), '#9d94a8', x, 31, z + (z > 0 ? -9.5 : 9.5), PI / 2); W.add(solid(o.geo(), { cast: false, line: false }));
    },
    club(W) {
      const o = new Build(true), Q = 92; o.add(rbox(260, 1, 260, .2), '#5a5170', 0, -1.4, 0);
      for (let i = 0; i < 4; i++) { const put = (g, c, u, y, d) => pared(o, Q, i, g, c, u, y, d); put(rbox(200, 120, 2, .2), '#6a6082', 0, 50); for (let j = -4; j < 5; j++) put(rbox(1.6, 46, 1, .3, 2), ['#d98aa6', '#8fbfd0', '#d8c27a'][(j + i + 8) % 3], j * 20, 30, 2); put(rbox(200, 8, 6, .5), '#4c4462', 0, 3, 3); if (i % 2) put(rbox(110, 16, 14, 1), '#4c4462', 0, 8, 10); }
      o.add(rbox(70, 16, 12, 1), '#4c4462', 0, 8, 80).add(rbox(74, 2, 14, .5), '#d98aa6', 0, 17, 80); for (const x of [-52, 52]) o.add(rbox(20, 50, 16, 1), '#453e58', x, 24, 78).add(cyl(7.5, 1), '#8f84a6', x, 14, 69.5, PI / 2).add(cyl(7.5, 1), '#8f84a6', x, 34, 69.5, PI / 2); W.add(solid(o.geo(), { cast: false, line: false }));
    },
    furgoneta(W) {
      const o = new Build(true), Q = 92; o.add(rbox(260, 1, 260, .2), '#7f8785', 0, -1.4, 0);
      for (let i = 0; i < 4; i++) { const put = (g, c, u, y, d) => pared(o, Q, i, g, c, u, y, d); put(rbox(200, 120, 2, .2), '#c8cfcc', 0, 50); for (let j = -4; j < 5; j++) put(rbox(3, 110, 2, .4, 2), '#b1b9b6', j * 22, 50, 1.4); if (i % 2) { put(rbox(150, 26, 1, .3), '#bfe0ea', 0, 46, 1.6); put(rbox(158, 3, 3, .5), '#7f8785', 0, 32, 2); put(rbox(158, 3, 3, .5), '#7f8785', 0, 60, 2); put(rbox(120, 3, 14, .5), '#b98d5e', 0, 14, 9); for (let j = 0; j < 9; j++) put(rbox(9, 8 + j % 3 * 3, 10, .5), ['#8f7a63', '#7d8f97', '#a9685e'][j % 3], j * 12 - 48, 20 + j % 3 * 1.5, 9); } }
      for (const x of [-34, 34]) o.add(rbox(36, 34, 12, 4), '#8a6f5b', x, 16, 84).add(rbox(20, 14, 9, 3), '#9c8069', x, 40, 84); W.add(solid(o.geo(), { cast: false, line: false }));
    }
  });

  // ---------- Trampas ----------
  // monta(W) devuelve paso(T, g). g: tanques, esp (-1 si el mapa se ve girado), hiere, say, tone, snd, burst, shake
  const luz = (c, o) => new T3.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false, side: T3.DoubleSide }), una = (t, k, n) => { if (t.trampa === k + n) return false; t.trampa = k + n; return true; };
  // El estudio: dos bombos en el suelo. Se encienden, y al golpe siguiente empujan y hacen daño si no hay nada en medio
  TRAMPA.estudio = { n: 'Bombos: cuando se encienden, aléjate o cúbrete.', monta(W) {
    const P = 8.16, R = 14, L = [[25, -13], [-25, 13]].map(([x, z]) => { const y = ground(x, z), m = solid(geo('bombo', b => b.add(lathe([[0, .25], [1.4, .1], [3.2, .45], [3.5, .5], [3.6, 0]], 30), DARK).add(sph(1.1, 14, 8), '#d8d2e2', 0, .15, 0, 0, 0, 0, 1, .5, 1))), a = new T3.Mesh(new T3.RingGeometry(.9, 1, 48), luz('#ffb020', .8)), d = new T3.Mesh(new T3.CircleGeometry(R, 40), luz('#ffb020', .2)); m.position.set(x, y, z); for (const o of [a, d]) { o.rotation.x = -PI / 2; o.position.set(x, y + .14, z); o.visible = false; } W.add(m, a, d); return { x, z, y, m, a, d }; }); let av = -1;
    return (T, g) => { const n = Math.floor(T / P), f = T - n * P, w = f > P - 1.7, h = f < .55 && n > 0; if (w && av !== n) { av = n; g.tone(95, 90, .3, .3 * g.oye(L), 'sine'); }
      for (const s of L) { s.d.visible = w; s.d.material.opacity = .2 + .25 * Math.abs(Math.sin(f * 9)); s.m.scale.setScalar(w ? 1 + .05 * Math.sin(f * 40) : h ? 1.15 : 1); s.a.visible = h; const r = 2 + f / .55 * R; s.a.scale.set(r, r, 1); s.a.material.opacity = Math.max(0, .9 - f * 1.4);
        if (h) for (const t of g.tanks) { const d = H(t.x - s.x, t.z - s.z); if (t.dead || t.fijo || d > Math.min(r, R) || !una(t, 'b', n)) continue; if (d > 4 && !g.sees({ x: s.x, y: s.y - 1, z: s.z }, t)) continue; g.empuja(t, (t.x - s.x) / (d || 1) * 13, (t.z - s.z) / (d || 1) * 13); g.hiere(t, 13, '¡Bum!'); } }
      if (h && g.k !== n) { g.k = n; g.tone(110, 32, .5, .5 * g.oye(L), 'sine'); } };
  } };
  // El club: un láser gira alrededor del plato. Las cosas altas lo paran
  TRAMPA.club = { n: 'Láser: gira alrededor del plato. Cúbrete tras algo alto.', monta(W) {
    const P = 13.6, D = 12.5, hz = [0, 1].map(() => { const g = new T3.BoxGeometry(.32, .32, 1); g.translate(0, 0, .5); const m = new T3.Mesh(g, luz('#ff4f8b', .9)), h = new T3.Mesh(g, luz('#ff9dc0', .28)); h.scale.set(4, 4, 1); m.add(h); m.visible = false; W.add(m); return m; }); let av = -1;
    return (T, g) => { const n = Math.floor(T / P), f = T - n * P, on = f > 5.5, w = f > 4 && !on, a = T * .5; if (w && av !== n) { av = n; g.tone(700, 1400, .5, .1, 'sawtooth'); }
      hz.forEach((m, i) => { m.visible = on || w && f * 8 % 1 < .5; if (!m.visible) return; const q = a + i * PI, s = Math.sin(q), c = Math.cos(q); let l = D; for (; l < 46; l += .8) if (g.solidAt(s * l, 1.9, c * l)) break; m.position.set(s * D, 1.9, c * D); m.rotation.y = q; m.scale.z = Math.max(.1, l - D); m.material.opacity = w ? .3 : .9; if (!on) return; if (Math.random() < .5) g.bit(s * l, 1.9, c * l, 0, 3, 0, .3, .3, '#ff9dc0');
        for (const t of g.tanks) { if (t.dead || t.fijo) continue; const u = t.x * s + t.z * c, v = Math.abs(t.x * c - t.z * s); if (u > D && u < l + 1 && v < 1.6 * t.size && una(t, 'l', Math.floor(T / 1.5))) { t.slow = Math.max(t.slow, .7); g.hiere(t, 14, '¡Láser!'); } } }); };
  } };
  // La furgoneta: curvas y frenazos. Todo el mundo patina hacia el mismo lado; chocar duele
  TRAMPA.furgoneta = { n: 'Curvas y frenazos: patináis todos. Que no te pille junto a un obstáculo.', monta() {
    const P = 14, A = 2, D = 1.5; let av = -1;
    return (T, g) => { const n = Math.floor(T / P), f = T - n * P, i = P - D, a = n * 2.4 + 1 + (g.esp < 0 ? PI : 0), s = Math.sin(a), c = Math.cos(a); if (f > i - A && av !== n) { av = n; const q = Math.atan2(Math.sin(a - g.yaw), Math.cos(a - g.yaw)); g.say(Math.abs(q) < .8 ? '¡Frenazo!' : Math.abs(q) > 2.35 ? '¡Acelerón!' : q > 0 ? '¡Curva! Vas a la izquierda' : '¡Curva! Vas a la derecha', 1.9); g.tone(420, 260, .5, .14, 'sawtooth'); }
      if (f < i) return; const v = 17 * Math.sin((f - i) / D * PI); g.shake(.16); for (const t of g.tanks) { if (t.dead || t.fijo) continue; t.x += s * v * g.dt; t.z += c * v * g.dt; if (g.pushOut(t, 1.7) && v > 8 && t.x * t.x < 2000 && t.z * t.z < 2000 && una(t, 'f', n)) { g.burst(t.x, t.y + 1, t.z, 8, ['#ffffff', '#ffc233'], 7, .3); g.hiere(t, 11, '¡Pumba!'); } } };
  } };
  // Las bases musicales: 16 graves y 32 notas por vuelta, con el mismo pulso para que el compás no cambie
  // r: ritmo (0 normal, 1 rap, 2 club, 3 rumba); o y v: timbre y volumen de la melodía
}
const MUSICA = {
  picnic: { r: 0, o: 'square', v: .035, b: [48, 55, 48, 55, 45, 52, 45, 52, 41, 48, 41, 48, 43, 50, 43, 47], t: [72, 0, 76, 79, 0, 76, 74, 72, 69, 0, 72, 76, 0, 72, 71, 69, 65, 0, 69, 72, 77, 0, 76, 74, 71, 0, 74, 79, 0, 77, 74, 71] },
  cocina: { r: 3, o: 'triangle', v: .07, b: [45, 0, 52, 45, 50, 0, 57, 50, 52, 0, 59, 52, 45, 52, 57, 56], t: [69, 0, 72, 0, 76, 75, 76, 0, 74, 0, 77, 0, 81, 0, 77, 74, 76, 0, 80, 0, 83, 0, 80, 76, 69, 72, 76, 0, 81, 0, 0, 80] },
  juguetes: { r: 0, o: 'sine', v: .09, b: [53, 0, 60, 0, 58, 0, 65, 0, 55, 0, 60, 0, 48, 0, 52, 0], t: [77, 81, 84, 0, 81, 0, 77, 0, 82, 86, 89, 0, 86, 0, 82, 0, 79, 82, 86, 0, 84, 0, 82, 0, 84, 0, 82, 81, 79, 0, 76, 0] },
  estudio: { r: 1, o: 'triangle', v: .075, b: [38, 0, 0, 38, 0, 41, 0, 45, 34, 0, 0, 34, 36, 0, 40, 43], t: [74, 0, 0, 77, 0, 0, 81, 0, 0, 79, 77, 0, 74, 0, 0, 0, 70, 0, 0, 74, 0, 0, 77, 0, 0, 76, 74, 0, 72, 0, 76, 0] },
  club: { r: 2, o: 'sawtooth', v: .026, b: [0, 45, 0, 45, 0, 45, 0, 48, 0, 41, 0, 41, 0, 43, 0, 47], t: [69, 0, 0, 69, 0, 0, 69, 0, 72, 0, 0, 72, 0, 71, 0, 0, 65, 0, 0, 65, 0, 0, 65, 0, 67, 0, 0, 67, 0, 71, 74, 0] },
  furgoneta: { r: 3, o: 'square', v: .034, b: [40, 0, 47, 40, 45, 0, 52, 45, 47, 0, 54, 47, 40, 47, 44, 42], t: [76, 0, 76, 78, 80, 0, 78, 76, 81, 0, 81, 80, 78, 0, 76, 0, 75, 0, 75, 76, 78, 0, 81, 80, 76, 0, 80, 83, 88, 0, 83, 80] }
};
