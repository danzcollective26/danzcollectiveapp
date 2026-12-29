// Dónde se guardan torneos y clasificación.
//  - dentro de Claude: la base de datos de la propia página, común a quien pueda abrirla
//  - fuera (o sin conexión): solo en este navegador, con la misma forma de uso
import { IN_CLAUDE } from './net.js';
const within = (p, ms) => Promise.race([Promise.resolve(p).catch(() => null), new Promise((r) => setTimeout(r, ms, null))]);
const K = 'futbolin.db/', mem = {}, subs = new Set(); // un apunte por documento, para que dos pestañas no se pisen
const ring = () => { for (const f of subs) setTimeout(f); };
const read = () => { const a = { ...mem }; try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); if (k.startsWith(K)) a[k.slice(K.length)] = JSON.parse(localStorage.getItem(k)); } } catch {} return a; };
const put = (path, d) => { try { d === undefined ? localStorage.removeItem(K + path) : localStorage.setItem(K + path, JSON.stringify(d)); } catch { if (d === undefined) delete mem[path]; else mem[path] = d; } ring(); };
addEventListener('storage', (e) => { if (e.key?.startsWith(K)) ring(); });
const snap = (path, all) => ({ id: path.split('/').pop(), exists: path in all, data: () => all[path], metadata: { fromCache: false } });
const watch = (get, next) => { let was = null; const f = () => { const s = get(), k = JSON.stringify(s.docs ? s.docs.map((d) => [d.id, d.data()]) : s.data() ?? null); if (k !== was) { was = k; next(s); } }; subs.add(f); setTimeout(f); return () => subs.delete(f); };
export const casera = {
  doc: (path) => ({
    get: async () => snap(path, read()), onSnapshot: (n) => watch(() => snap(path, read()), n),
    set: async (d) => put(path, JSON.parse(JSON.stringify(d))),
    update: async (d) => { const a = read(); if (!a[path]) throw { code: 'invalid_argument' }; put(path, { ...a[path], ...JSON.parse(JSON.stringify(d)) }); },
    delete: async () => put(path),
    acquire: async ({ holder, ttlMs }) => { const a = read(), k = '~' + path, l = a[k]; if (l && l.h !== holder && l.t > Date.now()) return { acquired: false }; put(k, { h: holder, t: Date.now() + ttlMs }); return { acquired: true, holder }; },
  }),
  collection: (path) => {
    const q = (order, dir, max) => { const get = () => { const a = read(), docs = Object.keys(a).filter((k) => k.startsWith(path + '/') && !k.slice(path.length + 1).includes('/')).sort().map((k) => snap(k, a)); if (order) docs.sort((x, y) => ((x.data()[order] ?? 0) - (y.data()[order] ?? 0)) * (dir === 'desc' ? -1 : 1)); return { docs: docs.slice(0, max) }; }; return { orderBy: (o, d) => q(o, d, max), limit: (n) => q(order, dir, n), get: async () => get(), onSnapshot: (n) => watch(get, n) }; };
    return q(null, 'asc', 1000);
  },
};
let ready = null;
// -> { db, uid, comun }: `comun` dice si lo ve también el resto de la gente
export async function nube() {
  if (ready) return ready;
  if (IN_CLAUDE) {
    const [db, user] = await Promise.all([within(window.claude.use('db'), 12000), within(window.claude.use('user'), 12000)]), uid = user && (await within(user.id(), 6000));
    if (db && uid) return (ready = { db, uid, comun: true });
    return { db: casera, uid: 'yo', comun: false }; // sin guardar en `ready`: se vuelve a intentar la próxima vez
  }
  return (ready = { db: casera, uid: 'yo', comun: false });
}
