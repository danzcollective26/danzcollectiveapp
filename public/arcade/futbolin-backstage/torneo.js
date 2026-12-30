// Reglas del torneo y de la clasificación, sin pantallas: todos los móviles calculan el mismo cuadro con los mismos datos.
import { GENTE, quien } from './gente.js';
import { BARES } from './bares.js';
const txt = (v) => String(v ?? '').slice(0, 14) || 'Invitado', int = (v, a, b, d) => (Number.isFinite(v) ? Math.max(a, Math.min(b, v | 0)) : d);
export function dados(s) { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return () => { h = Math.imul(h ^ (h >>> 15), 2246822507) + 0x6d2b79f5 | 0; let t = h ^ (h >>> 13); t = Math.imul(t, 3266489909); return ((t ^ (t >>> 16)) >>> 0) / 4294967296; }; }
const baraja = (l, r) => { const a = [...l]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const ABC = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
export const mesaDe = (code, m) => { const r = dados(code + '/' + m); return Array.from({ length: 5 }, () => ABC[Math.floor(r() * 32)]).join(''); };
export const RONDAS = ['Final', 'Semifinales', 'Cuartos', 'Octavos'];
export const ronda = (size, r) => RONDAS[Math.log2(size) - 1 - r] ?? 'Ronda ' + (r + 1);
// Datos de otra gente: se leen con cuidado
export function leeTorneo(d) {
  if (!d) return null; const size = d.size === 8 ? 8 : 4;
  const pares = Array.isArray(d.pares) && d.pares.length === size ? d.pares.map((p) => ({ u: [0, 1].map((k) => String(p?.u?.[k] ?? '')), n: [0, 1].map((k) => txt(p?.n?.[k])), c: [0, 1].map((k) => quien(p?.c?.[k]).id), b: int(p?.b, -1, BARES.length - 1, -1) })) : null;
  return { n: String(d.n ?? '').slice(0, 24) || 'Torneo', org: String(d.org ?? ''), size, r: d.r === 0 ? 0 : 1, t: +d.t || 0, st: d.st === 'jugando' && pares ? 'jugando' : 'abierto', pares };
}
export const leeGente = (docs) => docs.map((q) => { const d = q.data() ?? {}; return { u: q.id, n: txt(d.n), c: quien(d.c).id, p: int(d.p, -1, 7, -1), s: d.s === 0 ? 0 : 1, t: +d.t || 0 }; }).sort((a, b) => a.t - b.t || (a.u < b.u ? -1 : 1));
// Sitios: manda quien se apuntó antes; si dos eligen el mismo, el segundo pasa al primer hueco. -> [[defensa, ataque], ...]
export function sitios(gente, size) {
  const g = Array.from({ length: size }, () => [null, null]), late = [];
  for (const q of gente) if (q.p >= 0 && q.p < size && !g[q.p][q.s]) g[q.p][q.s] = q; else late.push(q);
  for (const q of late) { const i = g.findIndex((p) => !p[0] || !p[1]); if (i < 0) break; g[i][g[i][1] ? 0 : 1] = q; }
  return g;
}
// Sorteo: las parejas de personas se reparten por el cuadro; los huecos los llenan los bares y la gente suelta recibe compañía.
export function sorteo(gente, size, code) {
  const r = dados(code + '#'), seen = new Set(gente.map((q) => q.c)), people = baraja(sitios(gente, size).filter((p) => p[0] || p[1]), r), spots = size === 8 ? [0, 4, 2, 6, 1, 5, 3, 7] : [0, 2, 1, 3], out = Array(size).fill(null);
  const bars = baraja(BARES.map((_, i) => i), r).sort((a, b) => BARES[a].who.filter((c) => seen.has(c)).length - BARES[b].who.filter((c) => seen.has(c)).length);
  people.forEach((p, i) => {
    const c = p.map((q) => q?.c ?? null); for (const k of [0, 1]) c[k] ??= baraja(GENTE.map((g) => g.id).filter((id) => id !== c[1 - k]), r)[0];
    out[spots[i]] = { u: p.map((q) => q?.u ?? ''), n: p.map((q, k) => q?.n ?? quien(c[k]).name), c, b: -1 };
  });
  let k = 0; for (const i of spots) if (!out[i]) { const b = bars[k++ % bars.length]; out[i] = { u: ['', ''], n: BARES[b].who.map((id) => quien(id).name), c: [...BARES[b].who], b }; }
  return out;
}
export const junto = ([a, b]) => `${a} ${/^h?i(?!e)/i.test(b.normalize('NFD')) ? 'e' : 'y'} ${b}`;
export const deCarne = (p) => !!p && (p.u[0] !== '' || p.u[1] !== '');
const fuerza = (p) => (p.b >= 0 ? BARES[p.b].lvl : 0.7);
export const nivel = (p, r) => Math.min(1.05, Math.max(0.35, fuerza(p)) + r * 0.08);
export function azar(code, m, a, b, goals = 5, lead = 1) { const r = dados(code + '*' + m), k = 0.5 + (fuerza(a) - fuerza(b)) * 0.28, s = [0, 0]; while (Math.max(...s) < goals || Math.abs(s[0] - s[1]) < lead) s[r() < k ? 0 : 1]++; return s; }
// Cuadro entero: [ronda][partido] = { m, a, b, s, w, carne }. Los partidos entre máquinas se resuelven solos.
export function cuadro(t, code, res) {
  const out = []; let now = t.pares.map((p, i) => i); const bars = baraja(BARES.map((_, i) => i), dados(code + '%'));
  for (let r = 0; now.length > 1; r++) {
    const row = []; for (let i = 0; i < now.length; i += 2) {
      const m = `${r}-${i / 2}`, a = now[i], b = now[i + 1], A = t.pares[a], B = t.pares[b], g = { m, r, a, b, A, B, s: null, w: -1, carne: deCarne(A) || deCarne(B), mesa: bars[r], goals: t.r ? BARES[bars[r]].goals : 5, lead: (t.r && BARES[bars[r]].rules.lead) || 1 };
      if (A && B) { const d = res[m]; if (!g.carne) g.s = azar(code, m, A, B, g.goals, g.lead); else if (d && Array.isArray(d.s) && d.s.length === 2 && d.s.every(Number.isFinite) && (d.w === 0 || d.w === 1)) { g.s = d.s.map((v) => int(v, 0, 99, 0)); g.w = d.w; } if (g.s && g.w < 0) g.w = g.s[0] > g.s[1] ? 0 : 1; }
      row.push(g);
    }
    out.push(row); now = row.map((g) => (g.w < 0 ? -1 : g.w ? g.b : g.a));
  }
  return out;
}
export const campeon = (t, c) => { const f = c.at(-1)[0]; return f.w < 0 ? null : f.w ? f.B : f.A; };
export const mio = (c, uid) => { for (const row of c) for (const g of row) if (g.w < 0 && (g.A?.u.includes(uid) || g.B?.u.includes(uid))) return g; return null; };
/* ---------- Clasificación por meses ---------- */
export const mes = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
export const DIVISIONES = [[0, 'Caña', '#e0ac4a'], [20, 'Vermú', '#c8452f'], [60, 'Reserva', '#a14bd0'], [120, 'Gran Reserva', '#ffd75e']];
export const division = (p) => DIVISIONES.findLast(([n]) => p >= n);
export const leeFicha = (id, d = {}, m = mes()) => { const now = d.m === m, N = (v) => (now ? int(v, 0, 1e6, 0) : 0); return { u: id, n: txt(d.n), c: quien(d.c).id, p: N(d.p), g: N(d.g), l: N(d.l), x: N(d.x), k: int(d.k, 0, 1e6, 0) }; };
// Ganar, 3 puntos; perder, 1; ganar un torneo, 10 más. Solo cuentan los partidos contra personas.
export const suma = (f, won, cup) => ({ ...f, p: f.p + (won ? 3 : 1) + (cup ? 10 : 0), g: f.g + (won ? 1 : 0), l: f.l + (won ? 0 : 1), x: f.x + (cup ? 1 : 0), k: f.k + (cup ? 1 : 0) });
export const tabla = (l) => l.filter((f) => f.g + f.l > 0).sort((a, b) => b.p - a.p || b.g - a.g || a.l - b.l || (a.n < b.n ? -1 : 1));
