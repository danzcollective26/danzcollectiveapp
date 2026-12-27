// Merendola Blindada: partidas en directo. El transporte lo pone la app con merendola.conecta(abre);
// sin él, el modo no aparece. Cada móvil manda en su tanque: el que dispara avisa del golpe y el que lo recibe se lo resta.
'use strict';
const RED = (() => {
  const H = Math.hypot, C = T3.MathUtils.clamp, L = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', RITMO = .125;
  const azar = (n, l = L) => Array.from(crypto.getRandomValues(new Uint8Array(n)), v => l[v % l.length]).join(''), num = (v, a, b, d = 0) => Number.isFinite(v) ? C(v, a, b) : d;
  const r = { abre: null, yo: azar(12), sala: null, aviso: '', aplica: false, u: null };   // u = lo que presta juego.js

  // ---------- Sala ----------
  const S = () => r.sala, pinta = () => r.u.pinta();
  const manda = o => S() && S().canal && S().canal.manda({ ...o, de: r.yo });
  const idx = (s = S()) => s.m ? s.m.jug.findIndex(j => j.id === r.yo) : -1, soy = () => !!S() && S().host;
  const buena = m => m && [2, 4].includes(m.tam) && ['sala', 'juego', 'fin'].includes(m.fase) && r.u.sitios.includes(m.sitio) && Array.isArray(m.jug) && m.jug.length <= 4 && m.jug.every(j => j && typeof j.id === 'string' && j.id.length < 20 && r.u.ficha(j.f)) && Array.isArray(m.cr) && Array.isArray(m.g) && m.cr.length <= 2 && m.cr.every(c => Array.isArray(c) && c.length === 2 && c.every(i => m.jug[i])) && m.g.length === m.cr.length && m.g.every((g, i) => g === null || m.cr[i].includes(g)) && Number.isInteger(m.n) && (m.fase === 'sala' || m.cr.length > 0);
  function entra(cod, host, tam) {
    r.deja(); const s = r.sala = { cod, host, m: null, t0: Date.now(), visto: {}, n: -1, estado: 'Conectando…', oye: Date.now() };
    if (host) s.m = { tam, fase: 'sala', sitio: 'picnic', jug: [{ id: r.yo, f: r.u.mia() }], cr: [], g: [], r: 0, n: 0 };
    s.canal = r.abre('merendola-' + cod, o => { if (r.sala === s) llega(o); }, ok => { if (r.sala !== s) return; if (!ok) { s.estado = 'Sin conexión. Reintentando…'; } else { s.lista = true; s.t0 = Date.now(); s.estado = host ? '' : 'Buscando la sala…'; late(); } pinta(); });
    s.reloj = setInterval(late, 2000); pinta();
  }
  // Latido: el anfitrión reparte la mesa y los demás dicen que siguen ahí
  function late() {
    const s = S(); if (!s || !s.lista) return; const a = Date.now();
    if (s.host) {
      const m = s.m; if (m.fase === 'sala') { const l = m.jug.filter(j => j.id === r.yo || a - (s.visto[j.id] || 0) < 9000); if (l.length !== m.jug.length) { m.jug = l; pinta(); } }
      if (m.fase === 'juego' && a - s.ini > 260000) m.g.forEach((g, i) => { if (g === null) gana(i, m.cr[i][Math.random() * 2 | 0]); });
      manda({ a: 'mesa', m });
    } else {
      manda({ a: 'hola', f: r.u.mia() }); if (!s.m && a - s.t0 > 8000) { r.deja(); r.aviso = 'No encuentro la sala ' + s.cod + '. Mira que el código esté bien y que siga abierta.'; pinta(); }
      else if (s.m && a - s.oye > 12000 && !r.u.jugando()) { r.deja(); r.aviso = 'Quien creó la sala se ha ido.'; pinta(); }
    }
  }
  function llega(o) {
    const s = S(); if (!o || typeof o !== 'object' || typeof o.de !== 'string' || o.de.length > 20 || o.de === r.yo) return;
    if (s.host) {
      const m = s.m, j = m.jug.findIndex(p => p.id === o.de); s.visto[o.de] = Date.now();
      if (o.a === 'hola' && m.fase === 'sala' && r.u.ficha(o.f)) { if (j >= 0) { if (m.jug[j].f === o.f) return; m.jug[j].f = o.f; } else if (m.jug.length < m.tam) m.jug.push({ id: o.de, f: o.f }); else return manda({ a: 'llena', a_: o.de }); s.estado = ''; pinta(); late(); }
      if (o.a === 'adios' && j >= 0 && m.fase === 'sala') { m.jug.splice(j, 1); pinta(); late(); }
      if (o.a === 'gana' && m.fase === 'juego' && o.n === m.n && m.cr[o.i] && m.cr[o.i].includes(j) && m.cr[o.i].includes(o.w)) gana(o.i, o.w);
      return;
    }
    if (o.a === 'llena' && o.a_ === r.yo) { r.deja(); r.aviso = 'Esa sala ya está completa.'; return pinta(); }
    if (o.a === 'cierra' && s.jefe === o.de) { r.deja(); r.aviso = 'Quien creó la sala la ha cerrado.'; if (!r.u.jugando()) pinta(); return; }
    if (o.a === 'mesa' && buena(o.m) && (!s.jefe || s.jefe === o.de) && o.m.jug[0].id !== r.yo) {
      if (!o.m.jug.some(p => p.id === r.yo)) { if (o.m.fase !== 'sala') { if (!s.m) { r.deja(); r.aviso = 'En esa sala ya están jugando. Espera a que acaben.'; pinta(); } } return; }
      s.jefe = o.de; s.oye = Date.now(); const antes = JSON.stringify(s.m); s.m = o.m; if (antes !== JSON.stringify(o.m)) { s.estado = ''; juega(); }
    }
  }
  // ---------- Cruces ----------
  function lanza(cr) { const s = S(), m = s.m; m.cr = cr; m.g = cr.map(() => null); m.n++; m.fase = 'juego'; s.ini = Date.now(); cr.forEach((c, i) => { if (c.every(j => m.jug[j].bot)) m.g[i] = c[Math.random() * 2 | 0]; }); late(); juega(); }
  function gana(i, w) {
    const s = S(), m = s.m; if (m.g[i] !== null) return; m.g[i] = w;
    if (m.g.every(g => g !== null)) { if (m.g.length > 1) { const n = m.n; setTimeout(() => { if (r.sala === s && m.n === n) { m.r = 1; lanza([[...m.g]]); } }, 6000); } else m.fase = 'fin'; }
    late(); if (!r.u.jugando()) pinta();
  }
  // Si me toca partida en esta ronda, empieza
  function juega() {
    const s = S(), m = s.m, yo = idx(), i = m.cr.findIndex(c => c.includes(yo)); if (m.fase !== 'juego' || i < 0 || m.g[i] !== null || s.n === m.n) { if (!r.u.jugando()) pinta(); return; }
    s.n = m.n; const c = m.cr[i], lado = c.indexOf(yo), otro = m.jug[c[1 - lado]]; s.i = i; s.c = c; s.lado = lado; s.partida = null;
    const o = { sitio: m.sitio, rival: r.u.ficha(otro.f), tipo: 'red', q: 3, lv: 'normal' };
    if (otro.bot) return r.u.empieza('duelo', o);
    const P = s.partida = { cola: [], ent: [], ult: Date.now(), hay: false, seq: 0, vis: 0, lado }; P.canal = r.abre('merendola-' + s.cod + '-' + m.n + '-' + i, k => { if (k && k.de === otro.id) { P.ent.push(k); P.ult = Date.now(); P.hay = true; } }, () => {}); r.u.empieza('red', { ...o, s: 180 });
  }
  r.crea = tam => entra(azar(5), true, tam);
  r.une = c => { c = String(c).toUpperCase().replace(/[^A-Z0-9]/g, ''); if (c.length !== 5) { r.aviso = 'El código tiene 5 letras o números.'; return pinta(); } r.aviso = ''; entra(c, false); };
  r.arranca = () => { const m = S().m; if (!soy() || m.jug.length < 2 && m.tam === 2 || m.fase === 'juego') return; if (m.tam === 4) { const b = r.u.bots(4 - m.jug.length); b.forEach((f, i) => m.jug.push({ id: 'bot' + i, f, bot: 1 })); } m.r = 0; const o = m.jug.map((_, i) => i).sort(() => Math.random() - .5); lanza(m.tam === 4 ? [o.slice(0, 2), o.slice(2)] : [[0, 1]]); };
  r.otra = () => { const m = S().m; if (!soy()) return; m.fase = 'sala'; m.jug = m.jug.filter(j => !j.bot); m.cr = []; m.g = []; late(); pinta(); };
  r.pon = k => { if (soy()) { S().m.sitio = k; late(); pinta(); } };
  r.deja = () => { const s = r.sala; if (!s) return; manda({ a: s.host ? 'cierra' : 'adios' }); corta(s); clearInterval(s.reloj); const c = s.canal; r.sala = null; if (c) setTimeout(() => c.cierra(), 400); };
  const corta = s => { const P = s.partida; s.partida = null; if (P) setTimeout(() => P.canal.cierra(), 1500); };
  // Fin de mi partida: lo cuento a la sala
  r.acaba = ok => { const s = S(); if (!s || s.i === undefined) return; const w = s.c[ok ? s.lado : 1 - s.lado]; corta(s); if (s.host) gana(s.i, w); else { const o = { a: 'gana', n: s.n, i: s.i, w }; manda(o); setTimeout(() => { if (r.sala === s) manda(o); }, 1200); } s.i = undefined; };
  r.abandona = () => { const s = S(), P = s && s.partida; if (P) P.canal.manda({ de: r.yo, z: 1 - P.lado, ido: 1 }); r.acaba(false); };
  addEventListener('pagehide', () => { if (S()) { if (S().partida) r.abandona(); r.deja(); } });

  // ---------- Partida ----------
  const P = () => S() && S().partida, enc = e => { const p = P(); if (p && p.cola.length < 40) p.cola.push(e); }, R2 = v => Math.round(v * 100) / 100;
  r.golpe = n => enc(['g', Math.round(n)]); r.tiro = (p, beat, mega) => enc(['d', R2(p.x), R2(p.y), R2(p.z), beat ? 1 : 0, mega ? 1 : 0]); r.especial = () => enc(['e']);
  const envia = (g, extra) => { const p = P(), m = g.me; if (!p) return; p.canal.manda({ de: r.yo, q: ++p.seq, x: R2(m.x), z_: R2(m.z), y: R2(m.yaw), t: R2(m.tyaw), v: R2(m.v), h: Math.ceil(m.hp), c: m.deaths, m: m.dead ? 1 : 0, s: R2(Math.max(m.sh, m.inv)), e: p.cola, ...extra }); p.cola = []; };
  const falla = (g, w, por) => { const p = P(); if (!p || g.cerrada) return; g.cerrada = true; envia(g, { z: w, ido: por ? 1 : 0 }); g.fin(w === p.lado, w === p.lado ? '' : 'Esta vez el duelo es suyo.'); };
  RETOS.red = {
    n: 'Duelo en directo', meta: q => `Gana el duelo: ${q} derribos`, grito: '¡En guardia!', foes: 1, pals: 0, tres: 'vidas',
    salida: (g, t) => { const p = P(), l = p ? t === g.me || t.human ? p.lado : 1 - p.lado : 0, q = { x: g.rnd(12, -12), z: l ? 30 : -30, yaw: l ? PI : 0 }; g.pushOut(q, 3); return q; },
    ini(g) { g.reloj = g.mis.s; g.pu = g.tanks.find(t => t.o.red); g.env = 0; },
    paso(g, dt) {
      const p = P(), u = g.pu; if (!p) return g.fin(false, 'Se ha cortado la sala.');
      for (const k of p.ent.splice(0)) {
        if (k.z === 0 || k.z === 1) { g.cerrada = true; return g.fin(k.z === p.lado, k.z === p.lado ? '' : 'Esta vez el duelo es suyo.'); }
        if (!(k.q > p.vis)) continue; p.vis = k.q; u.red = { x: num(k.x, -46, 46), z: num(k.z_, -46, 46), y: num(k.y, -99, 99), t: num(k.t, -99, 99), v: num(k.v, -40, 40), en: g.now };
        const c = num(k.c, 0, 9); if (c > u.deaths) { u.inv = u.sh = 0; u.boom(g.me); u.deaths = c; }
        if (u.dead && !k.m) { u.dead = 0; u.spawn(); u.x = u.red.x; u.z = u.red.z; u.yaw = u.red.y; u.tyaw = u.red.t; }
        if (!u.dead) { u.hp = num(k.h, 1, 400, 1); u.d.hp = Math.max(u.d.hp, u.hp); u.sh = 0; u.inv = num(k.s, 0, 5); }
        for (const e of (Array.isArray(k.e) ? k.e : []).slice(0, 40)) { if (!Array.isArray(e)) continue;
          if (e[0] === 'd' && !u.dead) { u.cool = u.dance = 0; u.mega = !!e[5]; u.tyaw = u.red.t; u.shoot({ x: num(e[1], -99, 99), y: num(e[2], -20, 60), z: num(e[3], -99, 99) }, !!e[4]); }
          if (e[0] === 'e' && !u.dead) { u.acd = 0; u.special(); }
          if (e[0] === 'g') { r.aplica = true; g.me.damage(num(e[1], 1, 95, 1), u, 0, ''); r.aplica = false; } }
      }
      g.env -= dt; if (g.env <= 0) { g.env = RITMO; envia(g); }
      const calla = (Date.now() - p.ult) / 1000; if (calla > (p.hay ? 9 : 16)) return falla(g, p.lado, 'ido'); if (calla > 2.5 && (g.av || 0) < g.now) { g.av = g.now + 2; g.say('Esperando a ' + u.p.n + '…', 1.5); }
      if (!p.hay) g.me.inv = 1; const a = g.me.deaths, b = u.deaths, q = g.mis.q, fin = Math.max(a, b) >= q || g.t > g.mis.s && a !== b; if (g.t > g.mis.s && a === b && !g.oro) { g.oro = true; g.say('¡Empate! Gana el próximo derribo', 2.4); }
      if (fin) { g.ci = (g.ci || 0) + dt; if (g.ci > (p.lado ? 3 : .6)) falla(g, a === b ? 0 : a < b ? p.lado : 1 - p.lado); }
    },
    val: () => 0, hud: g => [g.pu.deaths, g.mis.q, g.pu.deaths, g.me.deaths, g.mis.q, g.me.deaths]
  };
  // El tanque del otro: sigue lo último que ha dicho su móvil
  RETOS.cerebros.red = (g, t, dt) => { const k = t.red; if (!k) return; const e = C(g.now - k.en, 0, .3), x = k.x + Math.sin(k.y) * k.v * e, z = k.z + Math.cos(k.y) * k.v * e, f = 1 - Math.exp(-13 * dt), w = a => Math.atan2(Math.sin(a), Math.cos(a)); if (H(x - t.x, z - t.z) > 9) { t.x = x; t.z = z; } t.x += (x - t.x) * f; t.z += (z - t.z) * f; t.yaw += w(k.y - t.yaw) * f; t.tyaw += w(k.t - t.tyaw) * f; t.v += (k.v - t.v) * f; };
  META.red = RETOS.red.meta;
  return r;
})();
