// Merendola Blindada: partidas en directo. El transporte lo pone la app con merendola.conecta(abre);
// sin él, el modo no aparece. Cada móvil manda en su tanque: el que dispara avisa del golpe y el que lo recibe se lo resta.
'use strict';
const RED = (() => {
  const H = Math.hypot, C = T3.MathUtils.clamp, L = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', RITMO = [0, 0, .125, .16, .22];   // segundos entre envíos según cuántos móviles juegan: el plan gratuito reparte 100 mensajes por segundo
  // El sitio para jugar: con el directo lleno, la partida espera su turno en la cola. m.cola lo cuenta a toda la sala
  const suelta = s => { if (s && s.sitio) { s.sitio(); s.sitio = null; } if (s) { s.turno = false; if (s.m && s.m.cola) s.m.cola = 0; } };
  const azar = (n, l = L) => Array.from(crypto.getRandomValues(new Uint8Array(n)), v => l[v % l.length]).join(''), num = (v, a, b, d = 0) => Number.isFinite(v) ? C(v, a, b) : d;
  const AUSENTE = 20;   // segundos que se espera a quien sale de la app
  // Al recargar la página se guarda quién era y por dónde iba: hay veinte segundos para volver al mismo sitio
  let viejo = null; try { const v = JSON.parse(sessionStorage.getItem('merendola.vuelve')); sessionStorage.removeItem('merendola.vuelve'); if (v && Date.now() - v.t < AUSENTE * 1000 && /^[A-Z0-9]{5}$/.test(v.cod) && /^[A-Z0-9]{12}$/.test(v.yo)) viejo = v; } catch { /* sin memoria de sesión se entra de nuevas */ }
  const r = { abre: null, yo: viejo ? viejo.yo : azar(12), sala: null, aviso: '', aplica: false, u: null };   // u = lo que presta juego.js

  // Lo que se puede jugar en una sala. eq: dos equipos de dos; reto y q: lo que pide cada partida
  const MODO = r.MODO = { duelo: { n: 'Duelo', tam: 2, reto: 'red', q: 3, s: 180 }, equipos: { n: 'Equipos', tam: 4, eq: 1, reto: 'redeq', q: 8, s: 200 }, futbol: { n: 'Fútbol', tam: 4, eq: 1, reto: 'redfut', q: 3, s: 180 }, salsas: { n: 'Salsas', tam: 4, eq: 1, reto: 'redsal', q: 1e9, s: 80 }, torneo: { n: 'Torneo', tam: 4, reto: 'red', q: 3, s: 180 } };

  // ---------- Sala ----------
  const S = () => r.sala, pinta = () => r.u.pinta();
  const manda = o => S() && S().canal && S().canal.manda({ ...o, de: r.yo });
  const idx = (s = S()) => s.m ? s.m.jug.findIndex(j => j.id === r.yo) : -1, soy = () => !!S() && S().host;
  const buena = m => m && typeof m.modo === 'string' && Object.hasOwn(MODO, m.modo) && MODO[m.modo].tam === m.tam && [1, 2, 3].includes(m.par) && (!MODO[m.modo].eq || m.fase === 'sala' || Array.isArray(m.eq) && m.eq.length === 2 && m.jug.length === 4 && [...m.eq.flat()].sort().join('') === '0123' && m.eq.every(l => l.length === 2)) && ['sala', 'juego', 'fin'].includes(m.fase) && r.u.sitios.includes(m.sitio) && Array.isArray(m.jug) && m.jug.length <= 4 && m.jug.every(j => j && typeof j.id === 'string' && j.id.length < 20 && r.u.ficha(j.f)) && Array.isArray(m.cr) && Array.isArray(m.g) && m.cr.length <= 2 && m.cr.every(c => Array.isArray(c) && c.length === 2 && c.every(i => m.jug[i])) && m.g.length === m.cr.length && m.g.every((g, i) => g === null || m.cr[i].includes(g)) && Number.isInteger(m.n) && (m.q === undefined || Array.isArray(m.q) && m.q.length <= 4 && m.q.every(i => typeof i === 'string')) && (m.fase === 'sala' || m.cr.length > 0);
  function entra(cod, host, modo, paciencia = 8000) {
    r.deja(); const s = r.sala = { cod, host, m: null, t0: Date.now(), visto: {}, n: -1, paciencia, estado: 'Conectando…', oye: Date.now() };
    if (host) s.m = { tam: MODO[modo].tam, modo, par: 3, fase: 'sala', sitio: 'picnic', jug: [{ id: r.yo, f: r.u.mia() }], cr: [], g: [], r: 0, n: 0 };
    s.canal = r.abre('merendola-' + cod, o => { if (r.sala === s) llega(o); }, ok => { if (r.sala !== s) return; if (!ok) { s.estado = 'Sin conexión. Reintentando…'; } else { s.lista = true; s.t0 = Date.now(); s.estado = host ? '' : paciencia > 8000 ? 'Entrando en la sala de tu amigo…' : 'Buscando la sala…'; late(); if (s.vuelve && s.host) juega(); } pinta(); });
    s.reloj = setInterval(late, 2000); pinta();
  }
  // Latido: el anfitrión reparte la mesa y los demás dicen que siguen ahí
  function late() {
    const s = S(); if (!s || !s.lista || s.muerta) return; const a = Date.now(); pide();
    if (s.host) {
      const m = s.m; if (m.fase === 'sala') { const l = m.jug.filter(j => j.id === r.yo || a - (s.visto[j.id] || 0) < 9000); if (l.length !== m.jug.length) { m.jug = l; if (l.length < 2) suelta(s); pinta(); } }
      if (m.fase === 'fin') { const j = m.jug.find(j => !j.bot && j.id !== r.yo && !(m.ido || []).includes(j.id) && a - (s.visto[j.id] || 0) > 9000); if (j) return sinEse(j.id); }
      if (m.fase === 'juego' && a - s.ini > 260000) m.g.forEach((g, i) => { if (g === null) gana(i, m.cr[i][Math.random() * 2 | 0]); });
      manda({ a: 'mesa', m });
    } else {
      manda({ a: 'hola', f: r.u.mia() }); if (!s.m && s.paciencia > 8000 && a - s.t0 > 5000 && s.estado.startsWith('Entrando')) { s.estado = 'Tu amigo ha salido un momento del juego. En cuanto vuelva, entras solo.'; pinta(); } if (!s.m && a - s.t0 > s.paciencia) { r.deja(); r.aviso = 'No encuentro la sala ' + s.cod + '. Mira que el código esté bien y que siga abierta.'; pinta(); }
      // En la sala, quien invita puede estar en otra aplicación mandando el enlace: su móvil duerme la página y no por eso se ha ido
      else if (s.m && a - s.oye > (s.m.fase === 'sala' ? 180000 : 12000) && !r.u.jugando()) { r.deja(); r.aviso = 'Quien creó la sala se ha ido.'; pinta(); }
    }
  }
  function llega(o) {
    const s = S(); if (!o || typeof o !== 'object' || typeof o.de !== 'string' || o.de.length > 20 || o.de === r.yo) return;
    if (s.host) {
      const m = s.m, j = m.jug.findIndex(p => p.id === o.de); if (s.fueraDe && s.fueraDe.has(o.de)) { if (o.a === 'hola') manda({ a: 'echa', a_: o.de }); return; } s.visto[o.de] = Date.now(); if (o.a !== 'adios' && m.ido && m.ido.includes(o.de)) m.ido = m.ido.filter(k => k !== o.de);
      if (o.a === 'hola' && m.fase === 'sala' && r.u.ficha(o.f)) { if (j >= 0) { if (m.jug[j].f === o.f) return; m.jug[j].f = o.f; } else if (m.jug.length < m.tam) m.jug.push({ id: o.de, f: o.f }); else return manda({ a: 'llena', a_: o.de }); s.estado = ''; pinta(); late(); }
      if (o.a === 'adios' && j >= 0 && m.fase === 'sala') { m.jug.splice(j, 1); if (m.jug.length < 2) suelta(s); pinta(); late(); }
      if (o.a === 'adios' && j >= 0 && m.fase === 'fin') sinEse(o.de);
      if (o.a === 'otra' && o.n === m.n && j >= 0) quiere(o.de);
      if (o.a === 'gana' && m.fase === 'juego' && o.n === m.n && m.cr[o.i] && (m.eq ? j >= 0 : m.cr[o.i].includes(j)) && m.cr[o.i].includes(o.w)) gana(o.i, o.w);
      return;
    }
    if (o.a === 'llena' && o.a_ === r.yo) { r.deja(); r.aviso = 'Esa sala ya está completa.'; return pinta(); }
    if (o.a === 'echa' && o.a_ === r.yo && (!s.jefe || s.jefe === o.de)) { if (r.u.jugando()) return; r.deja(); r.aviso = 'Quien creó la sala te ha sacado.'; return pinta(); }
    if (o.a === 'cierra' && s.jefe === o.de) { if (r.u.jugando()) { s.muerta = true; return; } r.deja(); r.aviso = 'Quien creó la sala la ha cerrado.'; pinta(); return; }
    if (o.a === 'mesa' && buena(o.m) && (!s.jefe || s.jefe === o.de) && o.m.jug[0].id !== r.yo) {
      if (!o.m.jug.some(p => p.id === r.yo)) { if (o.m.fase !== 'sala') { if (!s.m) { r.deja(); r.aviso = 'En esa sala ya están jugando. Espera a que acaben.'; pinta(); } } return; }
      s.jefe = o.de; s.oye = Date.now(); const antes = JSON.stringify(s.m); s.m = o.m; if (antes !== JSON.stringify(o.m)) { s.estado = ''; juega(); }
    }
  }
  // ---------- Cruces ----------
  function lanza(cr) { const s = S(), m = s.m; m.q = []; m.ido = []; m.cr = cr; m.g = cr.map(() => null); m.n++; m.fase = 'juego'; s.ini = Date.now(); cr.forEach((c, i) => { if (!m.eq && c.every(j => m.jug[j].bot)) m.g[i] = c[Math.random() * 2 | 0]; }); late(); juega(); }
  function gana(i, w) {
    const s = S(), m = s.m; if (m.g[i] !== null) return; m.g[i] = w;
    if (m.g.every(g => g !== null)) { if (m.g.length > 1) { const n = m.n; setTimeout(() => { if (r.sala === s && m.n === n) { m.r = 1; lanza([[...m.g]]); } }, 6000); } else { m.fase = 'fin'; suelta(s); } }
    late(); if (!r.u.jugando()) pinta();
  }
  // Si me toca partida en esta ronda, empieza
  function juega() {
    const s = S(), m = s.m, yo = idx(), D = MODO[m.modo], i = m.eq ? 0 : m.cr.findIndex(c => c.includes(yo)); if (m.fase !== 'juego' || i < 0 || m.g[i] !== null || s.n === m.n) { if (!r.u.jugando()) pinta(); return; }
    const lados = m.eq || m.cr[i].map(j => [j]), lado = lados.findIndex(l => l.includes(yo)), o = { sitio: m.sitio, tipo: 'red', q: D.q, s: D.s, lv: 'normal' }; s.n = m.n; s.i = i; s.c = m.eq ? [0, 1] : m.cr[i]; s.lado = lado; s.partida = null;
    if (!m.eq && m.jug[s.c[1 - lado]].bot) return r.u.empieza('duelo', { ...o, s: 170, rival: r.u.quien(m, s.c[1 - lado]) });
    // jefe: el móvil que decide el resultado, mueve a los de la máquina y manda el balón y el reloj
    const jefe = m.jug[m.eq ? 0 : m.cr[i][0]].id, gente = []; lados.forEach((l, k) => l.forEach((j, slot) => { const q = m.jug[j], due = q.bot ? jefe : q.id; gente.push({ ...r.u.quien(m, j), n: j, slot, due, yo: j === yo, red: due !== r.yo, team: k === lado ? 0 : 1 }); }));
    const v = s.vuelve && s.vuelve.n === m.n && s.vuelve.i === i ? s.vuelve : null; const P = s.partida = { vuelve: v, reto: D.reto, pend: [], ng: 0, ok: [], cola: [], ent: [], seq: 0, lado, jefe, esp: lado ? -1 : 1, otros: Object.create(null), nh: 0 }; if (v) { P.seq = v.seq + 1000; P.ng = v.ng + 1000; } for (const q of gente) if (!m.jug[q.n].bot) { P.nh++; if (q.red) P.otros[q.due] = { ult: Date.now(), hay: false, vis: 0, n: q.p.n, ya: new Set(), cupo: {} }; }
    P.canal = r.abre('merendola-' + s.cod + '-' + m.n + '-' + i, k => { const q = k && typeof k.de === 'string' && P.otros[k.de]; if (q && P.ent.length < 200) { P.ent.push(k); q.ult = Date.now(); q.hay = true; } }, () => {});
    r.u.empieza(D.reto, { ...o, gente, ...(m.eq ? { vs: '' } : r.u.rival(m, s.c[1 - lado])) });
  }
  r.crea = modo => entra(azar(5), true, modo);
  r.une = (c, invitado) => { c = String(c).toUpperCase().replace(/[^A-Z0-9]/g, ''); if (c.length !== 5) { r.aviso = 'El código tiene 5 letras o números.'; return pinta(); } r.aviso = ''; entra(c, false, '', invitado ? 180000 : 8000); };
  r.arranca = () => {
    const s = S(), m = s.m; if (!soy() || m.jug.length < 2 || m.fase === 'juego') return;
    if (r.turno && !s.turno) { if (!s.sitio) s.sitio = r.turno(m.tam, c => { if (r.sala !== s || m.fase === 'juego') return; s.turno = !c; if (m.cola !== c) { m.cola = c; late(); pinta(); } if (!c) { if (m.jug.length < 2) { suelta(s); pinta(); } else r.arranca(); } }); return; }
    m.cola = 0; if (m.tam === 4) { const b = r.u.bots(4 - m.jug.length); b.forEach((f, i) => m.jug.push({ id: 'bot' + i, f, bot: 1 })); } m.r = 0; const o = m.jug.map((_, i) => i).sort(() => Math.random() - .5); m.eq = MODO[m.modo].eq ? [[0, m.par], [1, 2, 3].filter(i => i !== m.par)] : null; lanza(m.tam === 4 && !m.eq ? [o.slice(0, 2), o.slice(2)] : [[0, 1]]); };
  // Revancha: cada cual la pide desde su móvil y, cuando la quieren todos, empieza sola
  const quiere = id => { const s = S(), m = s.m; if (m.fase !== 'fin') return; m.q = m.q || []; if (!m.q.includes(id)) m.q.push(id); if (listos(m)) { r.otra(); r.arranca(); } else { late(); if (!r.u.jugando()) pinta(); } };
  const listos = m => m.jug.every(j => j.bot || (m.ido || []).includes(j.id) || m.q.includes(j.id));
  // Alguien se va con la partida acabada: los demás no se quedan esperando su sí
  const sinEse = id => { const s = S(), m = s.m; if ((m.ido || []).includes(id)) return; m.ido = [...(m.ido || []), id]; const n = r.u.rival(m, m.jug.findIndex(j => j.id === id)).vs, solo = m.jug.every(j => j.bot || j.id === r.yo || m.ido.includes(j.id)); if (solo) { r.otra(); s.estado = n + ' se ha ido. Puedes invitar a otra persona.'; late(); if (!r.u.jugando()) pinta(); } else if ((m.q || []).length && listos(m)) { r.otra(); r.arranca(); } else { late(); if (!r.u.jugando()) pinta(); } };
  const pide = () => { const s = S(); if (!s || !s.m || s.quiero === undefined) return; if (s.quiero !== s.m.n) { s.quiero = undefined; return; } if (s.m.fase !== 'fin' || (s.m.q || []).includes(r.yo)) return; if (s.host) quiere(r.yo); else manda({ a: 'otra', n: s.m.n }); };
  r.quiere = () => { const s = S(); if (!s || !s.m) return; s.quiero = s.m.n; pide(); pinta(); };
  r.nocola = () => { suelta(S()); late(); pinta(); };
  r.otra = () => { const m = S().m; if (!soy()) return; m.fase = 'sala'; m.jug = m.jug.filter(j => !j.bot && !(m.ido || []).includes(j.id)); m.ido = []; m.cr = []; m.g = []; m.eq = null; late(); pinta(); };
  r.pon = k => { if (soy()) { S().m.sitio = k; late(); pinta(); } };
  r.modo = k => { const m = soy() && S().m; if (m && m.fase === 'sala' && !m.cola && MODO[k].tam === m.tam) { m.modo = k; late(); pinta(); } };
  // Quien creó la sala puede echar a alguien: no vuelve a entrar en esta sala
  r.echa = id => { const s = S(); if (!soy() || id === r.yo || s.m.fase !== 'sala') return; const j = s.m.jug.findIndex(p => p.id === id); if (j < 0) return; (s.fueraDe ||= new Set()).add(id); s.m.jug.splice(j, 1); manda({ a: 'echa', a_: id }); if (s.m.jug.length < 2) suelta(s); late(); pinta(); };
  r.cambia = () => { const s = S(); if (!s || !s.m || s.m.fase !== 'sala') return; if (s.host) s.m.jug[0].f = r.u.mia(); late(); pinta(); };
  r.pareja = () => { const m = soy() && S().m; if (m && m.fase === 'sala') { m.par = m.par % 3 + 1; late(); pinta(); } };
  r.deja = () => { const s = r.sala; if (!s) return; manda({ a: s.host ? 'cierra' : 'adios' }); corta(s); clearInterval(s.reloj); suelta(s); const c = s.canal; r.sala = null; if (c) setTimeout(() => c.cierra(), 400); };
  const corta = s => { const P = s.partida; s.partida = null; if (P) setTimeout(() => P.canal.cierra(), 4000); };
  // Fin de mi partida: lo cuento a la sala
  r.acaba = ok => { const s = S(); if (!s || s.i === undefined) return; const w = s.c[ok ? s.lado : 1 - s.lado]; corta(s); if (s.host) gana(s.i, w); else { const o = { a: 'gana', n: s.n, i: s.i, w }; let n = 0; const di = () => { if (r.sala !== s || !s.m || s.m.n !== o.n || s.m.g[o.i] !== null || n++ > 8) return; manda(o); setTimeout(di, 1200); }; di(); } s.i = undefined; };
  r.abandona = () => { const s = S(), P = s && s.partida; if (P) P.canal.manda({ de: r.yo, ido: 1 }); r.acaba(false); };
  // Vuelve a la sala, y a la partida si seguía, tras recargar la página
  r.vuelve = cod => { const v = viejo; if (!v || !r.abre || cod && cod !== v.cod) return false; viejo = null; if (Date.now() - v.t > AUSENTE * 1000 || v.host && !buena(v.m)) return false; entra(v.cod, !!v.host, 'duelo'); const s = S(); s.vuelve = v; if (!v.enJuego) s.n = v.n; if (v.host) { s.m = v.m; s.ini = Date.now(); for (const j of v.m.jug) s.visto[j.id] = Date.now(); } return true; };
  addEventListener('pagehide', () => {
    const s = S(), p = s && s.partida, g = p && p.g; if (!s) return;
    // El suelo pintado solo lo sabe entero quien lleva la partida de salsas: ahí no hay vuelta
    if (s.m && s.m.fase !== 'sala' && !(p && (!g || p.reto === 'redsal' && p.jefe === r.yo))) try { sessionStorage.setItem('merendola.vuelve', JSON.stringify({ t: Date.now(), yo: r.yo, cod: s.cod, host: s.host, m: s.host ? s.m : 0, n: s.n, i: s.i, enJuego: !!p, ...(p ? { seq: p.seq, ng: p.ng, T: g.T, go: g.go, mu: g.tanks.map(t => [t.n, t.deaths]) } : {}) })); return; } catch { /* sin memoria, se despide como siempre */ }
    if (p) r.abandona(); r.deja();
  });
  addEventListener('pageshow', e => { if (e.persisted) try { sessionStorage.removeItem('merendola.vuelve'); } catch { /* nada que borrar */ } });

  // ---------- Partida ----------
  // Cada móvil se ve abajo y de azul: quien juega en el lado 1 gira el mapa media vuelta (esp = -1) al mandar y al recibir
  const P = () => S() && S().partida, R2 = v => Math.round(v * 100) / 100, enc = e => { const p = P(); if (p && p.cola.length < 60) p.cola.push(e); }, giro = p => p.esp < 0 ? PI : 0;
  r.golpe = (t, by, n) => { const p = P(); if (!p) return; if (p.pend.length < 40) p.pend.push({ e: ['g', t.n, by.n, Math.round(n), ++p.ng], t: Date.now(), de: t.o.due }); }; r.tiro = (t, p, beat, mega) => { const q = P(); if (q) enc(['d', t.n, R2(p.x * q.esp), R2(p.y), R2(p.z * q.esp), beat ? 1 : 0, mega ? 1 : 0]); }; r.especial = t => enc(['e', t.n]);
  function envia(g, extra) {
    const p = P(), R = RETOS[g.mis.k]; if (!p) return; const ya = Date.now(); p.pend = p.pend.filter(x => ya - x.t < 5000 && !(p.otros[x.de] && p.otros[x.de].fuera)); const o = { de: r.yo, q: ++p.seq, ...(p.ok.length ? { c: p.ok.splice(0, 60) } : {}), l: g.tanks.filter(t => !t.o.red).map(t => [t.n, R2(t.x * p.esp), R2(t.z * p.esp), R2(t.yaw + giro(p)), R2(t.tyaw + giro(p)), R2(t.v), Math.ceil(t.hp), t.deaths, t.dead ? 1 : 0, R2(Math.max(t.sh, t.inv)), t.mato ?? -1]), e: p.cola.concat(p.pend.map(x => x.e)), ...extra };
    if (p.jefe === r.yo) { o.T = R2(g.T); if (R.manda) R.manda(g, o, p); } p.canal.manda(o); p.cola = [];
  }
  const gano = (g, z, p) => { g.cerrada = true; g.fin(z === p.lado, z === p.lado ? '' : g.mis.vs ? 'Esta vez el duelo es suyo.' : 'Esta vez gana el otro equipo.'); };
  const falla = (g, z) => { const p = P(); if (!p || g.cerrada) return; for (const ms of [0, 250, 600, 1500, 3000]) setTimeout(() => p.canal.manda({ de: r.yo, z }), ms); envia(g); gano(g, z, p); };
  // Alguien se va o deja de responder: sus tanques salen del mapa
  function fuera(g, p, id) {
    const o = p.otros[id]; if (o.fuera) return; o.fuera = true; for (const t of g.tanks) if (t.o.due === id) { t.ido = true; t.dead = 1e9; t.m.g.visible = false; } g.feed(o.n + ' se ha ido');
    if (g.tanks.every(t => !t.team || t.ido)) falla(g, p.lado); else if (id === p.jefe) { g.cerrada = true; g.mis.nulo = true; g.fin(false, 'Se ha ido quien llevaba la partida, así que no gana nadie.'); }
  }
  // El resultado se cree si lo canta quien lleva la partida, si quien habla se da por perdido o si aquí el marcador ya lo dice
  function creible(g, p, k) { if (k.de === p.jefe || k.z === p.lado) return true; const [a, b] = RETOS[g.mis.k].tantos(g); return b > a && (b >= g.mis.q || g.T > g.mis.s - 2); }
  // Tope de daño por tanque: 150 por segundo, con algo de margen para un especial
  function cupo(o, n, d) { const a = Date.now(), c = o.cupo[n] ||= { v: 170, t: a }; c.v = Math.min(170, c.v + (a - c.t) * .15); c.t = a; const x = Math.min(d, c.v); c.v -= x; return x; }
  function aplica(g, p, k) {
    const o = p.otros[k.de]; if (o.fuera) return; if (k.z === 0 || k.z === 1) { if (creible(g, p, k)) gano(g, k.z, p); return; } if (k.ido) return fuera(g, p, k.de); const lista = v => Array.isArray(v) ? v : []; for (const c of lista(k.c).slice(0, 60)) if (Array.isArray(c) && c[0] === r.yo) p.pend = p.pend.filter(x => !(x.e[4] === c[1] && x.de === k.de)); if (!(k.q > o.vis)) return; o.vis = k.q; const es = k.de === p.jefe, de = n => g.tanks.find(t => t.n === n && t.o.due === k.de);
    if (es && Number.isFinite(k.T)) { const d = k.T - g.T; g.T += Math.abs(d) > 1 ? d : d * .15; }
    for (const a of lista(k.l).slice(0, 4)) {
      const u = Array.isArray(a) && de(a[0]); if (!u) continue; const [, x, z, y, t, v, h, c, m, s, w] = a; u.red = { x: num(x, -46, 46) * p.esp, z: num(z, -46, 46) * p.esp, y: num(y, -99, 99) + giro(p), t: num(t, -99, 99) + giro(p), v: num(v, -40, 40), en: g.now };
      const n = num(c, 0, 99); if (n > u.deaths) { const by = g.tanks.find(q => q.n === w && q.team !== u.team) || null; if (!u.dead) { u.inv = u.sh = 0; u.boom(by); } u.deaths = n; }
      if (u.dead && !m) { u.dead = 0; u.spawn(); Object.assign(u, { x: u.red.x, z: u.red.z, yaw: u.red.y, tyaw: u.red.t }); } if (!u.dead) { u.hp = num(h, 1, 400, 1); u.d.hp = Math.max(u.d.hp, u.hp); u.sh = 0; u.inv = num(s, 0, 5); }
    }
    for (const e of lista(k.e).slice(0, 60)) {
      if (!Array.isArray(e)) continue; const u = de(e[1]);
      if (e[0] === 'd' && u && u.red && !u.dead) { u.cool = u.dance = 0; u.mega = !!e[6]; u.tyaw = u.red.t; u.shoot({ x: num(e[2], -99, 99) * p.esp, y: num(e[3], -20, 60), z: num(e[4], -99, 99) * p.esp }, !!e[5]); }
      if (e[0] === 'e' && u && !u.dead) { u.acd = 0; u.special(); }
      if (e[0] === 'g') { if (Number.isInteger(e[4])) { p.ok.push([k.de, e[4]]); if (o.ya.has(e[4])) continue; o.ya.add(e[4]); } const t = g.tanks.find(t => t.n === e[1] && !t.o.red), by = de(e[2]); if (t && by && by.team !== t.team) { r.aplica = true; const d = cupo(o, by.n, num(e[3], 1, 95, 1)); if (d >= 1) t.damage(d, by, 0, ''); r.aplica = false; } }
    }
    const R = RETOS[g.mis.k]; if (es && R.llega) R.llega(g, k, p);
  }
  const base = {
    foes: 0, pals: 0, tres: 'vidas', val: () => 0, tantos: g => [1, 0].map(k => g.tanks.reduce((a, t) => a + (t.team === k ? t.deaths : 0), 0)), hud(g) { const [a, b] = this.tantos(g), q = g.mis.q; return [a, q, a, b, q, b]; },
    salida: (g, t) => { const q = { x: g.mis.vs ? g.rnd(12, -12) : (t.slot ? 10 : -10) + g.rnd(3, -3), z: t.team ? 30 : -30, yaw: t.team ? PI : 0 }; g.pushOut(q, 3); return q; },
    ini(g) { const p = P(), v = p && p.vuelve; g.reloj = g.mis.s; g.env = 0; g.T = v ? num(v.T, 0, 999) + (Date.now() - v.t) / 1000 : 0; g.esp = p ? p.esp : 1; if (p) p.g = g; if (v && Array.isArray(v.mu)) for (const [n, d] of v.mu) { const t = g.tanks.find(t => t.n === n); if (t) t.deaths = num(d, 0, 99); } }, juego() {},
    paso(g, dt) {
      const p = P(), s = S(); if (!p) return g.fin(false, 'Se ha cortado la sala.');
      // Este móvil ha estado parado (otra app, pantalla apagada). La sala manda: si ya hay resultado, vale ese; si no, quien ha faltado soy yo y no los demás
      const ya = Date.now(), hueco = (ya - (p.reloj || ya)) / 1000, dicho = s.m && s.m.n === s.n && s.m.g[s.i]; p.reloj = ya;
      if (Number.isInteger(dicho)) return gano(g, dicho === s.c[s.lado] ? p.lado : 1 - p.lado, p);
      if (hueco > 2) { for (const id in p.otros) p.otros[id].ult = ya; if (hueco > AUSENTE) { g.cerrada = true; return g.fin(false, 'Has estado fuera demasiado tiempo.'); } }
      g.T += dt; for (const k of p.ent.splice(0)) { aplica(g, p, k); if (g.cerrada) return; }
      this.juego(g, dt, p); if ((g.env -= dt) <= 0) { g.env = RITMO[p.nh] || .22; envia(g); }
      let espera = ''; for (const id in p.otros) { const o = p.otros[id]; if (o.fuera) continue; const calla = (Date.now() - o.ult) / 1000; if (calla > AUSENTE) { fuera(g, p, id); if (g.cerrada) return; } else if (calla > 2.5) { espera = o.n; for (const t of g.tanks) if (t.o.due === id) t.sh = Math.max(t.sh, .3); } if (!o.hay) g.me.inv = 1; }
      if (espera && (g.av || 0) < g.now) { g.av = g.now + 2; g.say('Esperando a ' + espera + '…', 1.5); }
      const [a, b] = this.tantos(g), tarde = g.T > g.mis.s; if (tarde && a === b && !g.oro) { g.oro = true; g.say('¡Empate! Gana el próximo tanto', 2.4); }
      if (Math.max(a, b) >= g.mis.q || tarde && a !== b) { g.ci = (g.ci || 0) + dt; if (g.ci > (p.jefe === r.yo ? .6 : 4)) falla(g, a > b ? p.lado : a < b ? 1 - p.lado : 0); }
    }
  };
  RETOS.red = { ...base, n: 'Duelo en directo', meta: q => `Gana el duelo: ${q} derribos`, grito: '¡En guardia!' };
  RETOS.redeq = { ...base, n: 'Equipos en directo', meta: q => `Sumad ${q} derribos antes que ellos`, grito: '¡Juntos!' };
  // Fútbol: todos calculan el balón para verlo al momento y el jefe corrige y canta los goles
  RETOS.redfut = {
    ...base, n: 'Fútbol en directo', plan: 'campo', sinDano: true, meta: q => `Meted ${q} goles antes que ellos`, grito: '¡Pitido inicial!', tantos: g => g.go, salida: (g, t) => ({ x: t.slot ? 9 : -9, z: t.team ? 20 : -20, yaw: t.team ? PI : 0 }), ir: (g, t) => RETOS.futbol.ir(g, t),
    ini(g) { base.ini(g); g.sigue = P().jefe !== r.yo; RETOS.futbol.ini(g); const v = P().vuelve; if (v && Array.isArray(v.go)) g.go = v.go.map(n => num(n, 0, 9)); }, juego(g, dt) { RETOS.futbol.paso(g, dt); },
    manda(g, o, p) { const b = g.b; o.b = [b.x * p.esp, b.z * p.esp, b.y, b.vx * p.esp, b.vz * p.esp, b.vy].map(R2).concat(p.lado ? [g.go[1], g.go[0]] : g.go); },
    llega(g, k, p) {
      if (!Array.isArray(k.b)) return; const b = g.b, [x, z, y, vx, vz, vy, g0, g1] = k.b, go = [num(g0, 0, 9), num(g1, 0, 9)]; if (p.lado) go.reverse(); for (const eq of [0, 1]) if (go[eq] > g.go[eq]) { g.go[eq] = go[eq] - 1; RETOS.futbol.gol(g, eq); }
      if (g.pausa > 0 || g.now - (g.me.toco || -9) < .35) return; const X = num(x, -46, 46) * p.esp, Z = num(z, -46, 46) * p.esp, f = H(X - b.x, Z - b.z) > 9 ? 1 : .35; b.x += (X - b.x) * f; b.z += (Z - b.z) * f; b.y += (num(y, 0, 30, 2.2) - b.y) * f; b.vx = num(vx, -40, 40) * p.esp; b.vz = num(vz, -40, 40) * p.esp; b.vy = num(vy, -40, 40);
    }
  };
  // Salsas: cada móvil pinta su suelo y el marcador bueno es el del jefe
  RETOS.redsal = {
    ...base, n: 'Salsas en directo', meta: () => 'Acabad con más suelo pintado que ellos', grito: '¡A manchar!', tantos: g => g.pc, ini(g) { base.ini(g); RETOS.pintar.ini(g); }, juego(g, dt) { RETOS.pintar.paso(g, dt); }, impacto: RETOS.pintar.impacto, caida: RETOS.pintar.caida, ir: RETOS.pintar.ir, hud: RETOS.pintar.hud,
    manda(g, o, p) { o.pc = p.lado ? [g.pc[1], g.pc[0]] : [...g.pc]; }, llega(g, k, p) { if (!Array.isArray(k.pc)) return; const c = [num(k.pc[0], 0, 2116), num(k.pc[1], 0, 2116)]; if (p.lado) c.reverse(); g.pc = c; }
  };
  // El tanque de otro: sigue lo último que ha dicho su móvil
  RETOS.cerebros.red = (g, t, dt) => { const k = t.red; if (!k) return; const e = C(g.now - k.en, 0, .35), x = k.x + Math.sin(k.y) * k.v * e, z = k.z + Math.cos(k.y) * k.v * e, f = 1 - Math.exp(-12 * dt), w = a => Math.atan2(Math.sin(a), Math.cos(a)); if (H(x - t.x, z - t.z) > 9) { t.x = x; t.z = z; } t.x += (x - t.x) * f; t.z += (z - t.z) * f; t.yaw += w(k.y - t.yaw) * f; t.tyaw += w(k.t - t.tyaw) * f; t.v += (k.v - t.v) * f; };
  for (const k of ['red', 'redeq', 'redfut', 'redsal']) META[k] = RETOS[k].meta;
  return r;
})();
