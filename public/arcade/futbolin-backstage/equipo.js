// Tu equipo: camiseta, colores, nombre y mesa propia. Viaja por la red como un texto corto que se revisa al llegar.
import { DIBUJOS } from './muneco.js';
import { BARES } from './bares.js';
import { TIPOS } from './mesas.js';
export const COLORES = [['#d9ff6b', 'Lima'], ['#ff789f', 'Rosa'], ['#ba9efa', 'Violeta'], ['#8dd8c8', 'Agua'], ['#f3f0e8', 'Crema'], ['#17171a', 'Negro'], ['#c3261f', 'Rojo'], ['#1f5fbf', 'Azul'], ['#ff8a3c', 'Naranja'], ['#ffc21f', 'Amarillo'], ['#1f7a45', 'Verde'], ['#6d1f3c', 'Vino']];
const C = (i) => COLORES[i][0], n = (v, m) => (Number.isInteger(+v) && +v >= 0 && +v < m ? +v : 0);
// dibujo . color . segundo color . pantalón
export const kitDe = (code) => { const [p, a, b, c] = String(code ?? '').split('.'); if (c === undefined) return null; const A = n(a, 12); return { shirt: C(A), alt: C(n(b, 12)), pat: DIBUJOS[n(p, DIBUJOS.length)][0], shorts: C(n(c, 12)), sock: C(A) }; };
export const limpia = (code) => { const l = String(code ?? '').split('.'); return l.length === 4 ? [n(l[0], DIBUJOS.length), n(l[1], 12), n(l[2], 12), n(l[3], 12)].join('.') : null; };
export const PRIMERO = '7.0.5.5'; // flores, lima y negro
// Mesa propia: cuerpo . suelo . tinte (0 = sin tinte)
export const limpiaMesa = (code) => { const l = String(code ?? '').split('.'); return [n(l[0], 8), n(l[1], 8), n(l[2], 13)].join('.'); };
export const MIA = BARES.length;
export function sitio(i, mx, nombre) { // la sala i, o la mesa propia
  if (i !== MIA) return BARES[i] ?? BARES[0]; const [a, b, c] = limpiaMesa(mx ?? '4.4.0').split('.').map(Number), base = BARES.find((x) => x.mesa.tipo === TIPOS[a]);
  return { ...base, id: 'mia', name: nombre || 'Mesa propia', mesa: { ...base.mesa, campo: TIPOS[b], tinte: c ? C(c - 1) : undefined } };
}
const rgb = (h) => [1, 3, 5].map((k) => parseInt(h.slice(k, k + 2), 16)), dist = (a, b) => Math.hypot(...rgb(a).map((v, i) => v - rgb(b)[i]));
export function separa(a, b) { // que nunca jueguen dos equipos con el mismo color
  const claro = (h) => Math.max(...rgb(h)) > 110; if (dist(a.shirt, b.shirt) > 150) return [a, b]; const giro = { ...b, shirt: b.alt, alt: b.shirt, sock: b.alt }; if (claro(b.alt) && dist(a.shirt, giro.shirt) > 150) return [a, giro];
  const c = ['#2f7bf0', '#f0452e', '#8a4dff', '#f3f0e8'].sort((p, q) => dist(a.shirt, q) - dist(a.shirt, p))[0]; return [a, { ...b, shirt: c, sock: c, alt: dist(c, b.alt) > 95 ? b.alt : '#f3f0e8' }];
}
