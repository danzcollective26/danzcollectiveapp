// Letra pequeña: cada persona en su móvil. Todos los móviles llevan la misma partida (mismo azar guardado)
// y solo se comparten las decisiones, numeradas por orden. Quien se cae y vuelve las repasa y se pone al día.
'use strict';
globalThis.Red = (() => {
  const CARTAS = Object.keys(Motor.CARTAS), BOOL = ['doubt', 'dudaCarta', 'soborno', 'buy', 'floor', 'vigila'];
  const cod = (q, v) => BOOL.includes(q) ? +!!v : q === 'roll' ? v.k === 'truco' ? 't' + v.d : v.k === 'jugada' ? 'j' + CARTAS.indexOf(v.c) + (v.q ?? '') : 'l' : q === 'claim' ? typeof v === 'object' ? v.c + '|' + v.x : v : q === 'fantasma' ? v.k[0] + (v.q ?? '') : v;
  const ent = (v, a, b) => { const n = Math.floor(+v); return n >= a && n <= b ? n : a; };
  const dec = (q, v, d) => { // lo que llega de otro móvil no es de fiar: se ajusta siempre a una jugada posible
    if (BOOL.includes(q)) return v === 1; const s = String(v);
    if (q === 'corrillo') return ent(v, 0, 2); // 0: no dice nada, 1: cuela, 2: trola
    if (q === 'roll') return s[0] === 't' ? { k: 'truco', d: ent(s.slice(1), 2, 12) } : s[0] === 'j' && CARTAS[+s[1]] ? { k: 'jugada', c: CARTAS[+s[1]], q: s[2] == null ? null : ent(s[2], 0, 3) } : { k: 'limpio' };
    if (q === 'claim') return s.includes('|') ? { c: ent(s[0], 1, 3), x: Red.limpia(s.slice(2), 60) } : ent(v, 1, 3);
    if (q === 'fantasma') { const w = d.L.includes(+s[1]) ? +s[1] : d.L[0]; return { k: { s: 'susto', b: 'bulo', p: 'platano' }[s[0]] || 'susto', q: s[0] === 'p' ? null : w }; }
    return d.L.includes(+v) ? +v : d.L[0]; // chivato
  };
  const auto = (q, d) => cod(q, { roll: { k: 'limpio' }, claim: 1, corrillo: 0, buy: true, floor: true, soborno: true, chivato: d.L?.[0], fantasma: { k: 'susto', q: d.L?.[0] } }[q] ?? false); // juega por quien no está
  const REGLAS = 4; // sube si cambian las reglas: dos móviles con reglas distintas no deben encontrarse
  let room = null, sala = null, R = null, alCambiar = null, alEmpezar = null, visto = {}, off = null, ult = 0, tic = 0;
  const limpia = (t, n = 10) => String(t ?? '').replace(/[<>&"'`\\]/g, '').replace(/\s+/g, ' ').trim().slice(0, n);
  const pesa = o => new TextEncoder().encode(JSON.stringify(o)).length;
  const valida = g => g && Array.isArray(g.P) && g.P.length >= 2 && g.P.length <= 4 && g.P.every(q => q && typeof q.i === 'string' && Object.hasOwn(Motor.CHARS, q.c)) && new Set(g.P.map(q => q.c)).size === g.P.length && Number.isInteger(g.s) && (g.R === 6 || g.R === 12) && Number.isFinite(g.t) && g.t < Date.now() + 864e5;
  function gente() { const v = {}; for (const p of sala?.peers() || []) { const d = p.presence || {}; if (typeof d.id === 'string' && d.id && (!v[d.id] || d.h)) v[d.id] = { id: d.id.slice(0, 20), nick: limpia(d.nick) || 'Alguien', ch: Object.hasOwn(Motor.CHARS, d.ch) ? d.ch : 'juanfranela', h: d.h ? 1 : 0 }; } return Object.values(v).sort((a, b) => b.h - a.h || (a.id < b.id ? -1 : 1)); }
  const nueva = g => ({ g, yo: g.P.findIndex(q => q.i === Red.id), k: 0, L: [], S: {}, pend: {} });
  function mezcla() {
    if (!alEmpezar) return; // aún no hay pantalla que pueda empezar la partida
    const P = sala.peers().map(p => p.presence || {}); oye();
    // con una partida en marcha, otra nueva solo vale si la propone quien ya acabó esta
    const g = P.filter(d => d.f !== d.g?.t && (!R || d.f >= R.g.t)).map(d => d.g).filter(g => valida(g) && g.t > ult && g.P.some(q => q.i === Red.id)).sort((a, b) => b.t - a.t)[0];
    if (g) { ult = g.t; R = nueva(g); for (const q of g.P) visto[q.i] ??= Date.now(); junta(P, true); publica(); alEmpezar?.(g); } else if (R) junta(P); alCambiar?.();
  }
  // Tras un corte puede haber dos versiones de la misma partida: alguien decidió algo y, mientras no se le oía, otro móvil
  // jugó por él. `S` apunta qué decisiones jugó un suplente y a cuántas personas oía. Todos los móviles eligen igual:
  // lo que decidió la persona, salvo que el suplente siguiera acompañado; y quien ya acabó manda siempre.
  const igual = v => typeof v === 'string' && v.includes('|') ? v.slice(0, 2) : v; // el texto puede llegar recortado
  const gana = (a, ha, b, hb) => { const fa = ha ? ha > 1 ? 2 : 0 : 1, fb = hb ? hb > 1 ? 2 : 0 : 1; return fa !== fb ? fb > fa : (ha || 0) !== (hb || 0) ? hb > ha : String(igual(b)) < String(igual(a)); }; // ¿la segunda versión vale más?
  const lista = d => Object.fromEntries((Array.isArray(d.S) ? d.S : []).filter(Number.isInteger).slice(0, 900).map(x => [Math.floor(x / 10), x % 10]));
  function junta(P, alEntrar) {
    for (const d of P) {
      if (d.g?.t !== R.g.t || !Array.isArray(d.L) || d.id === Red.id && !alEntrar) continue; const L = d.L.slice(0, 900), S = lista(d);
      for (let i = 0; i < L.length; i++) {
        const v = L[i], m = R.L[i]; if (v == null) continue;
        if (m == null) { if (S[i]) R.S[i] = S[i]; pon(i, v); continue; }
        if (igual(m) === igual(v)) { if (String(v).length > String(m).length) R.L[i] = v; continue; }
        if (d.f !== R.g.t && !gana(m, R.S[i], v, S[i])) break; // vale la mía: lo suyo de aquí en adelante es otra partida
        const otra = i < R.k, n = otra ? nueva(R.g) : R; n.L = [...R.L.slice(0, i), ...L.slice(i)]; n.S = Object.fromEntries([...Object.entries(R.S).filter(([k]) => k < i), ...Object.entries(S).filter(([k]) => k >= i)]); R = n;
        publica(); if (otra && !alEntrar) alEmpezar?.(R.g); break; // se repasa desde el principio, al instante, con la versión buena
      }
    }
  }
  function pon(i, v) { R.L[i] = v; const f = R.pend[i]; if (f) { delete R.pend[i]; f(v); } }
  function publica() { const L = Array.from(R.L, v => v ?? null), S = Object.entries(R.S).map(([i, h]) => i * 10 + h); for (let i = 0; i < L.length && pesa({ g: R.g, L, S }) > 3700; i++) if (typeof L[i] === 'string' && L[i].includes('|')) L[i] = L[i].slice(0, 2); sala.presence({ g: R.g, L, S }).catch(() => {}); }
  // Quién falta. Si no se oye a nadie, lo más probable es que el corte sea mío: se espera más antes de jugar por los demás
  const oye = () => { for (const { presence: d, v } of sala.peers()) if (typeof d?.id === 'string') visto[d.id] = Math.max(visto[d.id] || 0, v ?? Date.now()); };
  const calla = id => Date.now() - (visto[id] || 0);
  function late() { const t = Date.now(); if (corte() || t - tic > 6000) for (const k in visto) visto[k] = t; tic = t; oye(); } // si el móvil ha estado dormido, la cuenta empieza de nuevo
  const oidos = () => R.g.P.filter((q, k) => k !== R.yo && !sala.salio?.(q.i) && calla(q.i) < 13000).length;
  const ido = k => k !== R.yo && (!!sala.salio?.(R.g.P[k].i) || calla(R.g.P[k].i) > (oidos() ? 15000 : 40000));
  const corte = () => sala?.connected?.() === false, pausa = ms => new Promise(f => setTimeout(f, ms));
  async function resuelve(i, quien, q, d, local) {
    const r = R; if (r.L[i] == null) {
      const llega = new Promise(f => r.pend[i] = f), t0 = Date.now();
      if (quien === r.yo) { const v = await Promise.race([local().then(v => ({ v })), llega.then(() => null), new Promise(f => setTimeout(f, 80000, null))]); if (corte()) { while (corte()) await pausa(500); await pausa(1500); } // sin conexión pueden haber jugado por mí: mando lo que digan ellos
        if (r.L[i] == null) { delete r.pend[i]; r.L[i] = v ? cod(q, v.v) : auto(q, d); if (r === R) publica(); } }
      else { late(); const id = setInterval(() => { if (r !== R) return clearInterval(id); late(); if (corte()) return; const suple = r.g.P.findIndex((_, k) => k !== quien && !ido(k)); if (suple === r.yo && (ido(quien) || Date.now() - t0 > 110000)) { r.S[i] = 1 + oidos(); pon(i, auto(q, d)); publica(); } }, 1500); await llega; clearInterval(id); }
    } return dec(q, r.L[i], d);
  }
  return {
    presta(r) { room = r; }, turno: null, deja: null, cola: () => +(sala?.peers().find(p => p.presence?.q)?.presence.q || 0), enlace: '', limpia, gente, id: '', cod, dec, auto, get R() { return R; }, get host() { return gente()[0]?.id === Red.id; }, codigo: '', al(c, e) { alCambiar = c; alEmpezar = e; mezcla(); },
    async abre() { room ??= await Promise.race([Promise.resolve(globalThis.claude?.use?.('room') ?? null).catch(() => null), new Promise(r => setTimeout(r, 15000, null))]); return !!room; },
    async entra(codigo, yo, h) { sala = await room.join('lp' + REGLAS + '-' + codigo.toLowerCase()); Red.codigo = codigo; visto = {}; await sala.presence({ ...yo, id: Red.id, h: h ? 1 : null }); off = sala.onPeers(mezcla, () => alCambiar?.('fin')); },
    soy(p) { sala?.presence(p).catch(() => {}); },
    empieza(x) { const L = gente().slice(0, 4), K = Object.keys(Motor.CHARS), u = []; const P = L.map(q => { let c = q.ch; if (u.includes(c)) c = K.find(k => !u.includes(k) && !L.some(z => z.ch === k)); u.push(c); return { i: q.id, n: q.nick, c }; }); sala.presence({ g: { ...x, P, t: Math.max(Date.now(), ult + 1) }, L: null, S: null }).then(mezcla).catch(() => {}); },
    decide(quien, q, d, local) { return resuelve(R.k++, quien, q, d, local); },
    async vigila(ojos, local) { const b = R.k; R.k += ojos.length; const v = await Promise.all(ojos.map((o, j) => resuelve(b + j, o, 'vigila', {}, local))); const j = v.indexOf(true); return j < 0 ? -1 : ojos[j]; },
    async corrillo(ojos, local) { const b = R.k; R.k += ojos.length; return Promise.all(ojos.map((o, j) => resuelve(b + j, o, 'corrillo', {}, local))); },
    repasa: 0, atrasado: () => Red.repasa > 0 || !!R && R.L.length > R.k + 8, // `repasa`: decisiones de una partida guardada que se están repitiendo
    enMarcha: () => !R && (sala?.peers() || []).some(({ isMe, presence: d }) => !isMe && valida(d?.g) && d.f !== d.g.t && !d.g.P.some(q => q.i === Red.id)), // otros juegan sin mí
    faltan() { if (!R) return null; late(); return { corte: corte() || globalThis.navigator?.onLine === false, solo: !oidos(), L: R.g.P.flatMap((q, k) => k === R.yo || !sala.salio?.(q.i) && calla(q.i) < 9000 ? [] : [{ k, ido: ido(k) }]) }; },
    suelta() { Red.deja?.(); Red.deja = null; if (sala) sala.presence({ q: null }).catch(() => {}); },
    acaba() { Red.suelta(); if (R) sala?.presence({ f: R.g.t }).catch(() => {}); R = null; }, sal() { Red.deja?.(); Red.deja = null; R = null; ult = 0; alCambiar = alEmpezar = null; off?.(); sala?.leave().catch(() => {}); sala = null; }
  };
})();
