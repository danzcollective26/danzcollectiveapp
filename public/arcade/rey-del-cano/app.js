{
  const $ = i => document.getElementById(i), RED = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const vBola = new THREE.Vector3();
  let E, M = null, modo = 'menu', pausa = false, muj = [], reloj = 0, acu = 0, lento = 1, tLento = 0, animo = .2, ult = 0, tiempo = [], vistos = {}, poseMenu = 0;
  const S = { banda: -1, dif: 0, ronda: 0, mudo: false, ayuda: false, modo: 0, riv: 0, rondas: null, amigos: [], visto2: false };
  const esc = s => String(s).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  const guardar = () => { try { localStorage.setItem('reydelcano1', JSON.stringify(S)); } catch (e) {} };
  try { Object.assign(S, JSON.parse(localStorage.getItem('reydelcano1') || '{}')); } catch (e) {}
  if (!S.rondas) { S.rondas = {}; if (BANDAS[S.banda]) S.rondas[BANDAS[S.banda].id] = S.ronda; S.banda = -1; } // guardados de la primera versión
  S.amigos = (Array.isArray(S.amigos) ? S.amigos : []).map(normalizar).filter(Boolean);
  let mio = null, mioTs = 0, otros = [], db = null, yo = null;
  try { const g = JSON.parse(localStorage.getItem('reydelcano-equipo') || 'null'); mio = normalizar(g && g.e); mioTs = g && g.ts || 0; } catch (e) {}
  if (!mio) mio = equipoAzar();
  let miBanda = montar(mio);
  const guardarEquipo = (nube, ts = Date.now()) => { mio = normalizar(mio); miBanda = montar(mio); mioTs = ts; try { localStorage.setItem('reydelcano-equipo', JSON.stringify({ e: mio, ts: mioTs })); } catch (e) {} if (nube) { subirE = true; subeE(); } };
  // Nada se escribe en la nube hasta haber leído bien lo que ya había.
  let leido = false, subirE = false; const subeE = () => { if (subirE && leido && db && yo) { subirE = false; db.doc('equipos/' + yo).set({ ...mio, ts: mioTs }).catch(() => { subirE = true; }); } };
  // Si la página tiene base de datos, el equipo viaja entre aparatos y los demás pueden retarlo.
  (async () => { try {
    db = await window.claude?.use?.('db'); const u = db && await window.claude.use('user'); yo = u && await u.id(); if (!db) return;
    if (yo) { const s = await db.doc('equipos/' + yo).get(), d = s.exists && s.data(), e = d && normalizar(d); if (e && (d.ts || 0) > mioTs && modo === 'menu') { mio = e; miBanda = montar(e); mioTs = d.ts; S.visto2 = S.visto3 = true; $('capa').hidden = true; if (E) pintaMenu(); }
      leido = true; subeE(); await subeG(); if (E && modo === 'menu') pintaMenu(); }
    const q = await db.collection('equipos').limit(60).get(); otros = q.docs.filter(x => x.id !== yo).map(x => normalizar(x.data())).filter(Boolean).map((e, i) => montar(e, 'otro' + i)); if (modo === 'menu' && vista === 'pachanga' && E) pintaMenu();
  } catch (e) {} })();

  // ---------- progreso: carrera, copa y banquillo ----------
  let G = { ts: 0 };
  const limpiaG = g => { g = g && typeof g === 'object' ? g : {}; const c = g.copa, idok = x => x === 'mio' || BANDAS.some(b => b.id === x); return { ts: +g.ts || 0, base: g.base == null || !(+g.base >= 0) ? null : +g.base, chapas: ent(g.chapas, 0, 99999, 0), copas: ent(g.copas, 0, 9999, 0), elec: PARTIDAS.map((_, i) => ent(g.elec && g.elec[i], -1, 1, -1)), est: FASES.map((_, i) => ent(g.est && g.est[i], 0, 3, 0)), hist: ent(g.hist, 0, PARTIDAS.length, 0), once: ((n, l) => Array.isArray(l) && l.length === 4 && new Set(l).size === 4 && l[1] === 'm1' && l.every(x => unidos(n).includes(x)) ? [...l] : [...MIOS])(ent(g.hist, 0, PARTIDAS.length, 0), g.once), cromos: BANDAS.map((_, i) => ent(g.cromos && g.cromos[i], 0, 15, 0)), reto: g.reto && /^\d{4}-\d\d-\d\d$/.test(g.reto.d) ? { d: g.reto.d, r: ent(g.reto.r, 1, 9999, 1) } : null, banco: (Array.isArray(g.banco) ? g.banco : []).slice(0, 8).map(j => normalizar({ j: [j] }).j[0]), copa: c && Array.isArray(c.rondas) && c.rondas.every(r => Array.isArray(r) && r.every(p => Array.isArray(p) && idok(p[0]) && idok(p[1]))) ? c : null }; };
  // Junta lo de este aparato con lo guardado en la nube: las estrellas y copas no bajan y las chapas se suman.
  const funde = n => { G.est = G.est.map((e, i) => Math.max(e, n.est[i])); G.copas = Math.max(G.copas, n.copas); if (n.hist > G.hist) { G.hist = n.hist; G.once = n.once; G.elec = n.elec; } G.cromos = G.cromos.map((c, i) => c | n.cromos[i]); if (n.reto && (!G.reto || n.reto.d > G.reto.d || n.reto.d === G.reto.d && n.reto.r > G.reto.r)) G.reto = n.reto; G.chapas = G.base === null ? Math.max(G.chapas, n.chapas) : Math.max(0, n.chapas + G.chapas - G.base); if (n.ts > G.ts) { G.banco = n.banco; G.copa = n.copa; G.ts = n.ts; } };
  const localG = () => { try { localStorage.setItem('reydelcano-progreso', JSON.stringify(G)); } catch (e) {} };
  let colaG = Promise.resolve(); const subeG = () => colaG = colaG.then(async () => { if (!db || !yo) return; const r = db.doc('data/users/' + yo + '/progreso'), g = await r.get(); if (g.exists) funde(limpiaG(g.data())); const v = JSON.parse(JSON.stringify(G)); delete v.base; if (!g.exists && !G.ts) return; G.base = v.chapas; localG(); try { await r.set(v); } catch (e) { G.base = g.exists ? limpiaG(g.data()).chapas : 0; localG(); } }).catch(() => {});
  addEventListener('storage', e => { try { if (e.key === 'reydelcano-progreso' && e.newValue) { G = limpiaG(JSON.parse(e.newValue)); if (E && modo === 'menu') pintaMenu(); } else if (e.key === 'reydelcano-equipo' && e.newValue && modo === 'menu') { const g = JSON.parse(e.newValue), q = normalizar(g.e); if (q) { mio = q; miBanda = montar(q); mioTs = g.ts || 0; if (E) pintaMenu(); } } } catch (x) {} });
  try { G = JSON.parse(localStorage.getItem('reydelcano-progreso') || '{}'); } catch (e) {} G = limpiaG(G);
  const guardarG = () => { G.ts = Date.now(); localG(); if (leido) subeG(); };
  const libreHasta = () => { const i = G.est.findIndex(e => !e); return i < 0 ? FASES.length - 1 : i; };
  let vista = 'inicio', sel = null, ctx = null;

  const propia = () => S.banda < 0 ? miBanda : BANDAS[S.banda] || miBanda, suyo = () => G.copa && G.copa.yo !== undefined ? BANDAS.find(b => b.id === G.copa.yo) || miBanda : propia(), porId = id => id === 'mio' ? suyo() : BANDAS.find(b => b.id === id);
  const ORDEN = ['heroes', 'malos', 'leyendas', 'reinas', 'cunados', 'jubilados', 'chiringuito'].map(id => BANDAS.findIndex(b => b.id === id)); BANDAS.forEach((_, i) => { if (!ORDEN.includes(i)) ORDEN.push(i); }); // primero los equipos de personas
  const lista = () => [...ORDEN.map(i => BANDAS[i]), ...S.amigos.map((e, i) => montar(e, 'amigo' + i)), ...otros, ...(S.banda < 0 ? [] : [miBanda])].filter(b => b.id !== propia().id);
  // Si las camisetas se parecen, el rival juega con la segunda equipación.
  function visitante(b, a) { const d = (x, y) => { const p = new THREE.Color(x), q = new THREE.Color(y); return Math.hypot(p.r - q.r, p.g - q.g, p.b - q.b); }; if (d(a.color, b.color) > .3) return b; const e = { ...b.eq }, op = [b.eq.c2, 10, 11, 1].find(c => d(CROPA[c], a.color) > .3); e.c2 = b.eq.c1; e.c1 = op; return montar(e, b.id, b.corto); }
  const pRival = () => { const l = lista(); return l[(S.riv % l.length + l.length) % l.length]; };
  // Todo lo que define un partido según el modo desde el que se juega.
  function contexto(m, k) {
    if (m === 'historia') { const f = PARTIDAS[k], a = bandaHistoria(G.once, mio); return aplicaEfecto({ m, k, a, b: visitante(rivalHist(k), a), can: canHist(k), niv: f.niv, meta: f.meta, t: f.t, regla: f.regla || '', vida2: k === PARTIDAS.length - 1 }, f.e[G.elec[k]]?.[1]); }
    if (m === 'carrera') { const f = FASES[k]; return { m, k, a: miBanda, b: visitante(porId(f.rival), miBanda), can: CANCHAS[f.cancha], niv: f.niv, meta: f.meta, t: f.t, regla: f.regla, vida2: k === FASES.length - 1 }; }
    if (m === 'reto') { const r = retoDe(dia()), a = propia(); return { m, k: 0, r, a, b: visitante(rivReto(r), a), can: CANCHAS[r.can], niv: r.niv, meta: 5, t: 150, regla: '' }; }
    const a = m === 'copa' ? suyo() : propia(); if (m === 'copa') { const r = G.copa.rondas.length - 1, c = G.copa.rondas[r].find(p => p.includes('mio')), q = porId(c[0] === 'mio' ? c[1] : c[0]); return { m, k: r, a, b: visitante(q, a), can: CANCHAS[[3, 1, 2][r]], niv: S.dif + r * .4, meta: 3 + r, t: 120, regla: '' }; }
    return { m, k: 0, a, b: visitante(pRival(), a), can: CANCHAS[Math.abs(S.riv) % CANCHAS.length], niv: S.dif + .4, meta: 5, t: 150, regla: '' };
  }

  // ---------- reto diario: el mismo para todo el mundo, sale de la fecha ----------
  const dia = (n = 0) => { const d = new Date(); d.setHours(12); d.setDate(d.getDate() + n); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  const RETOS = [
    { t: 'Gana metiendo 2 caños o sombreros', c: 'Caños y sombreros', n: 2, v: m => m.stats.canos[0], p: 'Con el balón, lleva la palanca hacia el rival y pulsa Truco.' },
    { t: 'Gana con al menos un gol de supertiro', c: 'Supertiros', n: 1, v: m => m.stats.supers[0], p: 'Llena la barra de flow con trucos y dispara.' },
    { t: 'Gana marcando un gol de volea', c: 'Voleas', n: 1, v: m => m.stats.voleas[0], p: 'Pulsa Tiro mientras el balón te llega por el aire.' },
    { t: 'Gana robando 5 balones', c: 'Robos', n: 5, v: m => m.stats.robos[0], p: 'Acércate a quien lleva el balón y pulsa Robar.' },
    { t: 'Gana por 3 goles o más', c: 'Ventaja', n: 3, v: m => Math.max(0, m.goles[0] - m.goles[1]), p: 'No te quedes con el uno a cero.' },
    { t: 'Gana llegando a 2.500 de estilo', c: 'Estilo', n: 2500, v: m => m.pts[0], p: 'No repitas truco: cada uno distinto suma más.' },
    { t: 'Gana encajando un gol como mucho', c: 'Goles encajados', n: 1, tope: true, v: m => m.goles[1], p: 'Roba pronto y no dejes tirar.' }];
  function retoDe(d) { let h = 2166136261; for (const c of d) h = Math.imul(h ^ c.charCodeAt(0), 16777619); const az = n => { h = Math.imul(h ^ h >>> 15, 2246822507) ^ h >>> 13; return (h >>> 0) % n; }; const n = Math.round(Date.parse(d) / 864e5); return { d, o: RETOS[n % RETOS.length], riv: az(BANDAS.length), can: az(CANCHAS.length), niv: .8 + az(5) * .2 }; }
  const rivReto = r => { const b = BANDAS[r.riv]; return b.id === propia().id ? BANDAS[(r.riv + 1) % BANDAS.length] : b; }, retoYa = () => !!G.reto && G.reto.d === dia(), racha = () => G.reto && (G.reto.d === dia() || G.reto.d === dia(-1)) ? G.reto.r : 0, cumple = (o, m) => o.tope ? o.v(m) <= o.n : o.v(m) >= o.n;

  // ---------- cromos: los 64 jugadores de los equipos ----------
  const SOBRE = 60, tiene = (b, i) => !!(G.cromos[b] >> i & 1), nCromos = () => G.cromos.reduce((a, c) => a + [0, 1, 2, 3].filter(i => c >> i & 1).length, 0);
  // Da n cromos (de un equipo si se indica). Los que faltan salen más; los repetidos se cambian por 10 chapas.
  function darCromos(n, de) {
    const l = []; for (let k = 0; k < n; k++) { const t = BANDAS.flatMap((_, b) => de === undefined || b === de ? [0, 1, 2, 3].map(i => [b, i]) : []), f = t.filter(([b, i]) => !tiene(b, i)), [b, i] = uno(f.length && Math.random() < .6 ? f : t), nuevo = !tiene(b, i); G.cromos[b] |= 1 << i; if (!nuevo) G.chapas += 10; const lleno = nuevo && G.cromos[b] === 15; if (lleno) G.chapas += 100; l.push({ b, i, nuevo, lleno }); } return l;
  }
  const fotos = {};
  // Retrato: se dibuja en una esquina del mismo lienzo y se copia; el cuadro siguiente lo tapa.
  function retrato(b, i, w, h, vis, y, fondo, pose, giro = .3) { return escena3([{ b, i, pose, giro, x: 0 }], w, h, vis, y, new THREE.Color(fondo)); }
  function escena3(l, w, h, vis, y, fondo) {
    const S3 = E.S, R = E.R, r = R.getPixelRatio(); DETALLE = .6; const ms = l.map(o => crearMuneco(o.b, o.b.jugadores[o.i], o.i)); DETALLE = 1; const ver = S3.children.filter(o => o.visible && !o.isLight), bg = S3.background, C = new THREE.PerspectiveCamera(24, w / h, .1, 60);
    ver.forEach(o => { o.visible = false; }); S3.background = fondo; ms.forEach((m, k) => { const o = l[k]; S3.add(m.raiz); m.raiz.position.set(0, 0, 60 - o.x); m.raiz.rotation.y = PI / 2 - o.giro; for (let n = 0; n < 12; n++) posar(m, o.pose, 0, 0, 0, .1, { reloj: 1, i: o.i }); }); // lejos de la cancha, donde no llega la sombra
    C.position.set(vis * 2.352, y + .08, 60); C.lookAt(0, y, 60); R.shadowMap.autoUpdate = false; R.setViewport(0, 0, w, h); R.render(S3, C); const c = document.createElement('canvas'); c.width = w * r; c.height = h * r; c.getContext('2d').drawImage(R.domElement, 0, R.domElement.height - h * r, w * r, h * r, 0, 0, w * r, h * r);
    R.setViewport(0, 0, E.w, E.h); R.shadowMap.autoUpdate = true; S3.background = bg; ver.forEach(o => { o.visible = true; }); ms.forEach(soltarMuneco); return c.toDataURL('image/jpeg', .88);
  }
  const foto = (bi, i) => { const b = BANDAS[bi], al = b.jugadores[i].look.alto; return fotos[bi + '-' + i] ||= retrato(b, i, 130, 156, 1.75, 1.36 * al, mezclaC(b.color), ['brazos', 'puno', 'brazos', 'saludo'][i]); };
  // Miniaturas del creador: se hacen de una en una entre cuadros, primero las que están a la vista.
  const minis = new Map(), previas = {}; let cola = [];
  const PLANO = { cara: [.92, 1.5], pelo: [1.3, 1.62], busto: [1.5, 1.4], pecho: [.8, 1.05], cuerpo: [2.45, 0], pies: [.85, .3] };
  window.Mini = (e, j, i, plano, hueco) => {
    const { nu, n, fr, v, s, r, x, f, h, ...look } = j, id = plano + JSON.stringify([look, j.em === 'letra' ? n[0] : '', e.c1, e.c2, e.d, e.cs, ['pecho', 'busto'].includes(plano) ? [e.p, e.pt] : 0, i === 0]), src = minis.get(id); if (src) previas[hueco] = src; else cola.push({ id, e: { ...e, j: [j, j, j, j] }, i, plano, hueco });
    return `<img alt="" data-mi="${esc(id)}" ${src || previas[hueco] ? `src="${src || previas[hueco]}"` : 'class="nada"'}>`;
  };
  function haceMinis() {
    if (!cola.length) return; const t0 = performance.now(), caja = document.getElementById('eCuerpo')?.getBoundingClientRect(), ims = [...document.querySelectorAll('#ePanel img[data-mi]')]; cola = cola.filter(q => !minis.has(q.id) && (q.els = ims.filter(m => m.dataset.mi === q.id)).length);
    cola.forEach(q => { const r = q.els[0].getBoundingClientRect(); q.lejos = !caja || r.bottom < 0 ? 0 : Math.max(0, r.top - caja.bottom, caja.top - r.bottom - 60); }); cola.sort((a, b) => a.lejos - b.lejos);
    do { const q = cola.shift(); if (!q) return; const b = montar(normalizar(q.e)), al = b.jugadores[q.i].look.alto, [vis, y] = PLANO[q.plano], src = retrato(b, q.i, 84, 84, vis, y ? y * al : 1.12, mezclaC(b.color), q.plano === 'cuerpo' ? 'brazos' : '', q.plano === 'pecho' ? 0 : .3); if (minis.size > 500) minis.clear(); minis.set(q.id, src); previas[q.hueco] = src; q.els.forEach(m => { m.src = src; m.className = ''; }); } while (performance.now() - t0 < 9);
  }
  const mezclaC = c => '#' + new THREE.Color(c).lerp(new THREE.Color('#fff8ec'), .45).getHexString();
  const cromo = (b, i, nota = '') => { const q = BANDAS[b], j = q.eq.j[i]; return tiene(b, i) ? `<div class="cromo" style="--a:${q.color}"><img src="${foto(b, i)}" alt=""><b>${esc(j.n)}</b><small>${nota}</small></div>` : '<div class="cromo falta1"><i>?</i><b>Te falta</b><small></small></div>'; };
  const notaC = c => c.nuevo ? 'Nuevo' : 'Repetido, +10';
  const cromosHTML = l => `<div class="cromos n${l.length}">${l.map(c => cromo(c.b, c.i, notaC(c))).join('')}</div>` + l.filter(c => c.lleno).map(c => `<p><b>${esc(BANDAS[c.b].nombre)} completo.</b> Ganas 100 chapas y ya puedes fichar a sus jugadores.</p>`).join('');
  let hoja = null;

  // ---------- muñecos en escena ----------
  function poner(...bandas) { muj.forEach(soltarMuneco); DETALLE = bandas.length > 1 ? .55 : 1; muj = bandas.flatMap(b => crearMunecos(b)); DETALLE = 1; muj.forEach(m => E.S.add(m.raiz)); }
  function rehacer(i) { pop = 1; soltarMuneco(muj[i]); muj[i] = crearMuneco(miBanda, miBanda.jugadores[i], i); E.S.add(muj[i].raiz); }

  // ---------- menú ----------
  function menu(v) {
    modo = 'menu'; M = null; pausa = false; $('hud').hidden = true; $('capa').hidden = true; $('editor').hidden = true; $('menu').hidden = false; animo = .2; E.fuego = false; E.corte = true; Sonido.musica = .8;
    ir(typeof v === 'string' ? v : 'inicio', true);
    if (!S.visto3) { S.visto3 = true; if (!S.visto2) guardarEquipo(false, 0); S.visto2 = true; guardar(); caja('<h2>¿Con quién juegas?</h2><p>Crea tu equipo con cuatro jugadores a tu gusto, o coge uno de los dieciséis que ya hay. Puedes cambiar cuando quieras.</p>', [['Crear mi equipo', () => { $('capa').hidden = true; S.banda = -1; editar(); }], ['Elegir uno hecho', () => { $('capa').hidden = true; ir('equipos'); }]]); }
  }
  let puesta = '';
  function ir(v, forzar) {
    vista = v; if (v === 'carrera') { sel = sel === null || sel > libreHasta() ? libreHasta() : sel; if (S.banda >= 0) { S.banda = -1; guardar(); } }
    pintaMenu(forzar);
  }
  const seg = (k, l, v) => `<div class="seg" role="radiogroup">${l.map((n, i) => `<button role="radio" data-s="${k}" data-v="${i}" aria-checked="${i === v}">${n}</button>`).join('')}</div>`;
  const cab = (t, d = '') => `<div class="cab"><button class="fl" data-a="inicio" aria-label="Volver">‹</button><h2>${t}</h2>${d}</div>`;
  const estre = n => '★'.repeat(n) + '☆'.repeat(3 - n), VAL = i => 100 + (FASES[i].jefe ? 100 : 0);
  const canHist = k => CANCHAS[CAPS[PARTIDAS[k].cap].can] || LUNA; let selH = null, hueco = 0;
  const clave = id => 'c-' + id + (DEL(id) ? '' : mioTs), caraC = id => `<img alt="" data-cc="${id}" ${fotos[clave(id)] ? `src="${fotos[clave(id)]}"` : ''}>`;
  // Retratos del colectivo: uno por cuadro, para que el menú no se pare.
  function haceCaras() { const im = document.querySelector('img[data-cc]:not([src])'); if (!im) return; const id = im.dataset.cc, b = DEL(id) ? bandaColectivo([id, id, id, id]) : bandaHistoria([id, id, id, id], mio), src = fotos[clave(id)] ||= retrato(b, 1, 84, 84, .98, 1.5 * b.jugadores[1].look.alto, '#ffe08a', ''); document.querySelectorAll(`img[data-cc="${id}"]`).forEach(m => { m.src = src; }); }
  const fichaC = id => { const c = DEL(id), j = c ? 0 : mio.j[id[1]]; return j ? `<b>${esc(j.n)}</b>, ${id === 'm1' ? 'tu capitán: eres tú y juegas siempre' : 'de tu equipo'}.<br><b>${HABS[j.h].n}:</b> ${HABS[j.h].dd}` : `<b>${c.n}</b>, ${c.mote.toLowerCase()}. Destaca en ${c.fuerte.toLowerCase()} y flojea en ${c.flojo.toLowerCase()}.<br><b>${HABS[c.h].n}:</b> ${HABS[c.h].dd}`; };
  const VISTAS = {
    historia() {
      const f = PARTIDAS[selH], c = CAPS[f.cap], r = rivalHist(selH), ya = selH < G.hist, tope = Math.min(G.hist, PARTIDAS.length - 1);
      return cab('Historia', `<b>${selH + 1} de ${PARTIDAS.length}</b>`) + `<div class="banda"><button class="fl" data-a="hAnt" aria-label="Partido anterior" ${selH ? '' : 'disabled'}>‹</button><div><small>Capítulo ${f.cap + 1}: ${c.n}</small><b>${f.jefe ? 'Jefe: ' : ''}${esc(r.nombre)}</b></div><button class="fl" data-a="hSig" aria-label="Partido siguiente" ${selH < tope ? '' : 'disabled'}>›</button></div>
      <div class="nota"><p>${c.t}</p><p>${f.regla ? REGLAS[f.regla] + (f.regla === 'estilo' ? ' (3.000)' : '') : `Gana quien llegue antes a ${f.meta} goles`}. ${ya ? 'Ya superado.' : f.jefe ? 'Si ganas, consigues una llave y tres premios.' : f.une ? 'Si ganas, se une alguien nuevo.' : ''}</p><p class="llaves" role="img" aria-label="Llaves: ${Math.floor(G.hist / 3)} de 5">${[0, 1, 2, 3, 4].map(i => `<i class="${i < Math.floor(G.hist / 3) ? 'on' : ''}"></i>`).join('')}</p></div>
      <button class="cuarto" data-a="cuarteto" aria-label="Cambiar quién juega">${G.once.map(caraC).join('')}<span>Cambiar</span></button><button class="gordo" data-a="jHistoria">Jugar contra ${esc(r.corto)}</button>`;
    },
    cuarteto() {
      const l = unidos(G.hist), id = G.once[hueco], cara = (id, n) => `<button data-co="${id}" aria-label="${esc(n)}" aria-pressed="${G.once.includes(id)}" ${hueco === 1 ? 'disabled' : ''}>${caraC(id)}</button>`;
      return cab('Quién juega', `<b>${l.length - 4} de ${COLECTIVO.length}</b>`).replace('data-a="inicio"', 'data-a="historia"') + `<div class="huecos">${G.once.map((x, i) => `<button data-hu="${i}" aria-pressed="${i === hueco}">${caraC(x)}<small>${['Portero', 'Capitán', 'Campo', 'Campo'][i]}</small></button>`).join('')}</div><p class="nota" role="status">${fichaC(id)}</p>
      ${hueco === 1 ? '<button data-a="miCap">Cambiar su aspecto</button>' : ''}<div class="caras">${['m0', 'm2', 'm3'].map(id => cara(id, mio.j[id[1]].n)).join('')}${COLECTIVO.map(c => l.includes(c.id) ? cara(c.id, c.n) : '<button disabled aria-label="Aún no se ha unido">?</button>').join('')}</div>`;
    },
    reto() {
      const r = retoDe(dia()), b = rivReto(r), ya = retoYa(), n = racha();
      return cab('Reto diario', n ? `<b>Racha: ${n}</b>` : '') + `<div class="nota"><b>${r.o.t}</b><p>${r.o.p}</p></div><p>Hoy toca contra <b>${esc(b.nombre)}</b> en ${CANCHAS[r.can].nombre}. ${ya ? 'Ya lo has cumplido. Mañana hay otro.' : `Premio: ${pReto(n + 1)} chapas y un sobre de cromos. Puedes intentarlo las veces que quieras.`}</p><button class="gordo" data-a="jReto">${ya ? 'Jugarlo otra vez' : 'Jugar el reto'}</button>`;
    },
    album() {
      if (hoja !== null) { const b = BANDAS[hoja], ll = G.cromos[hoja] === 15; return cab(esc(b.nombre), `<b>${G.chapas} chapas</b>`) + `<div class="cromos">${[0, 1, 2, 3].map(i => cromo(hoja, i)).join('')}</div>` + (ll ? `<p>Equipo completo. Ficha a quien quieras por ${FICHAJE} chapas:</p><div class="jug">${b.eq.j.map((j, i) => `<button data-fi="${i}" ${G.chapas < FICHAJE || G.banco.length > 7 ? 'disabled' : ''}>${esc(j.n)}</button>`).join('')}</div><p id="alAviso" role="status">${G.banco.length > 7 ? 'Tu banquillo está lleno.' : 'Irá a tu banquillo, en Editar mi equipo.'}</p>` : '<p>Gánales un partido y te llevas uno de sus cromos. Si completas el equipo, podrás ficharlos.</p>'); }
      return cab('Cromos', `<b>${nCromos()} de 64</b>`) + `<div class="lista">${ORDEN.map(x => { const b = BANDAS[x], n = [0, 1, 2, 3].filter(i => tiene(x, i)).length; return `<button class="eq" data-h="${x}"><i style="--a:${b.color};--b:${b.color2}"></i><b>${esc(b.nombre)}</b><small>${n === 4 ? 'Completo' : n + ' de 4'}</small></button>`; }).join('')}</div><button class="gordo" data-a="sobre" ${G.chapas < SOBRE ? 'disabled' : ''}>Abrir un sobre<small>${SOBRE} chapas. Tienes ${G.chapas}</small></button>`;
    },
    equipo() {
      const b = propia();
      return cab('Mi equipo') + `<div class="banda"><button class="fl" data-a="ant" aria-label="Equipo anterior">‹</button><div><h2>${esc(b.nombre)}</h2><p>${esc(b.lema)}</p></div><button class="fl" data-a="sig" aria-label="Equipo siguiente">›</button></div>
      <div class="fila"><button class="mio" data-a="editar">${S.banda < 0 ? 'Editar mi equipo' : 'Ir a mi equipo'}</button><button data-a="equipos">Ver equipos</button></div><button data-a="plantilla">Diseñar un equipo</button>`;
    },
    equipos() { return cab('Equipos') + `<div class="lista">${[-1, ...ORDEN].map(x => [x, x < 0 ? miBanda : BANDAS[x]]).map(([x, b]) => `<button class="eq" data-e="${x}" aria-pressed="${S.banda === x}"><i style="--a:${b.color};--b:${b.color2}"></i><b>${esc(b.nombre)}${x < 0 ? ' (el tuyo)' : ''}</b><small>${esc(b.lema)}</small></button>`).join('')}</div>`; },
    carrera() {
      const f = FASES[sel], r = porId(f.rival), h = libreHasta();
      return cab('Carrera', `<b>${G.chapas} chapas</b>`) + ZONAS.map((z, i) => `<div class="zona"><span>${z.n}</span>${z.r.map((_, k) => { const n = i * 3 + k, e = G.est[n]; return `<button role="radio" class="fase ${e ? 'ya' : ''} ${k === 2 ? 'jefe' : ''}" data-f="${n}" aria-checked="${n === sel}" ${n > h ? 'disabled' : ''}>${k === 2 ? 'Jefe' : n + 1}<small aria-label="${e} estrellas">${estre(e)}</small></button>`; }).join('')}</div>`).join('') +
        `<div class="nota"><b>${esc(r.nombre)}</b><p>${esc(r.lema)}</p><p>${f.regla ? REGLAS[f.regla] + (f.regla === 'estilo' ? ' (3.000)' : '') : 'Gana el primero en marcar ' + f.meta}. ${sel === FASES.length - 1 ? 'Ojo: tiene segunda vida.' : ''} ${G.est[sel] ? 'Ya superado.' : 'Premio: ' + VAL(sel) + ' chapas y un fichaje.'}</p></div><button class="gordo" data-a="jCarrera">Jugar contra ${esc(r.corto)}</button>`;
    },
    copa() {
      const c = G.copa; if (!c) return cab('Copa', G.copas ? `<b>Ganadas: ${G.copas}</b>` : '') + `<p class="nota">Ocho equipos y tres rondas a partido único. Si pierdes, a casa. Quien gana la final se lleva 300 chapas.</p>${seg('dif', ['Fácil', 'Normal', 'Difícil'], S.dif)}<button class="gordo" data-a="sorteo">Hacer el sorteo</button>`;
      return cab('Copa', G.copas ? `<b>Ganadas: ${G.copas}</b>` : '') + `<div class="lista">${c.rondas.map((r, i) => [i, `<h3>${RONDAS[i]}</h3>` + r.map(p => `<div class="cruce ${p.includes('mio') ? 'tu' : ''}"><span class="${p[2] && p[2][0] < p[2][1] ? 'fuera' : ''}">${esc(porId(p[0]).corto)}</span><b>${p[2] ? +p[2][0] + ' - ' + +p[2][1] : 'vs'}</b><span class="${p[2] && p[2][1] < p[2][0] ? 'fuera' : ''}">${esc(porId(p[1]).corto)}</span></div>`).join('')]).reverse().map(x => x[1]).join('')}</div>` + (c.fin ? `<button class="gordo" data-a="sorteo">Jugar otra copa</button>` : `<button class="gordo" data-a="jCopa">Jugar ${['los cuartos', 'la semifinal', 'la final'][c.rondas.length - 1]}</button>`);
    },
    pachanga() { return cab('Pachanga') + `<div class="banda"><button class="fl" data-a="rAnt" aria-label="Rival anterior">‹</button><div><small>Rival</small><b id="rNom">${esc(pRival().nombre)}</b><p>${esc(pRival().lema)}</p></div><button class="fl" data-a="rSig" aria-label="Rival siguiente">›</button></div>${seg('dif', ['Fácil', 'Normal', 'Difícil'], S.dif)}<button data-a="codigo">Traer un equipo con su código</button><button class="gordo" data-a="jPachanga">Jugar</button>`; },
  };
  // ---------- liga: solo dentro de la app, que presta la conexión ----------
  let puente = null, sacar = null, dosL = ''; const LG = crearLiga({ $, esc, cab, editar: () => ACC.miCap(), caja: (...a) => caja(...a), puente: () => puente, vista: () => vista, ir: v => ir(v), pinta: () => { if (modo === 'menu') pintaMenu(); }, menu: v => menu(v), mio: () => mio, dossier: () => dosL, monta: (e, id) => montar(normalizar(e) || mio, id), pantalla: () => completa(),
    jugar: (c, est) => { completa(); jugar({ ...c, b: visitante(c.b, c.a), can: CANCHAS[c.can % CANCHAS.length] }, est || undefined); } }); Object.assign(VISTAS, LG.vistas);
  // Portada y carteles: cada modo con una escena suya. Lo que llevas hecho sale en la placa de la portada.
  const MODOS = {
    historia: ['HISTORIA', 'Un cómic con partidos', () => G.hist >= PARTIDAS.length ? 'Completada' : 'Partido ' + (G.hist + 1) + ' de ' + PARTIDAS.length], carrera: ['CARRERA', 'Rivales cada vez mejores', () => libreHasta() + 1 === FASES.length && G.est[FASES.length - 1] ? 'Completada' : 'Partido ' + (libreHasta() + 1) + ' de ' + FASES.length],
    copa: ['COPA', 'Si pierdes, fuera', () => G.copa && !G.copa.fin ? RONDAS[G.copa.rondas.length - 1] : G.copas ? 'Ganadas: ' + G.copas : ''], pachanga: ['PACHANGA', 'Un partido suelto', () => ''], reto: ['EL DE HOY', 'Igual para todos', () => retoYa() ? 'Hecho hoy' : racha() ? 'Racha: ' + racha() : ''], liga: ['LIGA', 'Contra tus amigos', () => LG.resumen()],
  };
  const cual = () => MODOS[S.jugado] && (S.jugado !== 'liga' || puente) ? S.jugado : 'historia';
  const PO = Portada({
    titulo: 'Rey del Caño', arte: 'portada-v1.webp', acento: '#ffd23f', actual: cual, salir: () => sacar && (() => sacar()), amigo: () => null,
    carteles: () => Object.entries(MODOS).filter(([k]) => k !== 'liga' || puente).map(([k, [n, q, va]]) => ({ id: k, n, q, dato: va(), hoy: k === 'reto', img: '/arcade/modos/cano-' + k + '.webp', ir() { Sonido.de('clic'); S.jugado = k; guardar(); ACC[k](); } })),
    // Jugar va derecho al partido; en la liga y en una copa sin sortear, a su pantalla
    jugar() { Sonido.de('clic'); const k = cual(); ACC[k](); if (k !== 'liga' && (k !== 'copa' || G.copa && !G.copa.fin)) ACC['j' + k[0].toUpperCase() + k.slice(1)](); },
    lado: () => [{ t: 'MI EQUIPO', f: () => ir('equipo') }, { t: `CROMOS ${nCromos()}/64`, f: () => ACC.album() }],
    mas: () => [{ t: 'Cómo se juega', f: () => ACC.ayuda() }, { t: S.mudo ? 'Poner sonido' : 'Quitar sonido', sigue: true, f: () => ACC.sonido() }],
  });
  function pintaMenu(forzar) {
    // La portada lo tapa todo: ni panel ni cancha hasta entrar en algún sitio
    if (vista === 'inicio') { $('menu').hidden = true; PO.abre(); return; }
    PO.cierra(); $('menu').hidden = false;
    const l = $('mPanel').querySelector('.lista'), y = l ? l.scrollTop : 0, antes = $('mPanel').dataset.v; $('mPanel').innerHTML = VISTAS[vista](); $('mPanel').dataset.v = vista; if (antes === vista && $('mPanel').querySelector('.lista')) $('mPanel').querySelector('.lista').scrollTop = y;
    const enH = vista === 'historia' || vista === 'cuarteto', can = enH ? canHist(selH) : vista === 'carrera' ? CANCHAS[FASES[sel].cancha] : vista === 'reto' ? CANCHAS[retoDe(dia()).can] : CANCHAS[3], q = vista === 'historia' ? rivalHist(selH) : vista === 'cuarteto' ? bandaHistoria(G.once, mio) : vista === 'reto' ? rivReto(retoDe(dia())) : vista === 'album' && hoja !== null ? BANDAS[hoja] : vista.startsWith('liga') && LG.fondo() ? LG.fondo() : vista === 'pachanga' ? pRival() : vista === 'carrera' ? porId(FASES[sel].rival) : propia(), k = can.nombre + q.id + (vista === 'cuarteto' ? G.once.join() + mioTs : q.id === 'mio' ? mioTs : q.id === 'colectivo' ? G.once.join() : ''); // en carrera y pachanga se ve al rival
    if (forzar || k !== puesta) { puesta = k; E.cancha(can, propia(), q === propia() ? BANDAS[1] : q); poner(q); poseMenu = reloj; }
  }
  function sorteo() { const o = BANDAS.filter((_, i) => i !== S.banda).map(b => b.id).sort(() => Math.random() - .5).slice(0, 7), l = ['mio', ...o]; G.copa = { yo: S.banda < 0 ? 'mio' : BANDAS[S.banda].id, rondas: [[0, 2, 4, 6].map(i => [l[i], l[i + 1], null])] }; guardarG(); }
  const VI = crearVinetas({ esc, mia: () => bandaHistoria(MIOS, mio), escena: escena3, sonido: () => Sonido.de('clic') });
  const lanza = (m, k) => { completa(); const f = () => jugar(contexto(m, k)); f(); };
  const pReto = n => 60 + Math.min(5, n - 1) * 10, FICHAJE = 200;
  const ACC = {
    historia: () => { selH = Math.min(selH ?? G.hist, G.hist, PARTIDAS.length - 1); ir('historia'); }, hAnt: () => { selH = Math.max(0, selH - 1); pintaMenu(); }, hSig: () => { selH = Math.min(selH + 1, G.hist, PARTIDAS.length - 1); pintaMenu(); }, cuarteto: () => { hueco = 0; ir('cuarteto'); },
    jHistoria: () => { const f = PARTIDAS[selH], k = selH; completa(); $('menu').hidden = true; VI.abre({ l: f.d, e: f.e, rival: rivalHist(k), fondo: CAPS[f.cap].fondo, titulo: `Capítulo ${f.cap + 1}: ${CAPS[f.cap].n}`, atras: () => { $('menu').hidden = false; }, f: i => { G.elec[k] = i; guardarG(); lanza('historia', k); } }); },
    miCap: () => { S.banda = -1; guardar(); editar(); Editor.ve('ficha', 1); },
    inicio: () => { if (vista === 'album' && hoja !== null) { hoja = null; return ir('album'); } ir('inicio'); }, reto: () => ir('reto'), jReto: () => lanza('reto'), album: () => { hoja = null; ir('album'); },
    sobre: () => { if (G.chapas < SOBRE) return; G.chapas -= SOBRE; const l = darCromos(3); guardarG(); pintaMenu(); caja('<h2>Sobre abierto</h2>' + cromosHTML(l), [['Al álbum', () => { $('capa').hidden = true; }]]); Sonido.de('lleno'); }, equipos: () => ir('equipos'), carrera: () => ir('carrera'), copa: () => ir('copa'), pachanga: () => ir('pachanga'),
    ant: () => cambia(-1), sig: () => cambia(1), rAnt: () => cambiaR(-1), rSig: () => cambiaR(1),
    editar: () => { if (S.banda < 0) editar(); else { S.banda = -1; guardar(); ir('equipo'); } },
    plantilla: () => plantilla(), liga: () => LG.abre(),
    ayuda: () => ayuda(() => { $('capa').hidden = true; }, 'Entendido'), sonido: () => { S.mudo = !S.mudo; Sonido.mudo(S.mudo); guardar(); pintaMenu(); },
    jCarrera: () => lanza('carrera', sel), jCopa: () => lanza('copa'), jPachanga: () => lanza('pachanga'), sorteo: () => { sorteo(); pintaMenu(); },
    codigo: () => { caja('<h2>Traer un equipo</h2><p>Pega aquí el código o el mensaje entero que te hayan pasado.</p><textarea id="codT" rows="3" aria-label="Código del equipo"></textarea><p id="codE" role="status"></p>', [['Añadir rival', () => { const e = Editor.leer($('codT').value); if (!e) { $('codE').textContent = 'Ese código no es válido. Cópialo entero e inténtalo otra vez.'; return; } S.amigos = [...S.amigos, e].slice(-12); S.riv = BANDAS.length + S.amigos.length - 1 - (S.banda < 0 ? 0 : 1); guardar(); $('capa').hidden = true; pintaMenu(); }], ['Cancelar', () => { $('capa').hidden = true; }]]); $('codT').focus(); },
  };
  $('mPanel').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; const d = b.dataset; Sonido.de('clic'); if (d.l) LG.clic(d); else if (d.a) ACC[d.a](); else if (d.hu) { hueco = +d.hu; pintaMenu(); } else if (d.co) { const o = G.once.indexOf(d.co), era = G.once[hueco]; if (o >= 0) G.once[o] = era; G.once[hueco] = d.co; guardarG(); pintaMenu(); } else if (d.s) { S[d.s] = +d.v; guardar(); pintaMenu(); } else if (d.h) { hoja = +d.h; pintaMenu(); } else if (d.fi) { if (G.chapas >= FICHAJE && G.banco.length < 8) { const j = BANDAS[hoja].eq.j[+d.fi]; G.chapas -= FICHAJE; G.banco.push({ ...j }); guardarG(); pintaMenu(); $('alAviso').textContent = j.n + ' ya está en tu banquillo.'; } } else if (d.f) { sel = +d.f; pintaMenu(); } else if (d.e) { S.banda = +d.e; guardar(); ir('equipo'); } });
  const cambia = d => { const o = [-1, ...ORDEN]; S.banda = o[(o.indexOf(S.banda) + d + o.length) % o.length]; guardar(); pintaMenu(); }, cambiaR = d => { const n = lista().length; S.riv = (S.riv + d + n) % n; guardar(); pintaMenu(); };
  const llaves = () => Math.floor(G.hist / 3);
  // Los tres premios de una llave, puestos en el propio capitán.
  const regalo = c => caja(`<h2>¡Llave ${c + 1}: tres premios!</h2><div class="regalo">${PREMIOS[c].map(([k, id, n]) => { const e = normalizar({ ...mio, j: mio.j.map((j, i) => i === 1 ? { ...j, ...(k === 'pelo' ? { toc: 'nada' } : {}), [k]: id } : j) }), b = montar(e), al = b.jugadores[1].look.alto, ca = k === 'pelo' || k === 'toc'; return `<figure><img alt="" src="${retrato(b, 1, 150, 190, ca ? 1.35 : 2.15 * al, ca ? 1.68 * al : .99 * al, mezclaC(b.color), ca ? '' : 'brazos')}"><figcaption>${n}</figcaption></figure>`; }).join('')}</div><p>Solo se ganan aquí. Son para todo tu equipo.</p>`, [['Vestir a mi capitán', () => { $('capa').hidden = true; ACC.miCap(); Editor.tab = 'ropa'; Editor.pinta(); document.querySelector('#eCuerpo [aria-label="Premios de la historia"]')?.scrollIntoView({ block: 'center' }); }], ['Seguir', () => { $('capa').hidden = true; }]]);
  function editar() { modo = 'equipo'; $('menu').hidden = true; PO.cierra(); $('editor').hidden = false; E.corte = true; if (puesta.indexOf('mio') < 0) poner(miBanda); puesta = 'mio'; Editor.abrir({ llaves, equipo: () => mio, progreso: () => G, guardaG: guardarG, pon: e => { mio = e; }, cambio: i => { guardarEquipo(); if (i === undefined) poner(miBanda); else rehacer(i); }, guarda: () => guardarEquipo(), vista: v => { modo = v; E.corte = false; }, salir: () => { guardarEquipo(true); menu(); }, reloj: () => { poseMenu = reloj; } }); }
  // ---------- plantilla: cada persona diseña un equipo y lo manda como dossier ----------
  const HIST = { per: 12, tq: 90, extra: 200, cambio: 120, quien: 60, insp: 80, rasgos: 160, mania: 100, ...Object.fromEntries(Object.keys(OTRAS).map(k => ['o_' + k, 120])) }, limpiaPL = p => { p = p && typeof p === 'object' ? p : {}; const e = normalizar(p.e); return e && { e, v: texto(p.v, 10, 'p0'), i: ent(p.i, 0, 3, 0), apodo: texto(p.apodo, 24, ''), idea: texto(p.idea, 400, ''), te: texto(p.te, 60, ''), gus: (Array.isArray(p.gus) ? p.gus : []).filter(g => GUSTOS.includes(g)), h: [0, 1, 2, 3].map(i => { const o = {}; for (const k in HIST) o[k] = texto(p.h && p.h[i] && p.h[i][k], HIST[k], ''); return o; }) }; };
  let PL = null; try { PL = limpiaPL(JSON.parse(localStorage.getItem('reydelcano-plantilla') || 'null')); } catch (e) {}
  const guardaPL = () => { try { localStorage.setItem('reydelcano-plantilla', JSON.stringify(PL)); Editor.sinGuardar = false; } catch (e) { Editor.sinGuardar = true; } };
  function plantilla() {
    // una plantilla sin nada escrito se renueva con personas
    if (!PL || PL.v === 'p0' && !PL.apodo && !PL.idea && !PL.gus.length) { const e = equipoAzar(); e.j = cuatroHumanos(); e.n = 'Mi equipo'; e.l = 'Todavía sin lema.'; PL = limpiaPL({ e }); } guardaPL(); let bP = montar(PL.e);
    modo = 'equipo'; $('menu').hidden = true; PO.cierra(); $('capa').hidden = true; $('editor').hidden = false; E.corte = true; if (!S.visto3) E.cancha(CANCHAS[3], bP, BANDAS[1]); poner(bP); poseMenu = reloj; puesta = 'plantilla';
    Editor.abrir({ PL, llaves, equipo: () => PL.e, progreso: () => ({ banco: [], chapas: 0 }), guardaG() {}, pon: e => { PL.e = e; }, reloj: () => { poseMenu = reloj; }, guarda: guardaPL, vista: v => { modo = v; E.corte = false; },
      cambio: i => { guardaPL(); PL.e = normalizar(PL.e); bP = montar(PL.e); if (i === undefined) poner(bP); else { pop = 1; soltarMuneco(muj[i]); muj[i] = crearMuneco(bP, bP.jugadores[i], i); E.S.add(muj[i].raiz); } },
      salir: () => { guardaPL(); menu(); }, limpiar: () => { PL = null; try { localStorage.removeItem('reydelcano-plantilla'); } catch (e) {} plantilla(); },
      liga: puente && (dos => { dosL = dos.slice(0, 5000); Editor.api.jugar(true); LG.abre(); }),
      // el equipo que había no se pierde: pasa a la lista de rivales
      jugar: solo => { guardaPL(); const antes = mio; mio = normalizar(PL.e); if (JSON.stringify(antes) !== JSON.stringify(mio)) S.amigos = [...S.amigos, antes].slice(-12); S.banda = -1; S.visto2 = S.visto3 = true; guardar(); guardarEquipo(false); menu(); if (!solo) lanza('pachanga'); } });
  }
  function completa() { if (!matchMedia('(pointer:coarse)').matches) return; try { document.documentElement.requestFullscreen?.({ navigationUI: 'hide' })?.catch(() => {}); } catch (e) {} }
  addEventListener('pointerdown', () => { Sonido.on = !S.mudo; Sonido.iniciar(); }, { capture: true });

  function caja(h, bs, propios) {
    const bajo = b => b.length < 2 || propios ? '' : `<div class="fila">${b.slice(1).map((x, i) => `<button data-b="${i + 1}">${x[0]}</button>`).join('')}</div>`;
    $('caja').innerHTML = h + bs.map((b, i) => i ? '' : `<button class="gordo" data-b="0">${b[0]}</button>`).join('') + bajo(bs);
    $('caja').onclick = e => { const x = e.target.closest('button'), b = x && x.dataset.b; if (b) { Sonido.de('clic'); bs[b][1](); } }; $('capa').hidden = false; $('caja').scrollTop = 0; $('caja').querySelector('button').focus({ preventScroll: true });
  }
  function ayuda(f, t) {
    const tec = matchMedia('(hover:hover) and (pointer:fine)').matches;
    caja(`<h2>Cómo se juega</h2><dl>${tec ? '<h3>Teclado</h3><dt>Flechas o WASD</dt><dd>Moverte y apuntar</dd><dt>J, K, L, I</dt><dd>Pase, tiro, truco y habilidad</dd>' : '<dt>Palanca</dt><dd>Moverte y apuntar. Aparece donde pongas el pulgar izquierdo.</dd>'}
      <h3>Con el balón</h3><dt>Tiro</dt><dd>Mantén para cargar y suelta. Si te pasas, va por encima.</dd><dt>Pase</dt><dd>Al compañero hacia el que apuntas.</dd><dt>Truco</dt><dd>Cambia según la palanca: hacia el rival, caño; de lado, elástica; atrás, pisada; suelta, ruleta. Repetir el mismo falla más.</dd>
      <h3>Sin el balón</h3><dt>Robar</dt><dd>Mete el pie cuando estés cerca.</dd><dt>Barrida</dt><dd>Llega más lejos, pero si fallas acabas en el suelo.</dd>
      <h3>Flow</h3><dt>Supertiro</dt><dd>Los trucos llenan la barra. Con ella llena, tu próximo tiro arde.</dd><dt>Habilidad</dt><dd>El botón morado. Tu equipo tiene un poder por parte, así que elige bien quién lo gasta. Con el rival encima, lo usa tu portero.</dd></dl>`, [[t, f]]);
  }

  // ---------- partido ----------
  function jugar(c, o) {
    ctx = c; const { a, b, can } = c;
    $('capa').hidden = true; $('menu').hidden = true; PO.cierra(); $('hud').hidden = false; modo = 'juego'; pausa = false; animo = .3; lento = 1; acu = 0; vistos = o ? { x: 1 } : {}; Sonido.musica = .35; puesta = '';
    E.bola.visible = true; E.cancha(can, a, b); poner(a, b); muj.forEach(m => { m.raiz.scale.multiplyScalar(1.2); m.base = m.raiz.scale.x; }); E.corte = true; freno = 0; gT = ''; gQ = 0; gFin = 0; E.hist = [];
    const R = c.red, op = { meta: c.meta, t: c.t, regla: c.regla, vida2: c.vida2 && !(o && o.segunda), dos: !!R, ...(c.flow ? { flow: [...c.flow] } : {}), ...o };
    M = R && !R.jefe ? new PartidoEspejo(a, b, aviso, op) : new Partido(a, b, c.niv, R ? (e, ...x) => { R.suceso(e, x); aviso(e, ...x); } : aviso, R && !o ? { ...op, saca: Math.random() < .5 ? 1 : 0 } : op);
    if (R) { M.red = R; if (o) Object.assign(M, { dura: o.dura, seg: o.seg, pod: [...o.pod], mitad: 75 }); R.arranca(M); } if (o && o.segunda) M.meta = 3; cinta = []; rep = null; goles = []; resumen = -1; rotulo(); $('repe').hidden = true; $('mA').textContent = a.corto; $('mB').textContent = b.corto; for (const [i, q] of [['mA', a], ['mB', b]]) { $(i).style.background = q.color; $(i).style.color = claro(q.color) ? '#17122b' : '#fff'; }
    $('marca').classList.toggle('estilo', c.regla === 'estilo'); $('regla').textContent = { doble: 'Voleas y supertiros valen doble', estilo: 'Primero en llegar a 3.000 de estilo', oro: 'El primer gol gana' }[c.regla] || '';
    botonesModo = null; anuncio(o ? 'Seguimos' : c.m === 'copa' ? RONDAS[c.k] : c.m === 'historia' ? CAPS[PARTIDAS[c.k].cap].n : c.m === 'reto' ? 'Reto diario' : c.m === 'directo' ? 'En directo' : c.m === 'liga' ? 'Liga' : 'A jugar', o ? '' : can.nombre, 1.4); consejo(c.r && !o ? c.r.o.t : o || c.regla || !S.guia ? '' : 'Regatea cuando tengas un rival cerca', 4);
  }
  function anuncio(t, sub = '', d = 1.1) { const a = $('anuncio'); a.textContent = t; if (sub) { const s = document.createElement('small'); s.textContent = sub; a.append(s); } a.style.setProperty('--d', d + 's'); a.classList.remove('va'); void a.offsetWidth; a.classList.add('va'); }
  let tCon; function consejo(t, s = 3.5) { const c = $('consejo'); clearTimeout(tCon); if (!t) return c.classList.remove('va'); c.textContent = t; c.classList.add('va'); tCon = setTimeout(() => c.classList.remove('va'), s * 1000); }
  const una = (k, t) => { if (S.guia && !vistos[k] && !vistos.x) { vistos[k] = 1; consejo(t); } };
  // Primer partido: tres avisos encadenados, cada uno se va cuando se hace.
  let gT = '', gQ = 0, gFin = 0, freno = 0; if (S.ayuda2 && !S.guia) S.guia = 1;
  function guia(dt) {
    if (S.guia || M.fase !== 'juego') return; const tec = matchMedia('(hover:hover) and (pointer:fine)').matches, at = M.ataco(); gFin += dt; if (gQ === 0 && Math.hypot(M.in.x, M.in.z) > .3 && gFin > 2) gQ = 1;
    if (gQ > 2 || gFin > 45) { S.guia = 1; S.ayuda2 = true; guardar(); consejo('Muy bien. En Pausa tienes todos los controles', 3); return; }
    const t = gQ === 0 ? tec ? 'Muévete con las flechas' : 'Arrastra el pulgar izquierdo para moverte' : !at ? tec ? 'Acércate a quien lleva el balón y pulsa K para robar' : 'Acércate a quien lleva el balón y pulsa Robar' : gQ === 1 ? tec ? 'Junto a un rival, pulsa L para regatear' : 'Junto a un rival, pulsa Truco' : tec ? 'Mantén K para cargar el tiro y suelta' : 'Mantén Tiro para cargar y suelta'; if (t !== gT || !$('consejo').classList.contains('va')) { gT = t; consejo(t, 60); }
  }
  const vibra = n => { try { navigator.vibrate?.(n); } catch (e) {} };
  function aviso(e, p, a, b, c) {
    const B = M ? M.b : { x: 0, y: 0, z: 0 }, col = p && p.eq !== undefined ? BANDAS_(p.eq).color : '#fff';
    if (e === 'truco') { if (b) Sonido.de('truco', a); if (c && (a === 'cano' || a === 'sombrero' || a === 'firma')) Sonido.de('ole'); if (p.eq === 0 && gQ === 1) gQ = 2; } else if (e === 'gol' && p.eq) Sonido.de('golc'); else { Sonido.de(e, .7); if (e === 'fin') Sonido.de(M.anota === 0 ? 'gana' : 'pierde'); }
    if (e === 'tiro' || e === 'super') { tGolpe = M.reloj || 0; freno = RED ? 0 : e === 'super' ? .08 : .035; E.golpe = RED ? 0 : e === 'super' ? 1 : .4; if (p.eq === 0 && gQ === 2) gQ = 3; } else if (e === 'parada') freno = RED ? 0 : .05;
    switch (e) {
      case 'tiro': E.chispas(B.x, B.y, B.z, 8, ['#fff', col], 3, .35); if (a) anuncio(a, p.d.nombre, .9); E.fuego = false; if (p.eq === 0) vibra(20); break;
      case 'super': E.fuego = true; E.temblor = RED ? 0 : .5; lento = .3; tLento = .5; anuncio('¡Supertiro!', p.d.nombre, 1.1); E.chispas(B.x, B.y, B.z, 30, ['#ffe14a', '#ff7a1a', '#ff3d6e'], 7, .7); vibra(60); break;
      case 'ultima': anuncio('¡Última jugada!', '', 1); break;
      case 'control': case 'captura': if (p.eq !== 0) consejo(''); E.fuego = false; if (p.eq === 1 && !p.por) una('def', 'Ahora defiendes: acércate y pulsa Robar'); break;
      case 'truco': if (a === 'firma') p.tF = (M.reloj || 0) - (b ? 0 : RECARGA - 8); if (a === 'firma' && b) { anuncio(p.firma.n, 'Truco de firma de ' + p.d.nombre, 1.7); E.chispas(p.x, .3, p.z, 34, [col, '#fff', '#ffe14a'], 6, .8); animo = 1; lento = .4; tLento = .55; if (p.eq === 0) vibra([25, 40, 40]); } else if (b) { if (c) { anuncio(TRUCOS[a].n, c.d.nombre + ' se queda clavado', 1); E.chispas(p.x, .2, p.z, 12, [col, '#fff'], 4, .5); animo = .8; if (a === 'cano' || a === 'sombrero') { lento = .4; tLento = .4; } if (p.eq === 0) vibra(25); } } else if (p.eq === 0) consejo(c.d.nombre + ' te lo ha leído. Prueba otro truco', 2); break;
      case 'roto': anuncio('¡Se lo come!', a.d.nombre, .9); animo = .8; break;
      case 'robo': E.chispas(B.x, B.y, B.z, 8, [col, '#fff'], 3, .4); if (p.eq === 0) vibra(30); break;
      case 'parada': E.chispas(p.x, 1, p.z, 14, [col, '#fff'], 4, .5); anuncio('¡Paradón!', p.d.nombre, .9); E.temblor = RED ? 0 : .15; E.fuego = false; break;
      case 'palo': anuncio('¡Al palo!', '', .8); E.temblor = RED ? 0 : .3; E.fuego = false; break;
      case 'pared': E.fuego = false; if (Math.hypot(p.vx, p.vz) > 9) { E.chispas(p.x, p.y, p.z, 6, ['#fff'], 2, .3); if (!RED) E.temblor = .1; } break;
      case 'lleno': if (p.eq === 0) { consejo('Flow al máximo: tu próximo tiro es un supertiro'); } break;
      case 'gol': repeOk = p.eq === 0; consejo(''); E.fuego = false; animo = p.eq ? .4 : 1; anuncio(p.eq ? 'Gol de ' + BANDAS_(1).corto : c ? '¡Con caño y todo!' : b ? '¡Vale doble!' : a ? '¡GOLAZO!' : '¡GOOOL!', p.d.nombre + ': ' + p.d.frase(), 2.4); lento = .35; tLento = .35; E.temblor = RED ? 0 : .5; E.chispas(B.x, 1.5, B.z, p.eq ? 30 : 90, [col, BANDAS_(p.eq).color2, '#fff', '#ffe14a'], 8, 1.8, 6); vibra([40, 40, 90]); break;
      case 'hab': { const H = HABS[a]; anuncio(H.n, p.d.nombre, 1); E.chispas(p.x, .6, p.z, 30, [H.c, '#fff'], 6, .7); for (const q of b) E.chispas(q.x, 1, q.z, 12, [H.c, '#fff'], 3, .7); const G2 = ['terremoto', 'bajonazo', 'patada'].includes(a); if (G2 && !RED) E.temblor = .7; Sonido.de(G2 ? 'super' : 'lleno'); animo = .7; if (p.eq === 0) vibra(35); break; }
      case 'mitad': consejo('Segunda parte: tienes otro poder', 2.5); break;
      case 'lejos': if (p.eq === 0) consejo('Ahora no serviría de nada. Guárdalo para otro momento', 2); break;
      case 'sinpoder': if (p.eq === 0) consejo(M.seg || M.oro ? 'Ya has gastado tus dos poderes' : 'Tendrás otro poder en la segunda parte', 2); break;
      case 'tapado': Sonido.de('palo'); anuncio('¡Tapado!', '', .8); E.chispas(p.x, p.y, p.z, 14, ['#ff8a1f', '#fff'], 4, .5); E.fuego = false; break;
      case 'segunda': muj[5].base *= 1.4; muj[5].raiz.scale.multiplyScalar(1.4); E.temblor = RED ? 0 : .7; animo = 1; Sonido.de('super'); anuncio('¡Segunda vida!', p.d.nombre + ' vuelve más grande. A 3 goles', 2.4); E.chispas(p.x, 1.2, p.z, 60, ['#7d4fd0', '#22b573', '#fff'], 7, 1.2); vibra([60, 40, 60]); break;
      case 'oro': anuncio('Gol de oro', 'El próximo gana', 1.8); break;
      case 'fin': consejo(''); anuncio(M.anota === 0 ? '¡Victoria!' : 'Te han ganado', '', 2.3); fin(); break;
    }
  }
  const BANDAS_ = e => M.bandas[e];
  function fin() {
    const m = M, c = ctx, pt = m.marcador(), gana = m.anota === 0, g = m.goles; setTimeout(() => {
      if (M !== m) return; const st = m.stats, f = (n, a) => `<tr><td>${a[0]}</td><td>${n}</td><td>${a[1]}</td></tr>`, riv = esc(c.b.nombre); let tit = gana ? '¡Victoria!' : 'Te han ganado', txt = '', bs = [], ficha = null, crs = [], extra = ''; if (m.previo) { g[0] += m.previo[0]; g[1] += m.previo[1]; }
      const suB = BANDAS.findIndex(b => b.id === c.b.id); if (gana && c.m !== 'reto' && suB >= 0) crs = darCromos(1, suB);
      if (c.cruce) { const r = LG.fin(m, c); txt = r.txt; bs = r.bs; }
      else if (c.m === 'historia') {
        const f = PARTIDAS[c.k], nueva = gana && c.k === G.hist, pr = (gana ? nueva ? f.jefe ? 150 : 80 : 20 : 10) * (c.doble && gana ? 2 : 1); G.chapas += pr; if (nueva) { G.hist++; selH = Math.min(G.hist, PARTIDAS.length - 1); } guardarG(); const acaba = nueva && G.hist === PARTIDAS.length;
        if (acaba) tit = '¡El local es vuestro!'; txt = `Ganas ${pr} chapas.${gana ? '' : ' Prueba a contestar otra cosa o a cambiar quién juega.'}`;
        const sigue = () => VI.abre({ l: f.v, rival: rivalHist(c.k), fondo: CAPS[f.cap].fondo, titulo: f.jefe ? `¡Llave ${f.cap + 1} de 5!` : CAPS[f.cap].n, boton: acaba ? 'Fin' : 'Seguir', f: () => { selH = Math.min(nueva ? G.hist : c.k, PARTIDAS.length - 1); menu('historia'); const pre = () => { if (nueva && f.jefe) regalo(f.cap); else $('capa').hidden = true; }; if (nueva && f.jefe && !f.une) regalo(f.cap); if (nueva && f.une) caja(`<h2>¡${DEL(f.une).n} se une!</h2><div class="habla">${caraC(f.une)}<div>${fichaC(f.une)}</div></div>`, [['Seguir', pre], f.jefe ? null : ['Cambiar quién juega', () => { $('capa').hidden = true; hueco = 2; ir('cuarteto'); }]].filter(Boolean)); } });
        bs.push(...gana ? [[acaba ? 'Ver el final' : 'Seguir la historia', () => { $('capa').hidden = true; sigue(); }]] : [['Revancha', () => { selH = c.k; $('capa').hidden = true; ACC.jHist(); }], ['Cambiar quién juega', () => { hueco = 0; menu('cuarteto'); }], ['Volver', () => menu('historia')]]);
      } else if (c.m === 'carrera') {
        const e = !gana ? 0 : m.regla === 'oro' ? 1 + (m.dura < 60 ? 1 : 0) + (m.dura < 30 ? 1 : 0) : 1 + (g[0] - g[1] >= 2 ? 1 : 0) + (m.pts[0] >= 2000 ? 1 : 0), nueva = gana && !G.est[c.k], mej = Math.max(0, e - G.est[c.k]), pr = gana ? (nueva ? VAL(c.k) : 20) + mej * 30 : 10; if (gana) G.est[c.k] = Math.max(G.est[c.k], e); G.chapas += pr; guardarG(); const acaba = nueva && c.k === FASES.length - 1;
        if (acaba) tit = '¡Rey del Caño!'; txt = `${gana ? `<b style="font-size:26px">${estre(e)}</b><br>` : ''}Ganas ${pr} chapas. ${gana ? (acaba ? 'Has conquistado los cinco barrios.' : e < 3 ? m.regla === 'oro' ? 'Más estrellas: marca antes de 30 segundos.' : 'Más estrellas: gana por dos goles y pasa de 2.000 de estilo.' : 'Partido redondo.') : 'Gástalas en entrenar a tus jugadores y vuelve.'}`;
        if (nueva) ficha = c.b.eq.j; sel = gana ? Math.min(c.k + 1, FASES.length - 1) : c.k; if (gana && !acaba) bs.push(['Seguir', () => menu('carrera')], ['Repetir', () => jugar(contexto('carrera', c.k))]); else if (acaba) bs.push(['Ver la carrera', () => menu('carrera')]); else bs.push(['Revancha', () => jugar(contexto('carrera', c.k))], ['Mejorar jugadores', () => { menu(); editar(); }], ['Volver', () => menu('carrera')]);
      } else if (c.m === 'reto') {
        const o = c.r.o, ok = gana && cumple(o, m), ya = G.reto && G.reto.d >= c.r.d; tit = ok ? '¡Reto cumplido!' : gana ? 'Victoria, pero...' : tit;
        if (ok && !ya) { const ay = new Date(c.r.d + 'T12:00'); ay.setDate(ay.getDate() - 1); const s = G.reto && Date.parse(G.reto.d + 'T12:00') === ay.getTime() ? G.reto.r + 1 : 1, pr = pReto(s); G.reto = { d: c.r.d, r: s }; G.chapas += pr; crs = darCromos(3); txt = `Ganas ${pr} chapas y un sobre. Racha: ${s} ${s > 1 ? 'días' : 'día'}.`; }
        else { if (gana) G.chapas += 10; txt = ok ? 'Ya tenías el premio de hoy. Ganas 10 chapas.' : `${o.t}. ${gana ? `Te has quedado en ${o.v(m)}. Ganas 10 chapas.` : 'Inténtalo otra vez.'}`; }
        guardarG(); bs.push(ok ? ['Volver', () => menu('reto')] : ['Otro intento', () => jugar(contexto('reto'))], ok ? ['Ver mis cromos', () => { hoja = null; menu('album'); }] : ['Volver', () => menu('reto')]);
      } else if (c.m === 'copa') {
        const R = G.copa.rondas, r = R[c.k]; for (const p of r) if (p.includes('mio')) p[2] = p[0] === 'mio' ? [...g] : [g[1], g[0]]; else { const x = Math.floor(Math.random() * 3), y = 3 + c.k; p[2] = Math.random() < .5 ? [x, y] : [y, x]; }
        if (!gana) { G.copa.fin = true; txt = `${riv} te elimina en ${['cuartos', 'semifinales', 'la final'][c.k]}.`; bs.push(['Jugar otra copa', () => { sorteo(); menu('copa'); }], ['Volver al menú', menu]); }
        else if (c.k === 2) { G.copa.fin = true; G.copas++; G.chapas += 300; tit = '¡Campeones!'; txt = `La copa es de ${esc(c.a.nombre)}. Ganas 300 chapas.`; bs.push(['Ver la copa', () => menu('copa')], ['Volver al menú', menu]); }
        else { const w = r.map(p => p[2][0] > p[2][1] ? p[0] : p[1]), n = []; for (let i = 0; i < w.length; i += 2) n.push([w[i], w[i + 1], null]); R.push(n); G.chapas += 50; txt = `Pasas a ${c.k ? 'la final' : 'semifinales'} y ganas 50 chapas.`; bs.push(['Seguir', () => menu('copa')]); }
        guardarG();
      } else { const pr = [10, 20, 35][S.dif] || 10; if (gana) { G.chapas += pr; guardarG(); } txt = gana ? `La próxima merienda la paga ${riv}. Ganas ${pr} chapas.` : `La cancha es para ${riv}.`; bs.push(['Revancha', () => jugar(contexto('pachanga'))], ['Volver al menú', menu]); }
      const cierre = () => caja(`<h2>${tit}</h2><div class="res">${pt[0]} - ${pt[1]}</div><p>${txt}</p>${extra}${crs.length ? cromosHTML(crs) : ''}<table ${extra ? 'hidden' : ''}>${m.regla === 'estilo' ? f('Goles', g) : f('Puntos de estilo', m.pts)}${f('Tiros', st.tiros)}${f('Regates', st.roturas)}${f('Caños y sombreros', st.canos)}${f('Robos', st.robos)}</table>`, bs);
      if (goles.length) { trasGoles = cierre; bs.unshift([goles.length > 1 ? 'Ver los goles' : 'Ver el gol', () => verGol(0)]); }
      if (ficha) { const F = ficha; fichar(F, c.b.nombre, cierre); } else cierre();
    }, 2600);
  }
  function fichar(l, de, sigue) {
    if (G.banco.length >= 8) return sigue();
    caja(`<h2>¡Victoria!</h2><p>Ficha gratis a un jugador de ${esc(de)}. Irá a tu banquillo.</p><div class="fichas">${l.map((j, i) => `<button data-b="${i + 1}"><b>${esc(j.n)}</b><small>${TIPOS[j.t].n}<br>${HABS[j.h].n}<br>Vel. ${j.v}, tiro ${j.s}, reg. ${j.r}</small></button>`).join('')}</div>`, [['No fichar a nadie', sigue], ...l.map(j => ['', () => { G.banco.push({ ...j }); guardarG(); sigue(); }])], true);
  }
  function pausar() {
    if (resumen >= 0) return cierraGoles();
    if (modo !== 'juego' || pausa || M.fase === 'fin') return;
    if (M.red) { soltarTodo(); return caja('<h2>En directo</h2><p>El partido sigue mientras lees esto.</p>', [['Seguir', () => { $('capa').hidden = true; }], ['Salir y seguir otro día', () => { LG.corta(); menu('liga'); LG.carga(true); }]]); }
    pausa = true; soltarTodo(); caja('<h2>Pausa</h2>', [['Seguir', () => { pausa = false; $('capa').hidden = true; }], ['Cómo se juega', () => ayuda(() => { pausa = false; $('capa').hidden = true; }, 'Seguir')], [S.mudo ? 'Activar sonido' : 'Quitar sonido', () => { S.mudo = !S.mudo; Sonido.mudo(S.mudo); guardar(); pausa = false; pausar(); }], [S.repe === false ? 'Repeticiones: no' : 'Repeticiones: sí', () => { S.repe = S.repe === false; guardar(); pausa = false; pausar(); }], [ctx.m === 'copa' ? 'Salir (sigue la copa)' : ctx.m === 'liga' ? 'Dejarlo a medias' : 'Salir', () => { menu(ctx.m); if (ctx.m === 'liga') LG.carga(true); }]]); }
  addEventListener('hashchange', () => { if (location.hash === '#plantilla' && modo !== 'juego') plantilla(); });
  $('pausaB').onclick = pausar; document.addEventListener('visibilitychange', () => { if (document.hidden) { if (!M || !M.red) pausar(); else soltarTodo(); Sonido.ac?.suspend(); } else Sonido.ac?.resume(); });

  // ---------- controles ----------
  const pal = { id: null, x: 0, y: 0, sx: 0, sy: 0 }, tec = {}, z = $('zona'), P = $('palanca');
  z.addEventListener('pointerdown', e => { if (pal.id !== null) return; pal.id = e.pointerId; z.setPointerCapture(e.pointerId); pal.x = e.clientX; pal.y = e.clientY; P.style.left = e.clientX + 'px'; P.style.top = e.clientY + 'px'; P.style.opacity = 1; });
  z.addEventListener('pointermove', e => { if (e.pointerId !== pal.id) return; let dx = e.clientX - pal.x, dy = e.clientY - pal.y; const d = Math.hypot(dx, dy), R = 50; if (d > R * 1.5) { pal.x += dx * (1 - R * 1.5 / d); pal.y += dy * (1 - R * 1.5 / d); P.style.left = pal.x + 'px'; P.style.top = pal.y + 'px'; } const k = Math.min(1, d / R) / (d || 1); pal.sx = dx * k; pal.sy = dy * k; P.firstChild.style.transform = `translate(${pal.sx * 42}px,${pal.sy * 42}px)`; });
  const finPal = e => { if (e && e.pointerId !== pal.id) return; pal.id = null; pal.sx = pal.sy = 0; P.style.cssText = ''; P.firstChild.style.transform = ''; };
  z.addEventListener('pointerup', finPal); z.addEventListener('pointercancel', finPal);
  function mandar() {
    let x = pal.sx, y = pal.sy; if (tec.i || tec.d || tec.a || tec.b) { x = (tec.d ? 1 : 0) - (tec.i ? 1 : 0); y = (tec.b ? 1 : 0) - (tec.a ? 1 : 0); const m = Math.hypot(x, y) || 1; x /= m; y /= m; }
    if (E.vert) { M.in.x = -y; M.in.z = x; } else { M.in.x = x; M.in.z = y; }
  }
  const pulsa = { bP: [() => M.btnPase()], bT: [() => M.btnTiroAbajo(), () => M.btnTiroArriba()], bR: [() => M.btnTruco()], bH: [() => M.btnHab()] };
  const baja = i => { if (modo !== 'juego' || pausa || !M) return; mandar(); $(i).classList.add('ap'); pulsa[i][0](); }, sube = i => { if (!$(i).classList.contains('ap')) return; $(i).classList.remove('ap'); if (M && !pausa) { mandar(); pulsa[i][1]?.(); } };
  for (const i in pulsa) { const b = $(i); b.addEventListener('pointerdown', e => { e.preventDefault(); b.setPointerCapture(e.pointerId); baja(i); }); b.addEventListener('pointerup', () => sube(i)); b.addEventListener('pointercancel', () => { $(i).classList.remove('ap'); if (M && i === 'bT') M.carga = -1; }); }
  const TE = { ArrowLeft: 'i', KeyA: 'i', ArrowRight: 'd', KeyD: 'd', ArrowUp: 'a', KeyW: 'a', ArrowDown: 'b', KeyS: 'b' }, TB = { KeyJ: 'bP', KeyK: 'bT', KeyL: 'bR', KeyI: 'bH', Space: 'bT' };
  addEventListener('keydown', e => { if (e.repeat || modo !== 'juego' || e.ctrlKey || e.metaKey) return; if (e.code === 'Escape' || e.code === 'KeyP') return pausar(); if (pausa) return; if (TE[e.code]) { tec[TE[e.code]] = 1; e.preventDefault(); } if (TB[e.code]) { e.preventDefault(); baja(TB[e.code]); } });
  addEventListener('keyup', e => { if (TE[e.code]) tec[TE[e.code]] = 0; if (TB[e.code]) sube(TB[e.code]); });
  $('hud').addEventListener('pointerdown', e => { if (resumen >= 0) return otroGol(); if (M && !M.red && !pausa && M.fase === 'gol' && (rep || M.tf < 1.8) && !e.target.closest('button')) { repeOk = false; finRepe(); M.tf = 0; } }); // tocar salta la celebración
  function soltarTodo() { for (const k in tec) tec[k] = 0; finPal(); for (const i in pulsa) $(i).classList.remove('ap'); if (M) M.carga = -1; }
  let gx = null; $('cv').addEventListener('pointerdown', e => { gx = e.clientX; }); addEventListener('pointermove', e => { if (gx !== null && modo === 'ficha') { Editor.giro += (e.clientX - gx) * .012; gx = e.clientX; } }); addEventListener('pointerup', () => { gx = null; });
  addEventListener('blur', soltarTodo); addEventListener('contextmenu', e => e.preventDefault());

  // ---------- bucle ----------
  let botonesModo = null; const txt = (i, t) => { const e = $(i); if (e.textContent !== t) e.textContent = t; };
  function hud() {
    const at = M.ataco(), sup = M.flow[0] >= 100, fir = at && M.b.due === M.ctrl && M.firmaLista(M.ctrl), k = at + '|' + sup + '|' + fir; if (k !== botonesModo) { botonesModo = k; txt('bP', at ? 'Pase' : 'Cambiar'); txt('bT', at ? sup ? 'Súper' : 'Tiro' : 'Robar'); txt('bR', at ? fir ? 'Firma' : 'Truco' : 'Barrida'); $('bR').classList.toggle('firma', !!fir); $('bT').classList.toggle('super', at && sup); $('flow').classList.toggle('lleno', sup); }
    const mc = M.marcador(), kp = v => M.regla === 'estilo' && v > 999 ? (v / 1000).toFixed(1).replace('.', ',')+'k' : '' + v; txt('gA', kp(mc[0])); txt('gB', kp(mc[1])); const hay = M.pod[0] > 0; txt('bH', hay ? HABS[M.poderDe(M.quien())].n : M.seg || M.oro ? 'Gastado' : '2.ª parte'); $('bH').classList.toggle('no', !hay); $('bH').dataset.n = M.pod[0] > 1 ? '2' : ''; const s = Math.ceil(M.t); txt('reloj', M.oro ? 'Oro' : Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0')); txt('puntos', '' + M.pts[0]);
    if (ctx.r) { const o = ctx.r.o, v = o.v(M); txt('regla', o.tope ? `${o.c}: ${v}, máximo ${o.n}` : `${o.c}: ${Math.min(v, o.n)} de ${o.n}`); } $('flowB').style.transform = `scaleX(${M.flow[0] / 100})`; $('bT').style.setProperty('--c', M.carga > 0 ? Math.min(100, M.carga / 1.12 * 100) + '%' : '0%');
  }
  // ---------- repetición: se guardan los últimos dos segundos y pico y se ven a media velocidad ----------
  let cinta = [], rep = null, repeOk = false, tGolpe = 0;
  // En directo no se para el partido: la jugada de cada gol se guarda y se ven todas al acabar. No sale del móvil.
  let goles = [], resumen = -1, trasGoles = null;
  const rotulo = (t = 'Repetición', d = 'Toca para seguir') => { const r = $('repe'); r.firstElementChild.textContent = t; r.lastElementChild.textContent = d; };
  function verGol(i) {
    const g = goles[i]; $('capa').hidden = true; resumen = i; cinta = g.cinta; tGolpe = g.golpe; rep = { t: Math.max(cinta[0].t, tGolpe - .9), i: 0, lado: g.lado };
    rotulo(`${g.quien}, ${g.van[0]} - ${g.van[1]}`, `Gol ${i + 1} de ${goles.length}. Toca para ${i + 1 < goles.length ? 'pasar al siguiente' : 'terminar'}`); $('repe').hidden = false;
  }
  const otroGol = () => resumen + 1 < goles.length ? verGol(resumen + 1) : cierraGoles();
  function cierraGoles() { resumen = -1; finRepe(); rotulo(); trasGoles(); }
  function graba() {
    if (M.red && M.fase === 'gol' && M.tf <= 2.55 && !cinta.ya && cinta.length > 12) { cinta.ya = true; goles.push({ cinta, golpe: tGolpe, lado: M.b.z > 0 ? -1 : 1, van: [...M.goles], quien: M.autor ? M.autor.d.nombre : 'Gol' }); }
    if (M.fase === 'saque') { cinta = []; return; } if (M.fase !== 'juego' && !(M.fase === 'gol' && M.tf > 2.55)) return; const b = M.b;
    cinta.push({ t: M.reloj, f: E.fuego, b: { x: b.x, y: b.y, z: b.z, vx: b.vx, vz: b.vz }, p: M.js.map(p => ({ x: p.x, z: p.z, ang: p.ang, st: p.st, k: p.k, v: Math.hypot(p.vx, p.vz), fase: p.fase, lado: p.st === 'estirada' ? p.lado * Math.sign(Math.sin(p.ang) || 1) : p.lado, m: p.por && b.due === p })) }); while (cinta[0].t < M.reloj - 2.3) cinta.shift();
  }
  const finRepe = () => { if (!rep) return; rep = null; $('repe').hidden = true; E.fuego = false; E.corte = true; E.hist = []; };
  function repite(dt) {
    if (rep.i === 0 && !rep.ya) { rep.ya = true; E.hist = []; E.corte = true; } const a0 = rep.t; rep.t += dt * .5; if (a0 < tGolpe && rep.t >= tGolpe) { Sonido.de('tiro', .7); E.golpe = RED ? 0 : .6; }
    while (rep.i < cinta.length - 2 && cinta[rep.i + 1].t < rep.t) rep.i++; const A = cinta[rep.i], B = cinta[rep.i + 1], q = Math.max(0, Math.min(1, (rep.t - A.t) / (B.t - A.t || 1))), mz = (a, b) => a + (b - a) * q;
    M.js.forEach((_, i) => { const a = A.p[i], b = B.p[i], m = muj[i], x = mz(a.x, b.x), z = mz(a.z, b.z); m.raiz.position.set(x, 0, z); m.raiz.rotation.y = a.ang; m.raiz.visible = Math.hypot(E.pos.x - x, E.pos.z - z) > 1.9; posar(m, a.st, a.st && a.st === b.st ? mz(a.k, b.k) : a.k, a.v, a.st ? a.fase : mz(a.fase, b.fase), dt * .5, { reloj, i, firma: M.js[i].firma, por: i % 4 === 0, lado: a.lado, carga: 0, balonMano: a.m }); });
    E.fuego = A.f; const b = { ...A.b, x: mz(A.b.x, B.b.x), y: mz(A.b.y, B.b.y), z: mz(A.b.z, B.b.z) }; E.anillo.visible = E.anilloR.visible = E.flecha.visible = E.punta.visible = false; E.discos.forEach(d => { d.visible = false; }); E.efectos(dt * .5, reloj, b, .6);
    const f = { x: b.x, z: b.z, lado: rep.lado }; if (rep.t >= cinta[cinta.length - 1].t) { if (resumen >= 0) otroGol(); else { finRepe(); M.tf = 0; } } return f;
  }
  let pop = 0;
  function cuadro(dt) {
    if (modo === 'equipo' || modo === 'ficha') haceMinis(); else if (modo === 'menu' || M && M.fase === 'fin') haceCaras(); if (modo !== 'juego') E.poderes(null); E.plato(modo === 'equipo' || modo === 'ficha', modo === 'equipo', Editor.api && !$('editor').hidden ? CROPA[Editor.api.equipo().c1] : '#2b7bee');
    reloj += dt; let foco = { x: 0, z: 0 }, cam = 'menu';
    if (modo !== 'juego') {
      const fi = modo === 'ficha', el = Editor.i || 0; if (fi) { cam = 'ficha'; foco = { x: 0, z: 0, alto: muj[el].alto, cerca: Editor.cerca(), alta: !!Editor.api.PL }; } else cam = 'menu';
      muj.forEach((m, i) => { m.raiz.visible = !fi || i === el; if (fi) { if (i === el) { const f = Editor.fiesta(); m.raiz.position.set(2.5, 0, 0); pop = Math.max(0, pop - dt * 2.6); m.raiz.scale.setScalar(m.alto * (1 + Math.sin(pop * PI * 2) * .07 * pop)); m.raiz.rotation.y = PI / 2 + Math.sin(reloj * .8) * .22 + Editor.giro + (f === 'siesta' ? 1.1 : 0); const v = reloj % 1.6, fr = Editor.firma(); if (fr) { const t = reloj % 1.75 / 1.25, k = Math.min(1, t), [st, k2] = pasoFirma(fr, k), [a, r, y] = t < 1 ? rutaBalon(st, k2, 1, .58) : [0, .58, BR], g = m.raiz.rotation.y + a; E.bola.visible = true; E.bola.position.lerp(vBola.set(2.5 + Math.sin(g) * r, y + .2, Math.cos(g) * r), Math.min(1, dt * 22)); posar(m, t < 1 ? 'firma' : '', k, 0, 0, dt, { reloj, i, firma: fr, lado: 1 }); } else posar(m, f ? (f === 'voltereta' && v > .8 ? 'fiesta' : f) : '', f === 'voltereta' ? Math.min(1, v / .8) : 0, 0, 0, dt, { reloj, i }); } return; } const k = [-1.5, -.5, .5, 1.5][i], t = reloj - poseMenu; m.raiz.position.set(2.5 - Math.abs(k) * .3, 0, -k * (E.vert ? .88 : 1.12)); m.raiz.rotation.y = Math.PI / 2 + k * .1; const salto = t < .7 && t > i * .06; posar(m, salto ? 'voltereta' : ['brazos', 'puno', 'saludo', 'brazos'][i], salto ? Math.min(1, (t - i * .06) / .55) : 0, 0, 0, dt, { reloj, i }); });
      E.anillo.visible = E.anilloR.visible = E.flecha.visible = E.punta.visible = false; E.discos.forEach(d => { d.visible = false; }); if (!fi || !Editor.firma()) { E.bola.visible = modo === 'menu'; E.bola.position.set(3.5, .25, E.vert ? .4 : .5); } E.hist = []; E.efectos(dt, reloj, null, animo);
    } else {
      if (!pausa && !rep && !M.red && M.fase === 'gol' && M.tf < .9 && repeOk && S.repe !== false && cinta.length > 12) { repeOk = false; rep = { t: Math.max(cinta[0].t, tGolpe - .9), i: 0, lado: M.b.z > 0 ? -1 : 1 }; $('repe').hidden = false; }
      if (rep) { fRepe = pausa ? fRepe : repite(dt); if (M.red) M.red.tic(dt); }
      else if (!pausa) {
        mandar(); if (M.red) { lento = 1; tLento = freno = 0; } if (tLento > 0) { tLento -= dt; if (tLento <= 0) lento = 1; } freno > 0 ? freno -= dt : acu += Math.min(dt, .1) * lento; guia(dt); while (acu >= 1 / 60) { if (!(M.red && M.red.jefe && M.red.espera)) M.paso(1 / 60); acu -= 1 / 60; } if (M.red) M.red.tic(dt); graba(); animo += ((Math.abs(M.b.x) > 9 ? .45 : .2) - animo) * dt * .6;
        const d2 = dt * lento, b = M.b;
        M.js.forEach((p, i) => {
          const m = muj[i]; let st = p.st, k = p.k; if (M.fase === 'fin' || M.fase === 'gol' && !st) { st = p.eq === M.anota ? 'fiesta' : 'triste'; if (M.fase === 'gol' && p === M.autor) { const q = (3 - M.tf) % 1.1; st = p.d.fiesta !== 'voltereta' ? p.d.fiesta : q < .7 ? 'voltereta' : 'fiesta'; k = Math.min(1, q / .7); } }
          m.raiz.position.set(p.x, 0, p.z); m.raiz.visible = (camAnt !== 'gol' || Math.hypot(E.pos.x - p.x, E.pos.z - p.z) > 3.4) && !(p.oculto > 0 && M.reloj % .5 > .07); const esc2 = m.base * (p.gigante > 0 ? 1.5 : 1); if (Math.abs(m.raiz.scale.x - esc2) > .004) m.raiz.scale.setScalar(m.raiz.scale.x + (esc2 - m.raiz.scale.x) * Math.min(1, d2 * 9)); if (p.cohete > 0) E.chispas(p.x - Math.sin(p.ang) * .4, .7, p.z - Math.cos(p.ang) * .4, 2, ['#ff7a1a', '#ffe14a'], 2, .35); m.raiz.rotation.y = camAnt === 'gol' && p.eq === M.anota ? Math.atan2(E.pos.x - p.x, E.pos.z - p.z) : p.ang; let lado = p.lado; if (st === 'estirada') lado = p.lado * Math.sign(Math.sin(p.ang) || 1);
          posar(m, st, k, Math.hypot(p.vx, p.vz), p.fase, d2, { reloj, i, firma: p.firma, por: p.por, lado, carga: p === M.ctrl && b.due === p ? M.carga : 0, balonMano: p.por && b.due === p });
        });
        const c = M.ctrl, v = M.fase !== 'fin' && M.fase !== 'gol'; E.anillo.visible = E.flecha.visible = v; E.anillo.position.x = c.x; E.anillo.position.z = c.z; const cg = b.due === c && M.carga > 0 ? M.carga / 1.12 : 0; E.anillo.scale.setScalar(1 + cg * .25); if (cg) E.anillo.material.color.setHSL(cg < .75 ? .14 + cg * .25 : .98, 1, .55); else E.anillo.material.color.set(c.rosca > 0 || c.mazo > 0 || c.turbo > 0 ? '#ff6fb1' : M.flow[0] >= 100 ? '#ff7a1a' : '#ffe14a'); E.flecha.position.set(c.x, 2.76 * c.d.look.alto + .15 + Math.sin(reloj * 6) * .07, c.z); E.flecha.rotation.y = reloj * 2;
        const mm = Math.hypot(M.in.x, M.in.z); E.punta.visible = v && mm > .2; if (mm > .2) { E.punta.rotation.y = Math.atan2(M.in.x, M.in.z); E.punta.position.x = c.x + M.in.x / mm * .75; E.punta.position.z = c.z + M.in.z / mm * .75; }
        const r = b.due && b.due.eq ? b.due : null; E.anilloR.visible = !!r && v; E.discos.forEach((d, i) => { const p = M.js[i]; d.visible = v && p !== c && p !== r; d.position.x = p.x; d.position.z = p.z; }); if (r) { E.anilloR.position.x = r.x; E.anilloR.position.z = r.z; }
        E.poderes(M, d2); E.efectos(d2, reloj, b, animo); hud();
      }
      cam = M.fase === 'gol' || M.fase === 'fin' ? 'gol' : 'juego'; const gan = M.fase === 'fin' ? M.js[M.anota * 4 + 1] : M.autor; foco = cam === 'gol' && gan && (M.fase === 'fin' || M.tf < 2.35) ? gan : M.b; if (cam === 'gol' && foco === M.b) cam = 'juego'; if (rep) { cam = 'repe'; foco = fRepe; }
      if (cam !== camAnt && (cam === 'gol' || camAnt === 'gol')) E.corte = true;
    }
    camAnt = cam; $('hud').classList.toggle('fiesta', cam === 'gol' || cam === 'repe'); E.camara(cam, foco, dt, reloj); E.pintar();
  }
  let camAnt = '', fRepe = null;
  function bucle(t) {
    requestAnimationFrame(bucle); if (window.__quieto || PO.abierta) { ult = t; return; } const dt = Math.min(.1, (t - ult) / 1000 || .016); ult = t; cuadro(dt);
    if (modo === 'juego' && !pausa) { tiempo.push(dt); if (tiempo.length > 120) { const m = tiempo.sort((a, b) => a - b)[60]; if (m > .024) E.bajar(); tiempo = []; } }
  }
  const medir = () => { const w = innerWidth, h = innerHeight; if (w && h) { E.tamano(w, h); E.corte = true; } };

  function empezar(d) {
    try { E = new Escena($('cv')); } catch (e) { $('carga').querySelector('span').textContent = 'Este navegador no puede mostrar gráficos 3D. Prueba con Chrome actualizado.'; return; }
    medir(); addEventListener('resize', medir); if (d && d.S) { Object.assign(S, d.S); const e = normalizar(d.eq); if (e) { mio = e; miBanda = montar(e); } if (d.G) G = limpiaG(d.G); PL = limpiaPL(d.PL) || PL; } menu(); if (location.hash === '#plantilla' || d && d.enPL) plantilla(); if (d && d.p && d.p.m) { jugar(contexto(d.p.m, d.p.k), d.p); pausar(); }
    E.R.compile(E.S, E.C); $('carga').remove(); requestAnimationFrame(bucle);
    // Lo que usa la app: presta la conexión y pregunta si «atrás» lo atiende el juego.
    window.cano = { conecta: (p, fuera) => { puente = p; sacar = fuera || null; if (modo === 'menu') { pintaMenu(); if (p?.cita) LG.invitado(p.cita); else if (vista === 'liga') LG.carga(); } }, atras: () => { if (VI.cierra()) return true; if (modo === 'juego') { if ($('capa').hidden) pausar(); return true; } if (!$('capa').hidden) { if (LG.red) return true; $('capa').hidden = true; return true; } if (!$('editor').hidden) { Editor.api.salir(); return true; } if (vista !== 'inicio') { ACC.inicio(); return true; } return PO.atras(); } }; window.canoListo?.();
    window.juego = { VI, regalo, retrato, LG, ACC, set selH(v) { selH = v; }, get M() { return M; }, get modo() { return modo; }, get mio() { return mio; }, editar, E, S, get G() { return G; }, contexto, cuadro, jugar, menu, ir, plantilla, get PL() { return PL; } };
  }
  const hot = window.claude?.hot; hot?.snapshot?.(() => ({ S: { ...S }, eq: mio, G, PL, enPL: puesta === 'plantilla' && modo !== 'juego', p: modo === 'juego' && M && M.fase !== 'fin' ? { m: ctx.m, k: ctx.k, goles: M.goles, flow: M.flow, pts: M.pts, t: M.t, oro: M.oro, segunda: !!M.previo } : null }));
  const listo = d => { if (!window.THREE) return; let ya = false; const f = () => { if (!ya) { ya = true; empezar(d); } }; document.fonts?.load ? (document.fonts.load('20px "Bowlby One"').then(f, f), setTimeout(f, 1800)) : f(); };
  hot?.ready ? hot.ready(listo) : listo(hot?.data);
}
