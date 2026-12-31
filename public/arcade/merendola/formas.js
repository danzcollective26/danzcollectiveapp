// Merendola Blindada: la forma de cada sitio. Cada uno tiene su plano, su salida y algo suyo que cambia la partida.
// Todo va repetido al otro lado del plato, para que ningún equipo salga ganando.
'use strict';
{
  const H = Math.hypot, suave = T3.MathUtils.smoothstep, OSC = '#38343f';
  const caja = (b, x, z, w, d, h, a, pinta) => { placed(b, x, z, a, pinta); cB(x, z, w, d, a, h); };
  const doble = f => { for (const s of [1, -1]) f(s, s < 0 ? PI : 0); };
  // Alfombrilla del color de cada equipo en su salida
  const felpudo = (b, x, z, a) => doble((s, g) => placed(b, x * s, z * s, a + g, l => l.add(rbox(23, .3, 9, .14), TEAM[s > 0 ? 0 : 1], 0, .06, 0).add(rbox(21, .34, 7, .14), '#f4efe2', 0, .06, 0)));
  const luz = (c, o) => new T3.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false, side: T3.DoubleSide }), una = (t, n) => { if (t.trampa === n) return false; t.trampa = n; return true; };

  // ---------- El picnic: el plato es una isla y un arroyo parte el mantel ----------
  // El foso y el arroyo son una sola curva: el arroyo nace ya dentro del foso
  const agua = (x, z) => { const r = H(x, z), X = Math.abs(x); if (X < 4.6 && r < 24 || Math.abs(X - 34) < 4.4) return 0; const foso = suave(r, 13.6, 15) * (1 - suave(r, 18.6, 20.4)), cauce = r < 16.5 || X < 12 ? 0 : 1 - suave(Math.abs(z + Math.sin((X - 20) * .16) * 5 * Math.sign(x)), 2.8, 4.4); return Math.max(foso, cauce); };
  Object.assign(ESCENA.picnic, {
    bumps: [[-22, 32, 1.4, 7], [38, 32, 1.2, 7]], alto: (x, z) => -1.1 * agua(x, z), agua, flor: [0, 33],
    map: [['carton', -21, 23, .3, 0], ['melon', 24, 20, -.6], ['bocata', 12, 26, .12], ['can', -32, 13, 0, 0], ['cheese', -38, 31, -.5], ['jar', 37, 22, .4], ['orange', -10, 28, 0], ['can', 27, 33, 0, 1], ['mug', 40, 36, 2.4, 0]],
    verde: [[-26, 33], [17, 36], [-41, 21], [31, 13]],
    obra(b) { doble((s, g) => { placed(b, 0, 16.8 * s, g, l => { l.add(rbox(8.6, .8, 8.6, .35), '#c98544', 0, .05, 0).add(rbox(8, .5, 7.8, .2), '#ecc98d', 0, .3, 0); for (let i = -1; i < 2; i++) l.add(rbox(7.6, .2, .5, .1), '#c98544', 0, .55, i * 2.4); }); placed(b, 34 * s, -Math.sin(14 * .16) * 5 * s, g, l => { l.add(rbox(8.4, .8, 11, .4), '#d89b52', 0, .05, 0); for (let i = -2; i < 3; i++) l.add(rbox(7.6, .3, .7, .14), '#f3d9a4', 0, .42, i * 2, 0, .3, 0); }); }); }
  });
  TRAMPA.picnic = { n: 'Arroyo: el agua frena. Cruza por los puentes.', monta(W) {
    const g = new T3.PlaneGeometry(100, 100, 1, 1); g.rotateX(-PI / 2); const m = new T3.Mesh(g, luz('#4fb4dc', .8)); m.position.y = -.42; W.add(m);
    return (T, g) => { m.position.y = -.42 + Math.sin(T * 1.7) * .04; for (const t of g.tanks) if (!t.dead && !t.fijo && agua(t.x, t.z) > .6) { t.slow = Math.max(t.slow, .15); if (Math.abs(t.v) > 2 && Math.random() < .25) g.bit(t.x, .1, t.z, Math.random() * 4 - 2, 4, Math.random() * 4 - 2, .3, .4, '#dff4ff'); } };
  } };

  // ---------- La cocina: tres pasillos entre muebles altos y dos fogones ----------
  const mueble = (b, x, z, a, d) => caja(b, x, z, 7.6, d, 6.6, a, l => { l.add(rbox(7, 5.6, d - .6, .2), '#e9e2d2', 0, 2.9, 0).add(rbox(7.8, .8, d + .2, .2), '#4b5a60', 0, 6.1, 0); const n = Math.round(d / 5.4), k = d / n; for (const s of [-1, 1]) for (let i = 0; i < n; i++) l.add(rbox(.3, 4.4, k - .7, .1), i % 2 ? '#3f9a8c' : '#d95d4e', s * 3.55, 2.9, (i + .5) * k - d / 2).add(rbox(.3, .3, 1.5, .1), '#f7f5ee', s * 3.8, 4.4, (i + .5) * k - d / 2); l.add(cyl(1.6, 2.4), '#c9584d', 0, 7.6, -d / 4).add(cyl(1.7, .4), '#efe9dc', 0, 8.9, -d / 4).add(lathe([[0, 0], [2, 0], [2.4, 1], [2.2, 1], [0, .4]]), OSC, 0, 6.5, d / 4); });
  Object.assign(ESCENA.cocina, {
    flor: [0, 29], map: [['salero', -31, 19, 0, 0], ['rodillo', -33, 33, .5], ['bote', 24, 37, 0, 1], ['jar', 42, 17, 0], ['tabla', 31, 28, 1.2], ['orange', 5, 21, 0], ['can', -39, 9, 0, 0]],
    verde: [[-24, 25], [38, 38], [-9, 33]],
    obra(b) { doble((s, g) => { mueble(b, 16 * s, 21 * s, g, 21); mueble(b, -16 * s, 21 * s, g, 21); }); }
  });
  TRAMPA.cocina = { n: 'Fogones: cuando se ponen rojos, queman.', mapa(c, k, T) { const f = T % 11, on = f > 7.5; c.fillStyle = '#ff7a1f'; c.globalAlpha = on ? .9 : f > 5.5 ? .7 : .35; for (const s of [-1, 1]) { c.beginPath(); c.arc(110 + s * 31 * k, 110, 8 * k, 0, 7); c.fill(); } c.globalAlpha = 1; }, monta(W) {
    const P = 11, R = 8, L = [[31, 0], [-31, 0]].map(([x, z]) => { const y = ground(x, z), m = solid(geo('fogon', b => { b.add(cyl(8.6, .2, 8.7, 40), '#2f2c36', 0, .1, 0); for (let i = 0; i < 4; i++) b.add(tor(2 + i * 1.9, .2, PI * 2, 40), '#6b6474', 0, .24, 0, PI / 2); })), d = new T3.Mesh(new T3.CircleGeometry(R, 40), luz('#ff4326', .6)); m.position.set(x, y, z); d.rotation.x = -PI / 2; d.position.set(x, y + .4, z); d.visible = false; W.add(m, d); return { x, z, y, d }; }); let av = -1;
    return (T, g) => { const n = Math.floor(T / P), f = T - n * P, w = f > P - 5.5 && f < P - 3.5, on = f >= P - 3.5; if (w && av !== n) { av = n; g.tone(300, 520, .4, .2 * g.oye(L), 'triangle'); }
      for (const s of L) { s.d.visible = w || on; s.d.material.opacity = on ? .72 : .15 + .2 * Math.abs(Math.sin(f * 7)); if (!on) continue; if (Math.random() < .5) { const a = Math.random() * 6.3, r = Math.random() * R; g.bit(s.x + Math.sin(a) * r, s.y + .5, s.z + Math.cos(a) * r, 0, 5, 0, .4, .6, Math.random() < .5 ? '#ff7a1f' : '#ffd23f', -2); } for (const t of g.tanks) if (!t.dead && !t.fijo && H(t.x - s.x, t.z - s.z) < R && una(t, 'q' + Math.floor(T / .9))) g.hiere(t, 9, '¡Quema!'); } };
  } };

  // ---------- Los juguetes: el plato está en lo alto de un castillo y un tren da vueltas ----------
  const VIA = 31;
  Object.assign(ESCENA.juguetes, {
    bumps: [], alto: (x, z) => 3.6 * (1 - suave(H(x, z), 15.5, 26)), flor: null,
    map: [['cubos', -39, 20, .4, 0], ['libros', -20, 39, .3], ['pelota', 17, 40, 0], ['dado', 38, 27, .5], ['peonza', 41, 12, 0], ['dado', -37, 38, .2]],
    verde: [[-24, 6], [28, 38], [-41, 5]],
    obra(b) {
      const C = ['#e5493a', '#1f8fe0', '#ffc233', '#3cc45b'];
      for (let i = 0; i < 4; i++) { const a = PI / 4 + i * PI / 2, x = Math.sin(a) * 18, z = Math.cos(a) * 18; caja(b, x, z, 13, 3.2, 4.6, a, l => { l.add(rbox(13, 4.4, 3, .15), C[i % 2], 0, 1.2, 0); for (let j = -2; j < 3; j++) l.add(rbox(1.7, 1.4, 3, .12), C[2 + i % 2], j * 2.8, 4, 0); for (const q of [-1, 1]) l.add(cyl(1.7, 7.4), C[2 + i % 2], q * 6.4, 2.4, 0).add(new T3.ConeGeometry(2.2, 2.8, 16), C[i % 2], q * 6.4, 7.4, 0); }); }
      placed(b, 0, 0, 0, () => {}); for (let i = 0; i < 60; i++) { const a = i * PI / 30, x = Math.sin(a) * VIA, z = Math.cos(a) * VIA; placed(b, x, z, a, l => { l.add(rbox(.8, .22, 4.4, .08), '#a5753f', 0, .16, 0); for (const q of [-1, 1]) l.add(rbox(3.5, .24, .34, .08), '#7d8796', 0, .36, q * 1.3); }); }
    }
  });
  TRAMPA.juguetes = { n: 'Tren: da vueltas al castillo y no frena por nadie.', mapa(c, k, T, e) { c.strokeStyle = '#a5753f'; c.lineWidth = 3; c.beginPath(); c.arc(110, 110, VIA * k, 0, 7); c.stroke(); const a = T * .3 + 1.57; c.fillStyle = '#ffc233'; c.beginPath(); c.arc(110 - Math.sin(a) * VIA * k, 110 - Math.cos(a) * VIA * k, 7, 0, 7); c.fill(); }, monta(W) {
    const loco = geo('trenloco', b => { b.add(rbox(3, 1.2, 6.4, .25), OSC, 0, 1.1, 0).add(cyl(1.45, 4), '#1f8fe0', 0, 2.7, 1, PI / 2).add(rbox(3, 3.6, 2.4, .25), '#e5493a', 0, 3.2, -2).add(rbox(3.4, .4, 3, .15), '#ffc233', 0, 5.2, -2).add(cyl(.5, 1.6, .75), '#ffc233', 0, 4.7, 2.2).add(sph(.45), '#ffe27a', 0, 2.8, 3.2); for (const s of [-1, 1]) for (const u of [-2, 0, 2]) b.add(cyl(.95, .4), '#ffc233', s * 1.6, .95, u, 0, 0, PI / 2); }), vagon = geo('trenvagon', b => { b.add(rbox(3, 2, 5, .25), '#3cc45b', 0, 2, 0).add(sph(1.2), '#ff8fb8', 0, 3.3, 1.1).add(sph(1.2), '#ffc233', 0, 3.3, -1.1); for (const s of [-1, 1]) for (const u of [-1.6, 1.6]) b.add(cyl(.95, .4), OSC, s * 1.6, .95, u, 0, 0, PI / 2); });
    const L = [loco, vagon, vagon].map(q => { const m = solid(q); W.add(m); return m; }); let pita = -1;
    return (T, g) => { const w = .3; const n = Math.floor(T / 7); if (n !== pita) { pita = n; g.tone(740, 700, .35, .16 * g.oye(L.map(m => m.position)), 'square'); }
      L.forEach((m, i) => { const a = T * w - i * .215 + 1.57, x = Math.sin(a) * VIA, z = Math.cos(a) * VIA; m.position.set(x, ground(x, z), z); m.rotation.y = a + PI / 2; if (!i && Math.random() < .3) g.bit(x, 6.5, z, 0, 3, 0, .7, .7, '#ffffff', -3);
        for (const t of g.tanks) { if (t.dead || t.fijo) continue; const d = H(t.x - x, t.z - z); if (d > 4.2 * Math.max(1, t.size)) continue; const f = H(t.x, t.z) < VIA ? -1 : 1; g.empuja(t, Math.sin(a) * f * 11, Math.cos(a) * f * 11); if (una(t, 'v' + Math.floor(T / 1.4))) g.hiere(t, 14, '¡Chu, chuuu!'); } }); };
  } };

  // ---------- El estudio: cuatro cabinas con puertas. Se sale en diagonal ----------
  const panel = (b, x, z, a, w) => caja(b, x, z, w, 2, 6.4, a, l => { l.add(rbox(w, 6.4, 1.6, .2), '#4b4456', 0, 3.2, 0); const n = Math.max(1, Math.round(w / 3.2)); for (let i = 0; i < n; i++) for (let f = 0; f < 2; f++) for (const s of [-1, 1]) l.add(rbox(w / n - .4, 2.5, .5, .2), (i + f) % 2 ? '#d9773f' : '#efc15a', (i + .5) * w / n - w / 2, 1.8 + f * 2.8, s * .95); });
  Object.assign(ESCENA.estudio, {
    salida: i => [-29 + (i - 1) * 6 * (i > 2 ? -1.4 : 1), -36 + (i > 2 ? -5 : 0), .68], flor: [-6, -31],
    map: [['altavoz', 21, 21, .8, 0], ['teclado', -29, 24, 2.2], ['tambor', 12, 36, 0, 0], ['vinilos', -40, 14, 0], ['cascos', 38, 14, -.4], ['mug', -13, 23, 1, 0], ['platos', -18, 41, .1], ['micro', 41, 25, 1.4], ['tambor', -36, 31, 0, 1]],
    verde: [[-8, 38], [30, 9], [-27, 33], [14, 25]],
    obra(b) { doble((s, g) => { panel(b, 20.5 * s, 0, g, 9); panel(b, 40.5 * s, 0, g, 13); panel(b, 0, 22 * s, PI / 2 + g, 10); }); }
  });

  // ---------- El club: sala redonda, pista hundida y balcón alrededor ----------
  Object.assign(ESCENA.club, {
    alto: (x, z) => 2.6 * suave(H(x, z), 27, 33), borde: 2.6, salida: i => [-39, (i - 1) * 7 * (i > 2 ? -1.5 : 1), PI / 2], flor: [-29, 0],
    map: [['altavoz', -21, 32, .6, 0], ['altavoz', 21, 32, -.6, 1], ['maleta', 0, 36, 0, 0], ['vaso', -10, 41, 0, 0], ['vaso', 11, 41, 0, 1], ['platos', -35, 19, 1.1], ['can', 36, 19, 0, 0]],
    verde: [[-29, 26], [29, 26]],
    obra(b) {
      doble((s, g) => { for (const q of [1, -1]) caja(b, 37 * s * q, 37 * s, 44, 12, 9, PI / 4 * q + g, l => { l.add(rbox(44, 9, 12, .3), '#4c4462', 0, 4.5, 0); for (let i = -3; i < 4; i++) l.add(rbox(1.2, 6, .4, .1), ['#ff5d8f', '#4fc3e8', '#ffc233'][(i + 6) % 3], i * 5, 5, 6.1).add(rbox(1.2, 6, .4, .1), ['#ff5d8f', '#4fc3e8', '#ffc233'][(i + 6) % 3], i * 5, 5, -6.1); }); });
      for (let i = 0; i < 8; i++) { const a = PI / 8 + i * PI / 4, x = Math.sin(a) * 25, z = Math.cos(a) * 25, c = ['#ff5d8f', '#4fc3e8'][i % 2]; placed(b, x, z, a, l => l.add(cyl(1.5, 9), '#3f3852', 0, 4.5, 0).add(cyl(1.62, .6), c, 0, 2, 0).add(cyl(1.62, .6), c, 0, 4, 0).add(cyl(1.62, .6), c, 0, 6, 0)); cC(x, z, 1.7, 9); }
    }
  });

  // ---------- La furgoneta: larga y estrecha, con la carga apilada a los lados ----------
  Object.assign(ESCENA.furgoneta, {
    flor: [0, 29], map: [['maleta', -15, 18, 1.57, 0], ['maleta', 9, 23, 0, 1], ['cono', -10, 27, 0], ['ruedas', 21, 14, 0], ['cono', 20, 33, .3], ['can', -22, 31, 0, 0], ['altavoz', -24, 14, 1.57, 0]],
    verde: [[-9, 35], [17, 26], [-21, 11]], fresas: [[-15, 27], [15, -27], [24, 6], [-24, -6]],
    obra(b) {
      doble((s, g) => { cB(42 * s, 0, 28, 140, 0, 12); for (let i = 0; i < 13; i++) { const z = -45 + i * 7.5, h = 4.6 + (i * 5 % 4) * 1.5, c = ['#c98f55', '#5d8aa8', '#b85c4a', '#8a9a5b'][(i * 3) % 4]; placed(b, 33.4 * s, z * s, g, l => { l.add(rbox(10.6, h, 7.1, .2), c, 0, h / 2, 0).add(rbox(10.8, .5, 1, .1), '#f4efe2', 0, h * .55, 0).add(rbox(9, 3.4, 6, .2), ['#7a4b2c', '#4a4553', '#d9a13a'][i % 3], 1, h + 1.7, 0); if (i % 2) l.add(rbox(.3, 1.8, 2.4, .1), '#f4efe2', -5.3, h * .4, 0); }); } });
      for (const s of [-1, 1]) for (const x of [-20, -10, 0, 10, 20]) placed(b, x, s * 46, 0, l => l.add(rbox(1.2, .3, 3, .1), '#ffc233', 0, .15, 0));
    }
  });
  for (const k of ['cocina', 'juguetes']) ESCENA[k].felpudo = [0, -39, 0];
  ESCENA.estudio.felpudo = [-29, -36, .68 ]; ESCENA.club.felpudo = [-39, 0, PI / 2]; ESCENA.furgoneta.felpudo = [0, -39, 0];
  for (const k in ESCENA) if (ESCENA[k].felpudo) { const f = ESCENA[k].obra, q = ESCENA[k].felpudo; ESCENA[k].obra = b => { f(b); felpudo(b, ...q); }; }

  TRAMPA.estudio.n = 'Bombos: si se encienden, aléjate.'; TRAMPA.club.n = 'Láser: cúbrete tras algo alto.'; TRAMPA.furgoneta.n = 'Frenazos: aléjate de los obstáculos.';
  // Suelos con más carácter
  const cuadros = (a, b, j) => (c, n) => { c.fillStyle = j; c.fillRect(0, 0, n, n); const h = n / 2; for (let i = 0; i < 2; i++) for (let k = 0; k < 2; k++) { c.fillStyle = (i + k) % 2 ? a : b; c.fillRect(i * h + 3, k * h + 3, h - 6, h - 6); } };
  ESCENA.picnic.tex = (c, n) => { const h = n / 2; c.fillStyle = '#efe3c6'; c.fillRect(0, 0, n, n); c.fillStyle = 'rgba(214,96,80,.42)'; c.fillRect(0, 0, h, n); c.fillRect(0, 0, n, h); };
  ESCENA.picnic.suelo = '#dfae94'; ESCENA.cocina.tex = cuadros('#f0eee4', '#6fb0a8', '#5d8d88'); ESCENA.cocina.rep = 9; ESCENA.cocina.suelo = '#9fc7bf'; ESCENA.juguetes.suelo = '#8f86c9';
  ESCENA.juguetes.tex = (c, n) => { c.fillStyle = '#8f86c9'; c.fillRect(0, 0, n, n); c.fillStyle = '#7e74bb'; c.fillRect(0, 0, n / 2, n / 2); c.fillRect(n / 2, n / 2, n / 2, n / 2); c.fillStyle = '#c9c1ee'; for (const [x, y] of [[.25, .75], [.75, .25]]) { c.beginPath(); c.arc(x * n, y * n, n / 11, 0, 7); c.fill(); } };
  ESCENA.estudio.suelo = '#c58a52'; ESCENA.estudio.tex = (c, n) => { for (let i = 0; i < 4; i++) { c.fillStyle = ['#c98f57', '#bd8049', '#d09a63', '#c28750'][i]; c.fillRect(0, i * n / 4, n, n / 4); c.fillStyle = '#9a6535'; c.fillRect(0, i * n / 4, n, 3); c.fillRect((i * 97) % n, i * n / 4, 3, n / 4); } };
  ESCENA.club.tex = (c, n) => { const k = n / 4, C = ['#4a3f6e', '#5a4c86', '#7a4a8c', '#3f5a90']; for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { c.fillStyle = C[(i * 3 + j * 2 + (i * j) % 3) % 4]; c.fillRect(i * k, j * k, k, k); c.strokeStyle = '#2f2848'; c.lineWidth = 4; c.strokeRect(i * k, j * k, k, k); } }; ESCENA.club.rep = 6; ESCENA.club.suelo = '#54477c';
}
