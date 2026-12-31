// Merendola Blindada: los retos. Cada uno pone su objetivo, su mapa y lo que hacen los rivales.
// g es la partida: tanques, reloj y herramientas (la monta juego.js)
'use strict';
const RETOS = {}, bolsa = (f, soft) => { const b = new Build(soft); f(b); return solid(b.geo()); };
{
  const H = Math.hypot, C = T3.MathUtils.clamp, cuenta = k => g => g.cnt[k] || 0;
  // Lo que suma el equipo vale, pero una parte tiene que ser tuya: el marcador se queda a las puertas hasta que la pones
  const minimo = q => Math.ceil(q / 4), tuyo = (k, mio) => g => Math.min(g.cnt[k] || 0, g.mis.q - Math.max(0, minimo(g.mis.q) - mio(g))), avisa = (mio, que) => g => { const f = minimo(g.mis.q) - mio(g); if (f > 0 && !g.me.dead && (g.cnt[que] || 0) >= g.mis.q - f && (g.ay || 0) < g.t) { g.ay = g.t + 7; g.say({ bailes: '¡Te toca! Baila tú en un plato', magdalenas: '¡Te toca! Aplasta tú alguna' }[que] || '¡Te toca! Derriba tú a uno', 2.4); } }, misDerribos = g => g.me.kills, misBailes = g => { if (Math.abs(g.me.v) > 2) g.anduvo = 1; return g.anduvo ? g.me.danced : 0; };   // sin moverse del sitio, un baile de rebote no cuenta
  const disco = (r, c, o = .5) => { const m = new T3.Mesh(new T3.CircleGeometry(r, 36), new T3.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5 })); m.rotation.x = -PI / 2; return m; };
  const aro = (R, c) => new T3.Mesh(new T3.TorusGeometry(R, .32, 8, 30), new T3.MeshBasicMaterial({ color: c, transparent: true, opacity: .95 }));
  const cerca = (g, t, l) => l.reduce((a, o) => { const d = H(o.x - t.x, o.z - t.z); return d < a[0] ? [d, o] : a; }, [1e9, null]);
  const suelto = (g, r = 38, m = 3) => { const p = { x: g.rnd(r, -r), z: g.rnd(r, -r) }; g.pushOut(p, m); return p; };
  // Modelos fijos: devuelven lo mismo que tankModel
  const fijo = (cuerpo, canon, o) => { const g = new T3.Group(), body = new T3.Group(), tur = new T3.Group(), gun = new T3.Group(), crew = new T3.Group(), eyes = new T3.Group(); if (cuerpo) body.add(solid(cuerpo)); tur.position.y = o.top; gun.position.y = o.gy || 0; if (canon) gun.add(solid(canon)); tur.add(gun, crew); crew.add(eyes); body.add(tur); g.add(body); return { g, body, tur, gun, crew, eyes, seat: 0, top: o.top, muzzle: o.len || 1, gunY: o.top + (o.gy || 0) }; };
  const MOD = {
    torre: () => fijo(geo('mtorre', b => b.add(lathe([[0, 0], [1.7, 0], [1.75, .4], [1.25, 2.3], [0, 2.3]]), '#8d3b32').add(tor(1.42, .14), '#ffd34d', 0, 1.3, 0, PI / 2).add(rbox(1.2, .8, .3, .1), '#fff6df', 0, 1.2, 1.25, -.2)), geo('mtorreg', b => b.add(dome(1.25), '#c9d2dc', 0, -.35, 0).add(cyl(1.27, .3), '#f0433a', 0, -.35, 0).add(cyl(.34, 1.9), '#3b3644', 0, .15, 1.3, PI / 2).add(tor(.34, .1), '#ffd34d', 0, .15, 2.2).add(sph(.22, 10, 8), '#ffffff', -.42, .35, .95).add(sph(.22, 10, 8), '#ffffff', .42, .35, .95).add(sph(.11, 8, 6), INK, -.42, .35, 1.14).add(sph(.11, 8, 6), INK, .42, .35, 1.14).add(rbox(.5, .12, .14, .04), INK, -.42, .6, 1, 0, 0, -.4).add(rbox(.5, .12, .14, .04), INK, .42, .6, 1, 0, 0, .4)), { top: 2.7, gy: 0, len: 2.4 }),
    diana: () => fijo(geo('mdiana', b => { b.add(cyl(.16, 2), '#8a5a32', 0, 1, 0).add(cyl(1, .3), '#8a5a32', 0, .15, 0); ['#f0433a', '#ffffff', '#f0433a', '#ffffff', '#ffc233'].forEach((c, i) => b.add(cyl(1.7 - i * .36, .3 + i * .05), c, 0, 2.7, 0, PI / 2)); }), null, { top: 2.7 }),
    carro: () => fijo(geo('mcarro', b => { b.add(rbox(3, .5, 4.4, .2), '#a5652c', 0, 1, 0).add(rbox(2.6, 1.1, 3.6, .25), '#e9c27a', 0, 1.7, 0); for (const s of [-1, 1]) for (const z of [-1.4, 1.4]) b.add(cyl(.85, .35), '#8a3b32', s * 1.6, .85, z, 0, 0, PI / 2).add(cyl(.3, .45), '#ffd34d', s * 1.6, .85, z, 0, 0, PI / 2); b.add(sph(.8), '#f0433a', -.6, 2.5, -.8).add(sph(.75), '#ffc233', .7, 2.5, -.6).add(rbox(.7, .7, 2.4, .3), '#e0a04e', .5, 2.6, .9, 0, .3).add(rbox(1, .9, .9, .1), '#ffcf3f', -.6, 2.5, .9, 0, .5).add(cyl(.06, 2.4, .06, 6), '#fff', 0, 3.4, -1.7).add(rbox(.1, .8, 1.3, .04), '#1f8fe0', 0, 4.1, -1); }), null, { top: 3 }),
    tarta: () => fijo(geo('mtarta', b => { b.add(cyl(2.6, .3), '#ffffff', 0, .3, 0).add(cyl(2.1, 1.2), '#ffdca8', 0, 1, 0).add(cyl(2.16, .35), '#ff7aa2', 0, 1.4, 0).add(cyl(1.4, 1), '#ffdca8', 0, 2.1, 0).add(cyl(1.46, .3), '#8fd9f2', 0, 2.5, 0); for (let i = 0; i < 6; i++) b.add(sph(.32, 10, 8), '#f0433a', Math.sin(i * 1.05) * 1.75, 1.85, Math.cos(i * 1.05) * 1.75); b.add(cyl(.12, .9), '#ffc233', 0, 3.1, 0).add(sph(.18, 8, 6), '#ff7a1f', 0, 3.7, 0, 0, 0, 0, 1, 1.6, 1); }), null, { top: 3 })
  };
  const FIJA = { n: 'Salero', muni: 14, voz: 0, base: 2, go: '', kill: '', die: '' };
  const est = o => ({ hp: 40, speed: 0, turn: 0, reload: .42, dmg: 16, shell: 28, rng: 30, tt: 3.2, ab: '', cd: 99, use: '', ...o });

  // ---------- Los de siempre ----------
  RETOS.derribos = { n: 'Derribos del equipo', meta: q => `Derribad ${q} tanques entre todos`, grito: '¡A por ellos!', val: tuyo('derribos', misDerribos), paso: avisa(misDerribos, 'derribos') };
  RETOS.bailes = { n: 'Bailes en platos rivales', meta: q => `Sumad ${q} bailes en platos rivales`, grito: '¡A bailar!', val: tuyo('bailes', misBailes), paso: avisa(misBailes, 'bailes') };
  RETOS.magdalenas = { n: 'Magdalenas aplastadas', meta: q => `Aplastad ${q} magdalenas`, grito: '¡Aplasta!', val: tuyo('magdalenas', g => g.me.dulces | 0), paso: avisa(g => g.me.dulces | 0, 'magdalenas') };
  RETOS.compas = { n: 'Disparos a compás', meta: q => `Acierta ${q} disparos a compás`, grito: '¡Sigue el aro!', val: cuenta('compas') };
  RETOS.jefe = { n: 'Jefe', meta: () => 'Vence al jefe', grito: '¡Dale por detrás!', val: cuenta('jefe'), hud: g => { const b = g.tanks.find(t => t.boss); return [Math.ceil(b.hp / b.d.hp * 100), 100, Math.ceil(b.hp / b.d.hp * 100) + ' %']; },
    ini(g) { g.J = { f: 0, s: null, z: [], cae: [], prox: 0 }; }, paso(g, dt) { pelea(g, dt); } };

  // ---------- Los jefes, en tres momentos ----------
  // Al perder un tercio de vida para, avisa en el suelo, suelta su golpe y se queda mareado: ahí todo le duele el doble.
  // Cada uno: [golpe, frase] del segundo momento y [golpe, frase] del tercero
  const JEFES = {
    zanahorios: [['llama', '¡Guarnición, a la mesa!'], ['lluvia', '¡Ración de verdura para todos!']], brocolon: [['ola', '¡Brocolón pisa fuerte!'], ['olas', '¡Brocolón MUY enfadado!']],
    cubito: [['hielo', '¡Suelo recién fregado… y congelado!'], ['granizo', '¡Hielo para todas las copas!']], momirollo: [['rueda', '¡Que se me va el rollo!'], ['ruedas', '¡Rollo de doble capa!']],
    troncoso: [['raiz', '¡Os voy a echar raíces!'], ['raices', '¡Esto se convierte en bosque!']], aguazombi: [['charco', '¡Se me sale todo por abajo!'], ['charcos', '¡Zona húmeda!']]
  }, OTRO = [['ola', '¡Ahora voy en serio!'], ['lluvia', '¡Pues comida para todos!']];
  const verdura = () => bolsa(b => b.add(cyl(.12, 2.4, .75, 10), '#ff8a1f', 0, 1.2, 0).add(cyl(.3, 1, .05, 6), '#5fbf3a', -.2, 2.8, 0, 0, 0, .3).add(cyl(.3, 1.1, .05, 6), '#79d14b', .2, 2.8, 0, 0, 0, -.3)), hielos = () => bolsa(b => b.add(rbox(1.7, 1.7, 1.7, .25), '#bfefff', 0, 1, 0, .3, .4, .2)), tocon = () => bolsa(b => b.add(cyl(.7, 2.6, .08, 7), '#8a5a32', 0, 1.2, 0).add(cyl(.4, 1.6, .05, 6), '#6f4526', .7, .7, .2, 0, 0, -.4).add(sph(.35, 8, 6), '#79d14b', -.35, 1.7, .2));
  // Marca un círculo en el suelo y, al acabar el aviso, estalla
  const marca = (g, x, z, r, t, o = {}) => { const J = g.J, m = disco(r, o.c || '#ff3b30', .2), b = new T3.Mesh(new T3.RingGeometry(r * .93, r, 40), new T3.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .9, depthWrite: false })); b.position.z = .03; m.add(b); m.position.set(x, g.ground(x, z) + .12, z); g.pon(m); let q = null; if (o.cae) { q = o.cae(); q.position.set(x, 60, z); g.pon(q); } J.z.push({ x, z, r, t, T: t, m, q, d: 26, ...o, m2: 0 }); };
  const dale = (g, b, o, d) => { if (o.team || o.dead) return; o.damage(o.human ? d : d * .4, b, 0, ''); };
  const golpes = {
    llama(g) { const l = ['tenedor', 'momirollo']; l.forEach((id, i) => { const p = TODOS.find(p => p.id === id), t = g.crea(p, null, 1, { x: i ? 34 : -34, z: 34, unico: true, slot: 3 + i }); t.hp = t.d.hp *= .4; t.d.dmg *= .6; g.pushOut(t, 2); g.burst(t.x, 3, t.z, 20, ['#ffc233', '#ffffff', '#ff7a1f'], 10, .5); }); },
    lluvia(g, b, d, n = 7) { for (let i = 0; i < n; i++) { const a = g.rnd(6.28), r = i ? g.rnd(15, 5) : 0; marca(g, C(g.me.x + Math.sin(a) * r, -42, 42), C(g.me.z + Math.cos(a) * r, -42, 42), 3.4, d + i * .16, { cae: verdura, c2: ['#ff8a1f', '#5fbf3a', '#ffd23f'] }); } },
    granizo(g, b, d) { golpes.hielo(g, b, d); for (let i = 0; i < 6; i++) { const a = g.rnd(6.28), r = i ? g.rnd(14, 5) : 0; marca(g, C(g.me.x + Math.sin(a) * r, -42, 42), C(g.me.z + Math.cos(a) * r, -42, 42), 3.2, d + i * .2, { cae: hielos, c: '#2f9bff', c2: ['#bfefff', '#ffffff', '#6fd0ff'] }); } },
    ola(g, b, d) { marca(g, b.x, b.z, 11, d, { d: 32, ola: 1 }); }, olas(g, b, d) { golpes.ola(g, b, d); marca(g, g.me.x, g.me.z, 5.5, d + 1, { d: 24, ola: 1 }); },
    hielo(g, b, d) { g.J.hielo = g.now + d + 8; marca(g, b.x, b.z, 7, d, { d: 18, c: '#2f9bff', ola: 1 }); const m = disco(46, '#bfefff', .34); m.position.y = .1; g.pon(m); g.J.pista = m; },
    rueda(g, b, d, n = 1) { const a = Math.atan2(g.me.x - b.x, g.me.z - b.z), m = disco(1, '#ff3b30', .3); m.geometry.dispose(); m.geometry = new T3.PlaneGeometry(6.4, 34).translate(0, -17, 0); m.rotation.set(-PI / 2, 0, a, 'YXZ'); m.rotation.set(-PI / 2, a, 0, 'YXZ'); m.position.set(b.x, g.ground(b.x, b.z) + .13, b.z); g.pon(m); g.J.rueda = { a, t: d, T: d, l: 1.25, m, n, da: new Set() }; },
    ruedas(g, b, d) { golpes.rueda(g, b, d, 2); },
    raiz(g, b, d, ab = 0) { const a = Math.atan2(g.me.x - b.x, g.me.z - b.z) + ab; for (let i = 1; i < 8; i++) { const x = b.x + Math.sin(a) * i * 5, z = b.z + Math.cos(a) * i * 5; if (Math.abs(x) < 43 && Math.abs(z) < 43) marca(g, x, z, 2.9, d + i * .12, { sube: tocon, c: '#b5651d', c2: ['#8a5a32', '#79d14b', '#5a3a1e'] }); } }, raices(g, b, d) { for (const s of [-.5, 0, .5]) golpes.raiz(g, b, d, s); },
    charco(g, b, d, n = 3) { for (let i = 0; i < n; i++) { const a = g.rnd(6.28), r = i ? g.rnd(13, 7) : 0; marca(g, C(g.me.x + Math.sin(a) * r, -42, 42), C(g.me.z + Math.cos(a) * r, -42, 42), 4.6, d + i * .1, { d: 12, c: '#7bd63a', c2: ['#7bd63a', '#b6ff6b', '#ffffff'], queda: 6 }); } }, charcos(g, b, d) { golpes.charco(g, b, d, 5); }
  };
  function pelea(g, dt) {
    const J = g.J, b = g.tanks.find(t => t.boss); if (!b) return; const id = b.p.cabeza || b.p.id, L = JEFES[id] || OTRO, v = b.hp / b.d.hp;
    if (J.pista && J.hielo < g.now) { g.quita(J.pista); J.pista = null; }
    if (b.dead) { for (const o of J.z) { g.quita(o.m); if (o.q) g.quita(o.q); } J.z = []; if (J.rueda) { g.quita(J.rueda.m); J.rueda = null; } J.s = null; return; }
    // Cambio de momento, o repetir el golpe cada doce segundos (nueve en el último)
    const sube = J.f < 2 && v <= (J.f ? .33 : .66); if (!J.s && (sube || J.f && g.now > J.prox)) {
      if (sube) { J.f++; g.say(L[J.f - 1][1], 2.2, b.p); if (g.me.auto !== true) g.snd.talk(b.p, 'entra'); }
      // Zanahorios llama a la guarnición una sola vez; luego repite la lluvia, más corta
      const k = !sube && L[J.f - 1][0] === 'llama' ? 'lluvia' : L[J.f - 1][0], d = g.mis.ayuda ? 2.1 : sube ? 1.6 : 1.4; J.s = { t: d + (k.startsWith('rueda') ? 1.4 * (k === 'ruedas' ? 2 : 1) + .2 : .9) }; b.paron = g.now + J.s.t + 3; J.k = k; golpes[k](g, b, d, k === 'lluvia' && J.f < 2 ? 4 : 6); g.tone(150, 320, d * .8, .22, 'sawtooth');
    }
    if (J.s) { J.s.t -= dt; if (J.s.t <= 0) { J.s = null; J.prox = g.now + 3 + (J.f > 1 ? 9 : 12); b.paron = b.doble = g.now + 3; b.dizzy = 3; g.num(b.x, b.y + 4.6, b.z, '¡Doble!', '#ffd23f', 1.1); if (!J.dicho) { J.dicho = 1; g.say('¡Está mareado: ahora duele el doble!', 1.8); } } }
    const R = J.rueda; if (R) {
      R.t -= dt; R.m.material.opacity = R.t > 0 ? .2 + .25 * (1 - R.t / R.T) + .1 * Math.sin(g.now * 20) : .1; b.yaw = R.a;
      if (R.t < 0) { b.x += Math.sin(R.a) * 27 * dt; b.z += Math.cos(R.a) * 27 * dt; g.pushOut(b, 2.4); b.v = 20; g.shake(.12); for (const o of g.tanks) if (!R.da.has(o) && H(o.x - b.x, o.z - b.z) < 4.6) { R.da.add(o); dale(g, b, o, 32); if (!o.team) { o.rx += Math.sin(R.a) * 6; o.rz += Math.cos(R.a) * 6; } } if (R.t < -R.l) { g.quita(R.m); J.rueda = null; b.v = 0; if (R.n > 1) golpes.rueda(g, b, .7, R.n - 1); } }
    }
    for (let i = J.z.length; i--;) { const o = J.z[i]; o.t -= dt; const k = C(1 - o.t / o.T, 0, 1);
      if (!o.ya) { o.m.material.opacity = .16 + .4 * k * k + (o.t < .5 ? .12 * Math.sin(g.now * 34) : 0); if (o.q) { o.q.position.y = g.ground(o.x, o.z) + Math.max(0, o.t) * 38; o.q.rotation.y += dt * 7; } }
      if (o.t <= 0 && !o.ya) { o.ya = 1; const y = g.ground(o.x, o.z), c = o.c2 || ['#ffffff', '#ffd23f', '#ff7a1f']; g.burst(o.x, y + 1, o.z, o.ola ? 34 : 16, c, o.ola ? 17 : 10, .45); if (g.H === undefined || g.now > g.H) { g.H = g.now + .1; g.snd.boom({ x: o.x, y, z: o.z }, o.ola ? 1.1 : .5); } g.shake(Math.min(.4, 6 / (4 + H(o.x - g.me.x, o.z - g.me.z)))); if (o.ola) for (let j = 0; j < 30; j++) { const a = j * .2094; g.bit(o.x + Math.sin(a) * 2, y + .8, o.z + Math.cos(a) * 2, Math.sin(a) * o.r * 1.8, 1.5, Math.cos(a) * o.r * 1.8, .7, .55, c[j % c.length], 0); } for (const t of g.tanks) if (H(t.x - o.x, t.z - o.z) < o.r + .6) dale(g, b, t, o.d);
        if (o.sube) { o.q = o.sube(); o.q.position.set(o.x, y, o.z); g.pon(o.q); } o.m.children[0].visible = false; if (!o.queda) o.m.visible = false; o.fin = o.queda ? -o.queda : o.sube ? -1.1 : -.25; }
      if (o.ya && o.queda) { o.m.material.opacity = .5 + .08 * Math.sin(g.now * 5); o.q2 = (o.q2 || 0) + dt; if (o.q2 > .5) { o.q2 = 0; for (const t of g.tanks) if (!t.team && !t.dead && H(t.x - o.x, t.z - o.z) < o.r) { t.slow = .6; dale(g, b, t, 7); } } }
      if (o.ya && o.sube) o.q.scale.y = C(Math.min(-o.t * 9, (o.t + 1.1) * 4), .01, 1);
      if (o.ya && o.t < o.fin) { g.quita(o.m); if (o.q) g.quita(o.q); J.z.splice(i, 1); }
    }
  }
  RETOS.batalla = { n: '', meta: q => `Ocupad el plato hasta ${q} puntos y aguantad ahí el último baile`, grito: '¡Al plato!', val: g => g.score[0] };
  RETOS.puntos = { n: '', meta: q => `Llegad a ${q} puntos antes que ellos`, grito: '¡Al plato!', val: g => g.score[0], contra: g => g.score[1], pierde: 'Se han comido los puntos antes que vosotros.' };
  RETOS.aguanta = { n: 'Segundos en pie', meta: q => `Aguanta ${q} segundos dando guerra`, grito: '¡Aguanta!', ini(g) { g.S = 0; },
    // El reloj de aguantar solo corre si disparas: escondido y quieto no cuenta
    paso(g, dt) { if (g.t < 6 || g.me.dead || g.now - g.me.shotT < 6) g.S += dt; else if ((g.ay || 0) < g.t) { g.ay = g.t + 5; g.say('¡Dispara, que si no no cuenta!', 2); } }, val: g => g.S };

  // ---------- Avanzar a cubierto ----------
  const tramo = g => { g.S = avance(g.me.x, g.me.z, g.S); for (const c of [TRAMO[0] + 15, TRAMO[0] + TRAMO[1] + TRAMO[2] + 15]) if (g.S > c && g.CP < c) { g.CP = c; g.say('¡Punto de control!', 1.2); g.snd.heal(); g.me.hp = Math.min(g.me.d.hp, g.me.hp + 50); } g.guia = g.S > LARGO - 24 ? { ...enRuta(LARGO), n: 'Meta' } : enRuta(g.S + 16); };
  const enCarril = (g, s, u = 0) => { const p = enRuta(s); return { x: p.x + Math.cos(p.a) * -u, z: p.z + Math.sin(p.a) * u, yaw: p.a }; };
  const meta = g => { const m = bolsa(b => { for (const s of [-1, 1]) b.add(cyl(.4, 8), '#fff', s * 7, 4, 0); for (let i = 0; i < 12; i++) for (let j = 0; j < 2; j++) b.add(rbox(1.2, 1, .4, .08), (i + j) % 2 ? INK : '#fff', i * 1.2 - 6.6, 6.6 + j, 0); }); m.position.set(RUTA[5][0], 0, 38); g.pon(m); };
  RETOS.avanza = {
    n: 'Camino recorrido', plan: 'trinchera', meta: () => 'Llega a la meta cubriéndote de los cañones', grito: '¡De escondite en escondite!', q: 100, pals: 0, vidas: 4, tres: 'vidas',
    ini(g) { g.S = 0; g.CP = 0; meta(g); const n = { facil: 8, normal: 10, dificil: 12 }[nv(g.mis.lv)]; TORRES.filter((t, i) => n === 12 || i % 6 < (n === 10 ? 5 : 4)).forEach(([x, z]) => g.crea(FIJA, null, 1, { x, z, fijo: true, unico: true, mudo: true, modelo: MOD.torre(), d: est(), cerebro: 'torre' })); },
    salida: (g, t) => t.team ? null : enCarril(g, g.CP || 0, t.human ? 0 : 5), paso(g) { if (!g.me.dead) tramo(g); }, val: g => g.S / (LARGO - 5) * 100, hud: g => [g.S, LARGO, Math.min(99, Math.floor(g.S / LARGO * 100)) + ' %']
  };
  // ---------- Que te pilla el rodillo ----------
  RETOS.huida = {
    n: '¡Corre, que viene!', plan: 'pasillo', meta: () => 'Llega a la meta antes de que te aplaste el rodillo', grito: '¡CORRE!', q: 100, pals: 0, vidas: 4, tres: 'vidas',
    ini(g) { g.S = 0; g.CP = 0; g.R = -20; meta(g); g.rod = new T3.Group(); g.rod2 = bolsa(b => { b.add(cyl(4.6, 21, 4.6, 26), '#d9a566', 0, 0, 0, 0, 0, PI / 2).add(cyl(1.2, 27), '#a5652c', 0, 0, 0, 0, 0, PI / 2); for (let i = 0; i < 6; i++) b.add(rbox(21, .3, 1.1, .1), '#c08a4a', 0, Math.cos(i * 1.047) * 4.55, Math.sin(i * 1.047) * 4.55, i * 1.047, 0, 0); }); g.rod.add(g.rod2); g.pon(g.rod); },
    salida: (g, t) => { g.R = Math.min(g.R, (g.CP || 0) - 24); return enCarril(g, g.CP || 0); },
    paso(g, dt) {
      if (!g.me.dead) { tramo(g); const k = { facil: .62, normal: .7, dificil: .78 }[nv(g.mis.lv)], lejos = g.S - g.R; g.R += g.me.d.speed * (k + (lejos > 28 ? .45 : 0) + (lejos > 42 ? .1 : 0)) * (g.t < 3 ? 0 : 1) * dt; if (lejos < 6) { g.me.inv = g.me.sh = 0; g.me.boom(null); g.say('¡Aplastado!', 1.4); } if (lejos < 26) g.shake(.12 + (26 - lejos) * .012); }
      const p = g.R < 0 ? { x: RUTA[0][0], z: -40 + g.R, a: 0 } : enRuta(g.R); g.rod.position.set(p.x, 4.6, p.z); g.rod.rotation.y += Math.atan2(Math.sin(p.a - g.rod.rotation.y), Math.cos(p.a - g.rod.rotation.y)) * Math.min(1, dt * 5); g.rod2.rotation.x = g.now * 2.4; if (Math.random() < .5) g.bit(p.x + g.rnd(9, -9), .5, p.z, 0, 3, 0, .7, .5, '#fff3d2', -1);
    }, val: g => g.S / (LARGO - 5) * 100, hud: g => [g.S, LARGO, Math.min(99, Math.floor(g.S / LARGO * 100)) + ' %', C(1 - (g.S - g.R - 6) / 40, 0, 1), 1, 'a ' + Math.max(0, Math.round(g.S - g.R - 6)) + ' m']
  };
  // ---------- Escoltar el carro ----------
  RETOS.escolta = {
    n: 'Quédate cerca del carro', plan: 'pasillo', meta: () => 'Lleva el carro de la merienda hasta la meta', grito: '¡Que no toquen el carro!', q: 100, foes: 3,
    ini(g) { g.S = 0; meta(g); g.carro = g.crea({ ...FIJA, n: 'El carro' }, null, 0, { ...enRuta(9), fijo: true, unico: true, modelo: MOD.carro(), d: est({ hp: { facil: 1100, normal: 1500, dificil: 1500 }[nv(g.mis.lv)] }), cerebro: 'nada' }); g.S = 9; },
    salida(g, t) { return t.team ? enCarril(g, Math.min(LARGO - 4, g.S + 38), (t.slot - 1) * 6) : t.human || !g.carro ? enCarril(g, Math.max(0, g.S - 9), (t.slot - 1) * 5) : null; },
    paso(g, dt) { const c = g.carro; if (c.dead) return g.fin(false, 'Se han comido la merienda del carro.'); const d = H(g.me.x - c.x, g.me.z - c.z); g.ok = !g.me.dead && d < 15; if (g.ok) { g.S += 5 * dt; const p = enRuta(g.S); c.x = p.x; c.z = p.z; c.yaw += Math.atan2(Math.sin(p.a - c.yaw), Math.cos(p.a - c.yaw)) * Math.min(1, dt * 4); c.v = 5; } else c.v = 0; g.guia = d > 11 ? { x: c.x, z: c.z, n: 'Carro' } : null; },
    ir: (g, t) => t.team ? { x: g.carro.x + g.rnd(14, -14), z: g.carro.z + g.rnd(14, -14), t: 2.5 } : { x: g.carro.x + g.rnd(8, -8), z: g.carro.z + g.rnd(8, -8), t: 2 }, prefiere: g => g.carro.t % 9 < 5 ? g.carro : g.me,
    val: g => g.S / (LARGO - 3) * 100, hud: g => [g.S, LARGO, Math.floor(g.S / LARGO * 100) + ' %', g.carro.hp, g.carro.d.hp, 'Carro ' + Math.ceil(g.carro.hp / g.carro.d.hp * 100)]
  };
  // ---------- Carrera de aros ----------
  RETOS.carrera = {
    n: 'Cruza los aros antes que nadie', meta: q => `Cruza ${q} aros antes que los demás`, grito: '¡Preparados… ya!', foes: 3, pals: 0, tres: 'caidas',
    ini(g) { g.aros = []; for (let i = 0; i < 8; i++) { const a = PI + i * PI / 4 + .35, p = { x: Math.sin(a) * (i % 2 ? 34 : 27), z: Math.cos(a) * (i % 2 ? 34 : 27) }; g.pushOut(p, 3.6); g.aros.push(p); } g.a1 = aro(3.3, '#ffc233'); g.a2 = aro(3.3, '#ffffff'); g.a2.material.opacity = .35; g.pon(g.a1, g.a2); for (const t of g.tanks) { t.aro = 0; if (t.team) { t.paz = true; t.d.speed = g.me.d.speed * { facil: .73, normal: .85, dificil: .98 }[nv(g.mis.lv)] * (1 - t.slot * .03); t.d.turn = 4.6; } } },
    salida: (g, t) => ({ x: t.human ? -3 : 3 + t.slot * 6, z: -39, yaw: 0 }),
    paso(g) { for (const t of g.tanks) { if (t.dead) continue; const p = g.aros[t.aro % 8]; if (H(p.x - t.x, p.z - t.z) < 4) { t.aro++; t.ai.goal = null; if (t.human) { g.snd.pop(1); g.burst(p.x, 3, p.z, 14, ['#ffc233', '#ffffff'], 9, .35); } } }
      const n = g.me.aro, p = g.aros[n % 8], q = g.aros[(n + 1) % 8]; g.a1.position.set(p.x, g.ground(p.x, p.z) + 3, p.z); g.a1.rotation.y = Math.atan2(p.x - g.me.x, p.z - g.me.z); g.a2.position.set(q.x, g.ground(q.x, q.z) + 3, q.z); g.a2.rotation.y = Math.atan2(q.x - p.x, q.z - p.z); g.a2.visible = n + 1 < g.mis.q; g.guia = { ...p, n: 'Aro' }; if (Math.max(0, ...g.tanks.filter(t => t.team).map(t => t.aro)) >= g.mis.q) g.fin(false, 'Te han ganado la carrera.'); },
    ir: (g, t) => t.team ? { ...g.aros[t.aro % 8], t: 4 } : null, val: g => g.me.aro, contra: g => Math.max(0, ...g.tanks.filter(t => t.team).map(t => t.aro || 0))
  };
  // ---------- Robar la tarta ----------
  RETOS.roba = {
    n: 'Coge la tarta y llévala a tu base', meta: q => q === 1 ? 'Roba la tarta y llévala a tu base' : `Roba ${q} tartas y llévalas a tu base`, grito: '¡A por la tarta!', foes: 3, pals: 2,
    ini(g) { const [hx, hz] = g.base ? g.base(1) : [0, -37]; g.hogar = { x: hx, z: hz }; g.nido = { x: -hx, z: -hz * (g.base ? 1 : 36 / 37) }; g.pushOut(g.nido, 3); g.pushOut(g.hogar, 3); g.casa = { ...g.nido }; g.lleva = null; const d = disco(4, TEAM[0], .5); d.position.set(g.hogar.x, g.ground(g.hogar.x, g.hogar.z) + .1, g.hogar.z); const e = disco(3.4, TEAM[1], .45); e.position.set(g.nido.x, g.ground(g.nido.x, g.nido.z) + .1, g.nido.z); g.tarta = MOD.tarta().g; g.tarta.scale.setScalar(.75); g.pon(d, e, g.tarta); },
    paso(g, dt) { const m = g.me; if (g.lleva && m.dead) { g.lleva = null; g.cae = 14; g.nido.x = m.x; g.nido.z = m.z; g.pushOut(g.nido, 2); g.say('¡Se te ha caído! Vuelve a por ella', 1.5); } if (g.cae > 0 && !g.lleva && (g.cae -= dt) <= 0) { Object.assign(g.nido, g.casa); g.say('La tarta vuelve a su sitio', 1.3); } if (!g.lleva && !m.dead && H(m.x - g.nido.x, m.z - g.nido.z) < 4.2) { g.lleva = m; g.say('¡La tienes! ¡A casa!', 1.4); g.snd.heal(); } if (g.lleva && H(m.x - g.hogar.x, m.z - g.hogar.z) < 4.6) { g.lleva = null; g.cae = 0; Object.assign(g.nido, g.casa); g.cnt.roba = (g.cnt.roba || 0) + 1; g.say('¡Tarta en casa!', 1.4); g.snd.win(); g.burst(m.x, 3, m.z, 30, ['#ffc233', '#ff7aa2', '#ffffff'], 12, .4); } const p = g.lleva ? { x: m.x, y: m.y + 5.4, z: m.z } : { ...g.nido, y: g.ground(g.nido.x, g.nido.z) }; g.tarta.position.set(p.x, p.y, p.z); g.tarta.scale.setScalar(g.lleva ? .45 : .75); g.tarta.rotation.y = g.now; g.guia = g.lleva ? { ...g.hogar, n: 'Base' } : { ...g.nido, n: 'Tarta' }; },
    ir: (g, t) => t.team ? g.lleva ? { x: g.me.x + g.rnd(8, -8), z: g.me.z + g.rnd(8, -8), t: 1.5 } : t.slot === 1 ? { x: g.casa.x + g.rnd(12, -12), z: g.casa.z + g.rnd(4, -12), t: 3 } : t.slot ? null : { x: g.rnd(30, -30), z: g.rnd(20, -5), t: 5 } : t === g.me ? null : { x: g.me.x + g.rnd(9, -9), z: g.me.z + g.rnd(9, -9), t: 2 }, val: cuenta('roba')
  };
  // ---------- Defender la tarta ----------
  RETOS.defiende = {
    n: 'Protege la tarta', meta: q => `Protege la tarta ${q} segundos`, grito: '¡Que nadie toque la tarta!', foes: 3, pals: 1,
    ini(g) { const p = { x: 0, z: -23 }; g.pushOut(p, 4); g.obj = g.crea({ ...FIJA, n: 'La tarta' }, null, 0, { ...p, fijo: true, unico: true, modelo: MOD.tarta(), d: est({ hp: g.mis.tarta || { facil: 950, normal: 1150, dificil: 1150 }[nv(g.mis.lv)] }), cerebro: 'nada' }); },
    salida: (g, t) => t.team ? { x: (t.slot - 1) * 17, z: t.slot === 1 ? 39 : 24, yaw: PI } : t.fijo ? null : { x: t.human ? 0 : 12, z: -38, yaw: 0 },
    paso(g) { if (g.obj.dead) return g.fin(false, 'Se han zampado la tarta.'); g.guia = H(g.me.x - g.obj.x, g.me.z - g.obj.z) > 20 ? { x: g.obj.x, z: g.obj.z, n: 'Tarta' } : null; }, prefiere: g => g.obj,
    ir: (g, t) => { const a = g.rnd(6.3), r = t.team ? g.rnd(20, 12) : g.rnd(12, 6); return { x: g.obj.x + Math.sin(a) * r, z: g.obj.z + Math.cos(a) * r, t: 3 }; }, val: g => g.t, hud: g => [g.t, g.mis.q, Math.floor(g.t) + ' / ' + g.mis.q, g.obj.hp, g.obj.d.hp, 'Tarta ' + Math.ceil(g.obj.hp / g.obj.d.hp * 100)]
  };
  // ---------- Tiro a la diana ----------
  RETOS.dianas = {
    n: 'Dianas acertadas', meta: q => `Acierta ${q} dianas`, grito: '¡Puntería!', foes: 0, pals: 0, sinTrampa: true, sinBichos: true,
    ini(g) { g.reloj = g.mis.q * (g.me.d.reload + { facil: 3.4, normal: 2.7, dificil: 2.1 }[nv(g.mis.lv)]); for (let i = 0; i < 5; i++) g.crea({ ...FIJA, n: 'Diana' }, null, 1, { fijo: true, mudo: true, modelo: MOD.diana(), d: est({ hp: 1 }), cerebro: 'diana', espera: .8 }); },
    salida(g, t) { if (!t.fijo) return { x: 0, z: -34, yaw: 0 }; const m = g.me || { x: 0, z: -34 }, a = (g.view ? g.view.yaw : 0) + g.rnd(1.1, -1.1), r = g.rnd(34, 13), p = { x: C(m.x + Math.sin(a) * r, -40, 40), z: C(m.z + Math.cos(a) * r, -40, 40) }; g.pushOut(p, 3); t.bx = p.x; t.bz = p.z; return p; }, val: cuenta('derribos')
  };
  // ---------- Sin que te vean ----------
  RETOS.sigilo = {
    n: 'Que no te vean los focos', meta: q => `Coge ${q} cucharas sin que te pillen los focos`, grito: '¡Chsss…!', sinTrampa: true, foes: 0, pals: 0, sinTiros: true, vidas: 3, tres: 'vidas', sinBichos: true,
    ini(g) { g.al = 0; g.cu = []; for (let i = 0; i < g.mis.q; i++) { const a = i * 2.4 + 1, r = 16 + (i * 7) % 22, p = { x: Math.sin(a) * r, z: Math.cos(a) * r }; g.pushOut(p, 3); p.m = bolsa(b => b.add(cyl(.14, 2.2, .14, 8), '#ffd34d', 0, 1.2, 0).add(sph(.65), '#ffd34d', 0, 2.7, 0, 0, 0, 0, .8, 1.25, .4)); p.m.position.set(p.x, g.ground(p.x, p.z), p.z); g.pon(p.m); g.cu.push(p); }
      g.fo = Array.from({ length: { facil: 4, normal: 6, dificil: 8 }[nv(g.mis.lv)] }, (_, i) => { const m = disco(5.5, '#ffef9a', .55), h = new T3.Mesh(new T3.ConeGeometry(5.5, 40, 24, 1, true), new T3.MeshBasicMaterial({ color: '#fff3b0', transparent: true, opacity: .13, depthWrite: false, side: T3.DoubleSide })); g.pon(m, h); const a = i * 6.28 / 6; return { m, h, x: Math.sin(a) * 26, z: Math.cos(a) * 20 + 12, tx: 0, tz: 0, v: g.rnd(8.5, 5.5) }; }); },
    paso(g, dt) {
      const m = g.me, verde = LETTUCE.some(l => H(m.x - l[0], m.z - l[1]) < l[2] + .6); let luz = false;
      for (const f of g.fo) { const d = H(f.tx - f.x, f.tz - f.z); if (d < 1 || !f.ya) { f.ya = 1; const c = Math.random() < .35 && g.cu.length ? g.pick(g.cu) : { x: g.rnd(38, -38), z: g.rnd(38, -30) }; f.tx = c.x + g.rnd(6, -6); f.tz = c.z + g.rnd(6, -6); } else { f.x += (f.tx - f.x) / d * f.v * dt; f.z += (f.tz - f.z) / d * f.v * dt; } f.m.position.set(f.x, g.ground(f.x, f.z) + .35, f.z); f.h.position.set(f.x, 20, f.z); if (!m.dead && !m.inv && !verde && H(m.x - f.x, m.z - f.z) < 5.6) luz = true; f.m.material.color.set(luz ? '#ff8d85' : '#ffef9a'); }
      g.al = C(g.al + (luz ? 1.35 : -.6) * dt, 0, 1); if (luz && Math.random() < .2) g.tone(900, 700, .07, .12, 'square'); if (g.al >= 1) { g.al = 0; m.boom(null); g.say('¡Te han visto!', 1.5); }
      for (let i = g.cu.length; i--;) { const c = g.cu[i]; c.m.rotation.y = g.now * 2; if (!m.dead && H(c.x - m.x, c.z - m.z) < 3) { g.quita(c.m); g.cu.splice(i, 1); g.cnt.sigilo = (g.cnt.sigilo || 0) + 1; g.snd.heal(); g.burst(c.x, 2, c.z, 14, ['#ffd34d', '#fff'], 8, .3); } }
      const n = cerca(g, m, g.cu)[1]; g.guia = n && { x: n.x, z: n.z, n: 'Cuchara' };
    }, val: cuenta('sigilo'), hud: g => [g.cnt.sigilo || 0, g.mis.q, (g.cnt.sigilo || 0) + ' / ' + g.mis.q, g.al, 1, g.al > .05 ? '¡Te ven!' : 'Oculto']
  };
  // ---------- Patata caliente ----------
  RETOS.patata = {
    n: 'Pasa la patata chocando', meta: () => 'Pasa la patata chocando y sé el último en pie', grito: '¡Patata caliente!', foes: 4, pals: 0, sinTiros: true, vidas: 2, sinBichos: true,
    ini(g) { g.mis.q = g.tanks.filter(t => t.team).length; g.pt = bolsa(b => { b.add(sph(1.1), '#c98f55', 0, 0, 0, 0, 0, .4, 1.25, .9, .95).add(cyl(.09, .7, .09, 6), '#3b3644', 0, 1.1, 0).add(sph(.28, 8, 6), '#ff7a1f', 0, 1.5, 0); for (let i = 0; i < 6; i++) b.add(sph(.12, 6, 5), '#8a5a32', Math.sin(i * 2.4) * 1.05, (i % 3 - 1) * .5, Math.cos(i * 2.4) * .85); }); g.pon(g.pt); for (const t of g.tanks) if (t.team) { t.paz = true; t.d.speed = g.me.d.speed * { facil: .84, normal: .94, dificil: 1.02 }[nv(g.mis.lv)]; } g.da = (t, s) => { g.tiene = t; if (s) g.mecha = s; g.pasa = .9; if (t.human) g.say('¡La tienes tú!', 1); g.tone(500, 900, .12, .2); }; g.da(g.pick(g.tanks.filter(t => t.team)), 14); },
    salida: (g, t) => { const a = (t.human ? 0 : 1 + t.slot) * 1.2566 + PI; return { x: Math.sin(a) * 25, z: Math.cos(a) * 25, yaw: a + PI }; },
    paso(g, dt) {
      const vivos = g.tanks.filter(t => !t.dead); let h = g.tiene; if (h.dead && vivos.length) { g.da(g.pick(vivos), g.mecha > 5 ? 0 : 12); h = g.tiene; } g.mecha -= dt; g.pasa -= dt; if (g.pasa <= 0) for (const o of vivos) if (o !== h && !o.inv && H(o.x - h.x, o.z - h.z) < 4.4) { if (h.human) g.pasadas = 1; g.da(o); g.snd.pop(1); break; }
      h = g.tiene; g.pt.position.set(h.x, h.y + 6 + Math.sin(g.now * 9) * .25, h.z); g.pt.rotation.y = g.now * 3; g.pt.scale.setScalar(1 + (g.mecha < 4 ? .25 * Math.abs(Math.sin(g.now * 12)) : 0)); if (Math.random() < .4) g.bit(h.x, h.y + 8, h.z, g.rnd(2, -2), 3, g.rnd(2, -2), .3, .4, g.pick(['#ff7a1f', '#ffd23f']), 3);
      if (g.mecha < 5 && (g.mecha + dt) % .5 < g.mecha % .5) g.tone(1000, 1000, .05, .14, 'square'); if (g.mecha <= 0) { h.inv = h.sh = 0; h.boom(null); if (h.team) { h.dead = 1e9; g.cnt.patata = (g.cnt.patata || 0) + 1; g.feed(h.p.n + ' se quema'); } const v = g.tanks.filter(t => !t.dead); g.mecha = 12; if (v.length) g.da(!g.pasadas && !g.me.dead ? g.me : g.pick(v), 12); } g.guia = h.human ? null : { x: h.x, z: h.z, n: 'Patata' };
    },
    ir(g, t) { const h = g.tiene, l = g.tanks.filter(o => o !== t && !o.dead); if (h === t) { const v = cerca(g, t, l)[1]; return v && { x: v.x, z: v.z, t: .5 }; } const a = Math.atan2(t.x - h.x, t.z - h.z) + g.rnd(.9, -.9), d = H(t.x - h.x, t.z - h.z), r = d < 22 ? 16 : 6, p = { x: C(t.x + Math.sin(a) * r, -40, 40), z: C(t.z + Math.cos(a) * r, -40, 40) }; if (Math.abs(p.x) > 38 && Math.abs(p.z) > 38) { p.x *= .2; } return { ...p, t: d < 22 ? 1 : 2.5 }; },
    val: cuenta('patata'), hud: g => [g.cnt.patata || 0, g.mis.q, (g.cnt.patata || 0) + ' / ' + g.mis.q, Math.max(0, g.mecha), 14, 'Mecha ' + Math.max(0, Math.ceil(g.mecha))]
  };
  // ---------- Guerra de salsas ----------
  RETOS.pintar = {
    n: 'Pinta más suelo que ellos', meta: () => 'Acaba con más suelo pintado que ellos', grito: '¡A manchar!', foes: 3, pals: 2, q: 1e9, tres: 'pct',
    ini(g) { const N = 46, c = document.createElement('canvas'); c.width = c.height = 368; g.cz = new Int8Array(N * N).fill(-1); g.pc = [0, 0]; const x = c.getContext('2d'), tx = new T3.CanvasTexture(c), q = new T3.PlaneGeometry(92, 92, 64, 64); q.rotateX(-PI / 2); const p = q.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, g.orilla(p.getX(i), p.getZ(i)) + .06); g.pon(new T3.Mesh(q, new T3.MeshBasicMaterial({ map: tx, transparent: true, opacity: .78, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }))); g.tx = tx;
      g.mancha = (X, Z, r, t) => { x.fillStyle = TEAM[t]; x.beginPath(); for (let i = 0; i <= 10; i++) { const a = i * .6283, R = r * g.rnd(1.15, .85) * 4; x.lineTo((X + 46) * 4 + Math.sin(a) * R, (Z + 46) * 4 + Math.cos(a) * R); } x.fill(); g.sucio = true; const n = Math.ceil(r / 2), i0 = Math.floor((X + 46) / 2), j0 = Math.floor((Z + 46) / 2); for (let j = -n; j <= n; j++) for (let i = -n; i <= n; i++) { const u = i0 + i, v = j0 + j; if (u < 0 || v < 0 || u >= N || v >= N || H(u * 2 - 45 - X, v * 2 - 45 - Z) > r) continue; const k = v * N + u; if (g.cz[k] !== t) { if (g.cz[k] >= 0) g.pc[g.cz[k]]--; g.cz[k] = t; g.pc[t]++; } } }; },
    paso(g, dt) { g.pt = (g.pt || 0) - dt; if (g.pt > 0) return; g.pt = .12; for (const t of g.tanks) if (!t.dead) g.mancha(t.x, t.z, t.team && !g.mis.gente ? { facil: 2.1, normal: 2.35, dificil: 2.6 }[nv(g.mis.lv)] : 2.6, t.team); if (g.sucio) { g.tx.needsUpdate = true; g.sucio = false; } }, impacto(g, s) { g.mancha(s.x, s.z, s.mega ? 8 : 3.6, s.by.team); }, caida(g, t, by) { if (by) g.mancha(t.x, t.z, 7, by.team); },
    ir(g, t) { if (Math.random() < .25) return null; let b = null, bd = 1e9; for (let i = 0; i < 14; i++) { const u = g.rnd(46) | 0, v = g.rnd(46) | 0; if (g.cz[v * 46 + u] === t.team) continue; const p = { x: u * 2 - 45, z: v * 2 - 45 }, d = H(p.x - t.x, p.z - t.z); if (d > 7 && d < bd && Math.abs(p.x) < 42 && Math.abs(p.z) < 42) { bd = d; b = p; } } return b && { ...b, t: 4 }; },
    val: () => 0, hud: g => { const a = Math.round(g.pc[0] / 21.16), b = Math.round(g.pc[1] / 21.16); return [a, 60, a + ' %', b, 60, b + ' %']; }, tiempo: g => g.pc[0] > g.pc[1], pierde: 'Han manchado más que vosotros.'
  };
  // ---------- Fútbol ----------
  RETOS.futbol = {
    n: 'Mete la pelota en la portería roja', plan: 'campo', meta: q => `Mete ${q} goles antes que ellos`, grito: '¡Pitido inicial!', foes: 2, pals: 1, sinDano: true, tres: 'goles',
    ini(g) { g.go = [0, 0]; g.b = { x: 0, z: 0, vx: 0, vz: 0, y: 2.2, vy: 0 }; g.bm = bolsa(b => { b.add(sph(2.2, 22, 14), '#f7f5ee'); for (let i = 0; i < 12; i++) { const y = 1 - (i + .5) / 6, a = i * 2.4, r = Math.sqrt(1 - y * y); b.add(sph(.55, 8, 6), INK, Math.sin(a) * r * 1.86, y * 1.86, Math.cos(a) * r * 1.86); } }); g.pon(g.bm); g.sq = () => { Object.assign(g.b, { x: 0, z: 0, vx: 0, vz: 0, y: 8, vy: 0 }); }; for (const t of g.tanks) if (t.team || !t.human) { t.paz = true; if (t.team && !g.mis.gente) t.d.speed = Math.min(t.d.speed, 12) * { facil: .72, normal: .88, dificil: 1 }[nv(g.mis.lv)]; } },
    gol(g, eq) { const b = g.b; g.go[eq]++; g.pausa = 2.2; g.say(eq ? '¡Gol de ellos!' : '¡GOOOL!', 2); eq ? g.snd.lose() : g.snd.win(); g.burst(b.x, 4, b.z, 40, [TEAM[eq], '#fff', '#ffc233'], 14, .5); for (const t of g.tanks) if (t.team === eq) t.joy = 2; },
    salida: (g, t) => { const s = t.team ? 1 : -1; return { x: (t.slot - 1) * 13, z: s * (t.human ? 14 : 22), yaw: s < 0 ? 0 : PI }; },
    paso(g, dt) {
      const b = g.b; if (g.pausa > 0) { g.pausa -= dt; if (g.pausa <= 0) { g.sq(); for (const t of g.tanks) if (!t.o.red) t.spawn(); } }
      for (const t of g.tanks) { if (t.dead) continue; const dx = b.x - t.x, dz = b.z - t.z, d = H(dx, dz) || .1; if (d < 4.3 && b.y < 6) { t.toco = g.now; const nx = dx / d, nz = dz / d, tv = (Math.sin(t.yaw) * nx + Math.cos(t.yaw) * nz) * t.v, bv = b.vx * nx + b.vz * nz, j = Math.max(tv * 1.55, 2) - bv; if (j > 0) { b.vx += nx * j; b.vz += nz * j; if (tv > 6) { g.snd.pop(.8); t.sv -= 2; b.vy = 5; } } b.x = t.x + nx * 4.3; b.z = t.z + nz * 4.3; } }
      for (let i = g.shells.length; i--;) { const s = g.shells[i]; if (H(s.x - b.x, s.z - b.z) < 3 && Math.abs(s.y - b.y) < 3.2) { s.by.toco = g.now; const v = H(s.vx, s.vz), f = 9 + s.by.d.dmg * .28; b.vx += s.vx / v * f; b.vz += s.vz / v * f; b.vy = 6; g.impacta(i); } }
      const k = Math.exp(-.75 * dt); b.vx *= k; b.vz *= k; const v = H(b.vx, b.vz); if (v > 38) { b.vx *= 38 / v; b.vz *= 38 / v; } b.x += b.vx * dt; b.z += b.vz * dt; b.vy -= 26 * dt; b.y += b.vy * dt; if (b.y < 2.2) { b.y = 2.2; b.vy = b.vy < -4 ? -b.vy * .5 : 0; }
      if (Math.abs(b.x) > 43) { b.x = 43 * Math.sign(b.x); b.vx *= -.8; } const o = { x: b.x, z: b.z }; if (Math.abs(b.z) < 40 && g.pushOut(o, 2.2)) { const nx = o.x - b.x, nz = o.z - b.z, l = H(nx, nz); if (l > .01) { const q = (b.vx * nx + b.vz * nz) / l; if (q < 0) { b.vx -= 1.8 * q * nx / l; b.vz -= 1.8 * q * nz / l; } b.x = o.x; b.z = o.z; } }
      if (Math.abs(b.z) > 41) { if (Math.abs(b.x) < 8.6 && !(g.pausa > 0)) { if (!g.sigue) RETOS.futbol.gol(g, b.z > 0 ? 0 : 1); } else if (Math.abs(b.x) >= 8.6) { b.z = 41 * Math.sign(b.z); b.vz *= -.8; } if (Math.abs(b.z) > 44) { b.z = 44 * Math.sign(b.z); b.vz = b.vx = 0; } }
      g.bm.position.set(b.x, b.y, b.z); g.bm.rotation.x += b.vz * dt / 2.2; g.bm.rotation.z -= b.vx * dt / 2.2; g.guia = { x: b.x, z: b.z, n: 'Balón' };
      if (!g.mis.gente && g.go[1] >= g.mis.q) g.fin(false, 'Han marcado antes que vosotros.');
    },
    ir(g, t) { const b = g.b, s = t.team ? -1 : 1, gz = 43 * s; if (t.slot === 0 && b.z * s > -6 && t.team) return { x: C(b.x, -8, 8), z: -34 * s, t: .8 }; const dx = -b.x, dz = gz - b.z, d = H(dx, dz) || 1, X = b.x + b.vx * .3 - dx / d * 5.2, Z = b.z + b.vz * .3 - dz / d * 5.2, det = H(t.x - X, t.z - Z); return det < 3.6 ? { x: b.x + dx / d * 6, z: b.z + dz / d * 6, t: .7, recto: true } : { x: C(X, -43, 43), z: C(Z, -43, 43), t: .45 }; },
    val: g => g.go[0], contra: g => g.go[1], tiempo: g => g.go[0] > g.go[1], pierde: 'Se acabó el partido sin ir ganando.'
  };
  // ---------- Oleadas ----------
  const LOCURA = [['Normalitos', () => {}], ['¡Minis!', t => { t.size = .62; t.d.hp *= .55; t.d.speed *= 1.35; }], ['¡Gigantes!', t => { t.size = 1.45; t.d.hp *= 1.6; t.d.speed *= .75; }], ['¡Con prisa!', t => { t.d.speed *= 1.35; t.d.reload *= .85; }], ['¡Petardos!', t => { t.paz = true; t.kami = true; t.d.speed *= 1.3; t.d.hp *= .6; }]];
  RETOS.oleadas = {
    n: 'Que no quede ni uno', meta: q => q > 99 ? 'Aguanta todas las oleadas que puedas' : `Supera ${q} oleadas`, grito: '¡Que vienen!', foes: 0, pals: 1, vidas: 4,
    ini(g) { g.ola = 0; g.sig = 1.5; g.mejoras = []; },
    lanza(g) {
      g.ola++; const n = g.ola, jefe = n % 5 === 0, k = jefe ? 0 : n < 2 ? 0 : g.rnd(LOCURA.length) | 0, l = g.mix([...FAMOSOS]).filter(p => p.id !== g.me.p.id), f = 1 + n * .05; g.say(jefe ? '¡Oleada ' + n + ': jefazo!' : 'Oleada ' + n + (k ? '. ' + LOCURA[k][0] : ''), 2.2);
      const N = jefe ? 2 : Math.min(7, 2 + Math.floor(n * .5) + (k === 1 || k === 4 ? 1 : 0)); for (let i = 0; i < N; i++) { const a = g.rnd(2.2, -2.2), p = { x: Math.sin(a) * 38, z: Math.cos(a) * 38 }; g.pushOut(p, 3); const t = g.crea(l[i], null, 1, { ...p, unico: true, slot: i, jefe: jefe && !i ? [l[i].id, 380 + n * 45, 1.5] : 0 }); if (!t.boss) { t.d.hp *= f * .7; LOCURA[k][1](t); t.hp = t.d.hp; t.m.g.scale.setScalar(t.size); } t.d.dmg *= f * .72; }
    },
    paso(g, dt) { if (g.sig > 0) { g.sig -= dt; if (g.sig <= 0) RETOS.oleadas.lanza(g); return; } for (const t of g.tanks) if (t.kami && !t.dead) { const o = cerca(g, t, g.tanks.filter(o => !o.team && !o.dead))[1]; if (o && H(o.x - t.x, o.z - t.z) < 4.6) { o.damage(24, t, 0, ''); t.boom(null); } } if (g.tanks.every(t => !t.team || t.dead)) { g.cnt.oleadas = g.ola; g.barre(); if (g.ola < g.mis.q) { g.sig = 2; g.me.hp = Math.min(g.me.d.hp, g.me.hp + 35); if (g.mis.tipo === 'libre') g.elige(); else g.say('¡Oleada superada!', 1.4); } } },
    ir: (g, t) => { if (!t.kami) return null; const o = cerca(g, t, g.tanks.filter(o => !o.team && !o.dead))[1]; return o && { x: o.x, z: o.z, t: .6 }; }, val: cuenta('oleadas'), hud: g => [g.tanks.filter(t => t.team && !t.dead).length, 7, 'Oleada ' + g.ola]
  };
  const MEJORA = [['Más masa', '+30 de vida máxima', t => { t.d.hp += 30; t.hp += 30; }], ['Extra de picante', '+15 % de golpe', t => t.d.dmg *= 1.15], ['Aceite de oliva', '+12 % de cadencia', t => t.d.reload *= .88], ['Ruedas engrasadas', '+10 % de velocidad', t => t.d.speed *= 1.1], ['Doble de azúcar', 'especial un 20 % antes', t => t.d.cd *= .8], ['Siesta corta', 'vida al completo', t => t.hp = t.d.hp], ['Ración extra', 'una vida más', (t, g) => g.extra++]];
  RETOS.oleadas.MEJORA = MEJORA;
  // ---------- Duelo ----------
  RETOS.duelo = {
    n: 'Duelo', meta: q => `Gana el duelo: ${q} derribos`, grito: '¡En guardia!', foes: 1, pals: 0,
    salida: (g, t) => { const p = { x: g.rnd(12, -12), z: t.team ? 30 : -30, yaw: t.team ? PI : 0 }; g.pushOut(p, 3); return p; }, paso(g, dt) {
      if (g.me.deaths >= g.mis.q) return g.fin(false, 'Esta vez el duelo es suyo.'); if (g.oroT !== undefined) return;
      // Cinco segundos sin verse y sale la flecha
      const o = g.tanks.find(t => t.team && !t.fijo); if ((g.mira = (g.mira || 0) - dt) > 0 || !o) return; g.mira = .3; g.sinVer = o.dead || g.me.dead || g.sees(g.me, o) ? 0 : (g.sinVer || 0) + .3; g.guia = g.sinVer > 5 ? { x: o.x, z: o.z, n: o.p.n } : null;
    }, val: cuenta('derribos'), contra: g => g.me.deaths, tiempo: g => (g.cnt.derribos || 0) > g.me.deaths, pierde: 'Se acabó el tiempo sin ir ganando.',
    // Quien no ve a su rival va a buscarlo
    ir: (g, t) => t.team && !t.ai.tgt ? { x: g.me.x + g.rnd(4, -4), z: g.me.z + g.rnd(4, -4), t: 2 } : null
  };
  // Lo que hacen los que no conducen
  RETOS.cerebros = {
    nada() {}, diana(g, t, dt) { t.x = t.bx + Math.sin(t.t * 1.3 + t.slot) * 3; const m = g.me; t.yaw = Math.atan2(m.x - t.x, m.z - t.z); if (t.t - t.nace > 9) { t.spawn(); } },
    // Ráfaga de tres y una pausa larga: la pausa es para cruzar
    torre(g, t, dt) { const m = cerca(g, t, g.tanks.filter(o => !o.team && !o.dead))[1]; t.fase = (t.fase ?? g.rnd(2)) - dt; const ve = m && H(m.x - t.x, m.z - t.z) < 29 && !m.hidden() && g.sees(t, m); if (m && ve) { const an = Math.atan2(m.x - t.x, m.z - t.z); t.tyaw += C(Math.atan2(Math.sin(an - t.tyaw), Math.cos(an - t.tyaw)), -3 * dt, 3 * dt); if (t.fase <= 0) { t.bala = 3; t.fase = { facil: 2.7, normal: 2.1, dificil: 1.7 }[nv(g.mis.lv)]; t.arma = .5; t.joy = .5; g.tone(620, 820, .12, .16, 'square'); g.num(t.x, t.y + 5, t.z, '!', '#ffd23f', 1.5); } if (t.arma > 0) t.arma -= dt; else if (t.bala > 0 && !t.cool) { t.bala--; const w = H(m.x - t.x, m.z - t.z) / t.d.shell * g.rnd(1.1, .4) * m.v; t.shoot({ x: m.x + Math.sin(m.yaw) * w + g.rnd(1, -1), y: m.y + 1.3, z: m.z + Math.cos(m.yaw) * w + g.rnd(1, -1) }); } } else { t.bala = 0; t.fase = Math.max(t.fase, .7); } }
  };
}
const META = Object.fromEntries(Object.entries(RETOS).map(([k, v]) => [k, v.meta]));
