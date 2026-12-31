/** Los objetos del barrio: la calle, la tienda de discos, la nave, la bolera y el mercadillo. Lo que hace cada uno está en gracias.ts. */
import { box, diamond, fillPoly, hair, px, shade, type Pt } from "../idle/studio/pixel.ts"
import { at, C } from "./pincel.ts"
import { ball, COAL, CREAM, DARKWOOD, drum, eyes, face, FUN, GOLD, INK, legs, mv, oval, side, STEEL, tri, WOOD, type Paint } from "./formas.ts"

/** Colores de portada, para lomos, revistas y discos. */
const FUNDAS = ["#e3123d", "#3b8fd1", "#ffd23f", "#7b4bc4", "#36b37e", "#ff8a3c", "#17131c", "#ff5fa8", "#fffdf5", "#2f6f6a"]

/** Lo que vende cada puesto, por el color de su toldo: fruta, lámparas, libros, joyas, vinilos, pan y queso, flores y zapatillas. */
const GENERO = ["#e3123d", "#ffb020", "#36a35a", "#7b4bc4", "#3b8fd1", "#ff8a3c", "#ff5fa8", "#3fb8ff"]

export const barrio = {
  // ---------- la calle ----------
  coche(ctx, o, w, _d, tint, s) {
    const rueda = (x: number) => { const p = at(o, x, 0.9, 5); oval(ctx, p, 5.4, 6, INK); oval(ctx, p, 2.8, 3.2, STEEL) }
    box(ctx, o, 0.1, 0.18, 3, w - 0.2, 0.64, 3, C("#26232c")); box(ctx, o, 0.04, 0.12, 5, w - 0.08, 0.76, 9, C(tint))
    box(ctx, o, 0.42, 0.2, 14, w - 1.02, 0.6, 9, C("#2c3a4d")); box(ctx, o, 0.5, 0.22, 23, w - 1.18, 0.56, 1.6, C(tint))
    face(ctx, o, 0.81, 0.5, w / 2 - 0.04, 15, 22, "#8fc6e6"); face(ctx, o, 0.81, w / 2 + 0.04, w - 0.68, 15, 22, "#8fc6e6"); side(ctx, o, w - 0.59, 0.28, 0.72, 15, 22, "#b5e0f5")
    face(ctx, o, 0.89, 0.06, w - 0.06, 9, 10, shade(tint, 0.35)); px(ctx, at(o, w / 2 + 0.1, 0.9, 11).x, at(o, w / 2 + 0.1, 0.9, 11).y, CREAM, 3, 1)
    rueda(0.42); rueda(w - 0.42)
    side(ctx, o, w - 0.03, 0.18, 0.32, 8, 11.5, s ? "#fff7b8" : "#d8cdec"); side(ctx, o, w - 0.03, 0.68, 0.82, 8, 11.5, s ? "#fff7b8" : "#d8cdec"); side(ctx, o, w - 0.03, 0.36, 0.64, 6, 8.5, CREAM)
  },
  furgoneta(ctx, o, w, _d, tint, s) {
    box(ctx, o, 0.08, 0.16, 3, w - 0.16, 0.68, 3, C("#26232c")); box(ctx, o, 0.04, 0.1, 5, w - 0.6, 0.8, 32, C(tint)); box(ctx, o, w - 0.56, 0.1, 5, 0.52, 0.8, 12, C(tint)); box(ctx, o, w - 0.56, 0.12, 17, 0.36, 0.76, 12, C("#2c3a4d"))
    side(ctx, o, w - 0.19, 0.2, 0.8, 18, 28, "#b5e0f5"); face(ctx, o, 0.89, w - 0.52, w - 0.26, 18, 27, "#8fc6e6")
    // el rótulo y la puerta lateral, que se abre
    if (s) { face(ctx, o, 0.91, 0.5, 1.4, 7, 34, "#1d1420"); for (const [x, z, c] of [[0.56, 7, "#26232c"], [0.98, 7, "#c98a4e"], [0.58, 19, "#c98a4e"]] as const) { box(ctx, o, x, 0.66, z, 0.36, 0.24, 11, C(c)); if (c === "#26232c") oval(ctx, at(o, x + 0.18, 0.91, z + 5), 3, 3.4, STEEL) } }
    else { face(ctx, o, 0.905, 0.5, 1.4, 7, 34, shade(tint, 0.14)); face(ctx, o, 0.91, 0.2, w - 0.9, 20, 27, CREAM); for (let i = 0; i < 7; i++) face(ctx, o, 0.915, 0.3 + i * 0.19, 0.42 + i * 0.19, 21.5, 25.5, "#e3123d") }
    for (const x of [0.46, w - 0.44]) { const p = at(o, x, 0.92, 5); oval(ctx, p, 5.6, 6.2, INK); oval(ctx, p, 2.8, 3.2, STEEL) }
    side(ctx, o, w - 0.03, 0.16, 0.3, 9, 13, "#fff7b8"); side(ctx, o, w - 0.03, 0.7, 0.84, 9, 13, "#fff7b8")
  },
  moto(ctx, o, w, _d, tint) {
    for (const x of [0.28, w - 0.3]) { const p = at(o, x, 0.5, 7); oval(ctx, p, 6.4, 7.2, INK); oval(ctx, p, 3.4, 4, STEEL) }
    const p = (x: number, z: number) => at(o, x, 0.5, z)
    fillPoly(ctx, [p(0.24, 9), p(0.3, 21), p(0.9, 18), p(1.02, 9)], tint); fillPoly(ctx, [p(0.24, 20), p(0.24, 24), p(0.86, 21), p(0.86, 18)], INK); fillPoly(ctx, [p(1, 9), p(w - 0.56, 27), p(w - 0.42, 27), p(w - 0.36, 10)], shade(tint, 0.18)); hair(ctx, p(w - 0.5, 27), p(w - 0.62, 35), STEEL); hair(ctx, p(w - 0.72, 34), p(w - 0.48, 37), INK)
    ball(ctx, p(w - 0.42, 26), 2.6, "#fff2c2"); box(ctx, o, 0.02, 0.32, 20, 0.34, 0.36, 12, C(CREAM))
  },
  bici(ctx, o, w, _d, tint) {
    const p = (x: number, z: number) => at(o, x, 0.5, z), rueda = (x: number) => { const c = p(x, 9); ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.beginPath(); ctx.ellipse(c.x, c.y, 8, 9, 0, 0, 7); ctx.stroke(); ctx.lineWidth = 1; ctx.strokeStyle = STEEL; for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(c.x - Math.cos(i * 0.785) * 7, c.y - Math.sin(i * 0.785) * 8); ctx.lineTo(c.x + Math.cos(i * 0.785) * 7, c.y + Math.sin(i * 0.785) * 8); ctx.stroke() } }
    rueda(0.36); rueda(w - 0.36)
    const tubo = (a: Pt, b: Pt, c = tint) => { ctx.strokeStyle = INK; ctx.lineWidth = 3.6; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke(); ctx.strokeStyle = c; ctx.lineWidth = 2; ctx.stroke() }
    tubo(p(0.36, 9), p(0.7, 22)); tubo(p(0.36, 9), p(0.92, 8)); tubo(p(0.92, 8), p(0.7, 22)); tubo(p(0.7, 22), p(1.3, 23)); tubo(p(0.92, 8), p(1.32, 21)); tubo(p(w - 0.36, 9), p(1.28, 28)); tubo(p(1.16, 31), p(1.42, 28), INK); tubo(p(0.66, 27), p(0.84, 26), INK)
    box(ctx, o, 1.36, 0.36, 19, 0.3, 0.3, 7, C("#c98a4e")); for (const [a, c] of [[0, "#ff5fa8"], [5, "#ffd23f"]] as const) ball(ctx, mv(p(1.46, 29), a, 0), 2.4, c)
  },
  kiosco(ctx, o, w, d, tint) {
    box(ctx, o, 0.08, 0.1, 0, w - 0.16, d - 0.3, 46, C(tint)); face(ctx, o, d - 0.19, 0.18, w - 0.18, 16, 40, "#33251a"); box(ctx, o, 0.04, d - 0.24, 13, w - 0.08, 0.22, 3, C(CREAM))
    // revistas colgadas y en el mostrador
    for (let i = 0; i < 6; i++) { const x = 0.26 + i * ((w - 0.6) / 6); face(ctx, o, d - 0.18, x, x + 0.18, 28, 38, FUNDAS[(i * 3) % 10]!); face(ctx, o, d - 0.17, x + 0.04, x + 0.14, 33, 36, CREAM) }
    for (let i = 0; i < 5; i++) box(ctx, o, 0.14 + i * ((w - 0.4) / 5), d - 0.23, 16, 0.24, 0.18, 1.6 + (i % 3), C(FUNDAS[(i * 3 + 1) % 10]!))
    for (let i = 0; i < w * 4; i++) box(ctx, o, i / 4, 0, 46, 0.25, d, 5, C(i % 2 ? CREAM : tint))
    box(ctx, o, w / 2 - 0.5, d / 2 - 0.15, 51, 1, 0.24, 10, C(INK)); for (let i = 0; i < 4; i++) face(ctx, o, d / 2 + 0.1, w / 2 - 0.4 + i * 0.21, w / 2 - 0.26 + i * 0.21, 53, 59, "#ffd23f")
  },
  contenedor(ctx, o, w, _d, tint, s) {
    for (const x of [0.16, w - 0.3]) box(ctx, o, x, 0.76, 0, 0.12, 0.12, 4, C(INK)); box(ctx, o, 0.06, 0.12, 4, w - 0.12, 0.76, 22, C(tint)); face(ctx, o, 0.89, 0.2, w - 0.2, 9, 20, shade(tint, -0.3)); const p = at(o, w / 2, 0.9, 15); ctx.fillStyle = CREAM; tri(ctx, mv(p, -5, 4), mv(p, 5, 4), mv(p, 0, -5), CREAM); tri(ctx, mv(p, -2.4, 2.4), mv(p, 2.4, 2.4), mv(p, 0, -1.6), shade(tint, -0.3))
    if (s) { box(ctx, o, 0.06, 0.1, 26, w - 0.12, 0.08, 18, C(shade(tint, 0.1))); diamond(ctx, o, 0.14, 0.2, w - 0.28, 0.6, "#1d2420", 26); const q = at(o, w / 2, 0.5, 26); oval(ctx, mv(q, 0, -5), 7, 7, "#8e8793"); tri(ctx, mv(q, -6, -8), mv(q, -1, -11), mv(q, -6, -15), "#8e8793"); tri(ctx, mv(q, 6, -8), mv(q, 1, -11), mv(q, 6, -15), "#8e8793"); eyes(ctx, mv(q, 0, -7), 6, "#d9ff6b", 2.4, 2.4) }
    else { box(ctx, o, 0.02, 0.08, 26, w - 0.04, 0.84, 5, C(shade(tint, 0.12))); box(ctx, o, w / 2 - 0.2, 0.86, 27, 0.4, 0.08, 2, C(INK)) }
  },
  hidrante(ctx, o, _w, _d, tint, s, f) {
    drum(ctx, o, 0.5, 0.5, 0, 0.3, 4, shade(tint, -0.2)); drum(ctx, o, 0.5, 0.5, 4, 0.2, 15, tint); drum(ctx, o, 0.5, 0.5, 19, 0.26, 3, shade(tint, 0.1)); ball(ctx, at(o, 0.5, 0.5, 24), 4.4, tint); px(ctx, at(o, 0.5, 0.5, 30).x - 1.5, at(o, 0.5, 0.5, 30).y, STEEL, 3, 3)
    const p = at(o, 0.5, 0.78, 13); oval(ctx, p, 4, 4, STEEL); oval(ctx, p, 2.2, 2.2, INK)
    if (s) for (let i = 0; i < 16; i++) { const k = ((i + f * 0.33) % 16) / 16; oval(ctx, { x: p.x - 4 - k * 15 + (i % 3), y: p.y - Math.sin(k * 2.4) * 10 + k * k * 17 }, 2 + (i % 2), 1.8, i % 3 ? "#8fe3ff" : CREAM) }
  },
  alcantarilla(ctx, o, _w, _d, _t, s) {
    const p = at(o, 0.5, 0.5, 0); oval(ctx, p, 12.6, 6.3, "#3a3742")
    if (s) { oval(ctx, p, 10.6, 5.2, INK); eyes(ctx, mv(p, 0, -1), 6, "#fffdf5", 2.6, 2.6); oval(ctx, mv(p, 9, 4), 11, 5, "#6d6976"); oval(ctx, mv(p, 9, 3), 10, 4.4, "#8e8a98") }
    else { oval(ctx, p, 11, 5.4, "#6d6976"); for (let i = -2; i < 3; i++) { ctx.fillStyle = "#3a3742"; ctx.fillRect(p.x + i * 4 - 0.8, p.y - 3.6 + Math.abs(i), 1.6, 7.2 - Math.abs(i) * 2) } }
  },
  paloma(ctx, o, _w, _d, tint, _s, f) {
    const p = at(o, 0.5, 0.5, 5), k = f ? 3 : 0; for (const x of [-1, 2]) hair(ctx, mv(p, x, 2), mv(p, x, 6), "#ff8a5c"); oval(ctx, mv(p, 1, -1), 6, 4, tint); tri(ctx, mv(p, 5, -2), mv(p, 11, 0), mv(p, 5, 2), shade(tint, -0.25)); oval(ctx, mv(p, 2, -1), 4, 2.6, shade(tint, 0.25)); oval(ctx, mv(p, -4 - k, -6 + k * 1.6), 2.8, 2.8, shade(tint, -0.3)); oval(ctx, mv(p, -3 - k * 0.5, -3.4 + k), 2.4, 1.6, "#5fb58a"); tri(ctx, mv(p, -7 - k, -6 + k * 1.6), mv(p, -10 - k, -5 + k * 1.6), mv(p, -7 - k, -4.4 + k * 1.6), "#ffb35c"); px(ctx, p.x - 5.4 - k, p.y - 7 + k * 1.6, "#ff8a3c", 1.4, 1.4)
  },
  obra(ctx, o, w, d) { const l = Math.max(w, d), along = w >= d; for (const k of [0.12, l - 0.24]) box(ctx, o, along ? k : 0.42, along ? 0.42 : k, 0, 0.12, 0.12, 24, C(STEEL)); const n = Math.round(l * 4); for (const z of [9, 18]) for (let i = 0; i < n; i++) box(ctx, o, along ? (i * l) / n : 0.44, along ? 0.44 : (i * l) / n, z, along ? l / n : 0.1, along ? 0.1 : l / n, 6, C(i % 2 ? CREAM : "#e3123d")) },
  marquesina(ctx, o, w, d, tint, s) {
    for (const x of [0.08, w - 0.2]) { box(ctx, o, x, 0.12, 0, 0.1, 0.1, 52, C(COAL)); box(ctx, o, x, d - 0.24, 0, 0.1, 0.1, 52, C(COAL)) }
    ctx.globalAlpha = 0.45; face(ctx, o, 0.18, 0.12, w - 0.14, 8, 48, "#9bd2ec"); ctx.globalAlpha = 1; box(ctx, o, 0.3, 0.3, 11, w - 1.2, 0.34, 3, C("#c98a4e")); box(ctx, o, 0.4, 0.4, 0, 0.1, 0.1, 11, C(COAL))
    // el cartel cambia de anuncio
    box(ctx, o, w - 0.72, 0.18, 4, 0.5, 0.14, 40, C(COAL)); const c = [tint, "#d9ff6b", "#6ad7ff"][s % 3]!; face(ctx, o, 0.33, w - 0.68, w - 0.26, 8, 41, c); const p = at(o, w - 0.47, 0.34, 27); if (s % 3 === 0) { oval(ctx, p, 5, 5.6, INK); oval(ctx, p, 1.8, 2, CREAM) } else if (s % 3 === 1) { ball(ctx, p, 4.6, "#ff5fa8") } else tri(ctx, mv(p, -5, 5), mv(p, 5, 5), mv(p, 0, -7), CREAM); face(ctx, o, 0.34, w - 0.64, w - 0.3, 11, 13, INK)
    box(ctx, o, 0, 0.02, 52, w, d - 0.1, 3, C(COAL)); face(ctx, o, d - 0.07, 0.1, w - 0.1, 52.6, 54.6, tint)
  },
  funda(ctx, o, w, _d, tint) {
    // la funda del músico, con lo que le han echado
    box(ctx, o, 0.06, 0.3, 0, w - 0.12, 0.6, 4, C("#3a2a22")); diamond(ctx, o, 0.14, 0.38, w - 0.28, 0.44, tint, 4); fillPoly(ctx, [at(o, 0.06, 0.3, 4), at(o, w - 0.06, 0.3, 4), at(o, w - 0.1, 0.12, 22), at(o, 0.1, 0.12, 22)], "#4a362b")
    for (const [x, y, c] of [[0.3, 0.5, GOLD], [0.6, 0.66, STEEL], [0.8, 0.48, GOLD], [1.1, 0.6, GOLD], [1.4, 0.52, STEEL], [1.6, 0.68, GOLD]] as const) if (x < w - 0.2) oval(ctx, at(o, x, y, 5), 2.6, 1.6, c); const p = at(o, 1, 0.5, 5); fillPoly(ctx, [mv(p, -5, 0), mv(p, 2, 3), mv(p, 5, 1), mv(p, -2, -2)], "#8fdc8a")
  },
  boca(ctx, o, w, d) {
    // la boca del metro: escalera que baja, barandilla y farol
    diamond(ctx, o, 0.1, 0.1, w - 0.2, d - 0.1, "#15111c"); for (let i = 0; i < 7; i++) { const x = 0.18 + i * ((w - 0.5) / 7); fillPoly(ctx, [at(o, x, 0.2, 0), at(o, x + 0.16, 0.2, 0), at(o, x + 0.16, d - 0.02, 0), at(o, x, d - 0.02, 0)], shade("#b9b3c6", -0.09 * i)) }
    box(ctx, o, 0.02, 0, 0, w - 0.04, 0.14, 16, C("#3a6f5a")); for (let i = 0; i < w * 5; i++) box(ctx, o, 0.06 + i / 5, 0.04, 16, 0.05, 0.05, 9, C("#2c5a48")); box(ctx, o, 0.02, 0.02, 25, w - 0.04, 0.09, 3, C("#3a6f5a")); box(ctx, o, w - 0.16, 0, 0, 0.14, d, 16, C("#3a6f5a")); box(ctx, o, w - 0.14, 0.02, 25, 0.1, d - 0.04, 3, C("#3a6f5a")); for (let i = 0; i < 4; i++) box(ctx, o, w - 0.12, 0.1 + i * 0.22, 16, 0.05, 0.05, 9, C("#2c5a48"))
    for (const x of [0.06, w - 0.16]) box(ctx, o, x, 0.03, 0, 0.1, 0.1, 48, C("#2c5a48")); box(ctx, o, 0, 0, 46, w, 0.16, 15, C("#e3123d")); face(ctx, o, 0.17, 0.08, w - 0.08, 48, 59, CREAM)
    const M = ["10001", "11011", "10101", "10001"]; M.forEach((r, j) => [...r].forEach((v, i) => { if (v === "1") face(ctx, o, 0.175, w / 2 - 0.35 + i * 0.14, w / 2 - 0.21 + i * 0.14, 57 - j * 2.2 - 2.2, 57 - j * 2.2, "#e3123d") }))
  },
  // ---------- la tienda de discos ----------
  cubeta(ctx, o, w, d, tint, s) {
    legs(ctx, o, w, d, 14, DARKWOOD, 0.1); box(ctx, o, 0.04, 0.06, 12, w - 0.08, d - 0.12, 9, C(WOOD)); diamond(ctx, o, 0.12, 0.14, w - 0.24, d - 0.28, "#2a1c14", 21)
    const n = Math.round(w * 9); for (let i = 0; i < n; i++) { const x = 0.14 + i * ((w - 0.34) / n), up = s && i === Math.floor(n / 2) ? 9 : (i * 7) % 3; box(ctx, o, x, 0.16, 15, 0.06, d - 0.34, 15 + up, C(i % 9 === 4 ? CREAM : FUNDAS[(i * 7 + tint.length + tint.charCodeAt(2)) % 10]!)) }
    face(ctx, o, d - 0.05, 0.14, w - 0.14, 13, 19, tint); for (let i = 0; i < w * 3; i++) face(ctx, o, d - 0.045, 0.24 + i * 0.3, 0.4 + i * 0.3, 15, 17, CREAM)
  },
  escucha(ctx, o, _w, _d, tint, s, f) {
    box(ctx, o, 0.14, 0.2, 0, 0.72, 0.56, 28, C(tint)); fillPoly(ctx, [at(o, 0.14, 0.76, 28), at(o, 0.86, 0.76, 28), at(o, 0.86, 0.3, 36), at(o, 0.14, 0.3, 36)], "#2a2433"); const p = at(o, 0.5, 0.55, 32); ctx.save(); ctx.translate(p.x, p.y); ctx.scale(1, 0.62); ctx.rotate(f * 1.5); oval(ctx, { x: 0, y: 0 }, 9, 9, INK); oval(ctx, { x: 0, y: 0 }, 3.4, 3.4, FUN[s % 6]!); ctx.fillStyle = "#5a5366"; ctx.fillRect(4, -0.6, 4, 1.2); ctx.restore()
    box(ctx, o, 0.4, 0.2, 36, 0.2, 0.06, 18, C(COAL)); const q = at(o, 0.5, 0.26, 50); ctx.strokeStyle = INK; ctx.lineWidth = 2.6; ctx.beginPath(); ctx.arc(q.x, q.y, 7, Math.PI, 0); ctx.stroke(); for (const x of [-7, 7]) { oval(ctx, mv(q, x, 2), 3, 4.4, INK); oval(ctx, mv(q, x, 2), 1.8, 3, FUN[s % 6]!) }
  },
  gramofono(ctx, o, _w, _d, tint) {
    legs(ctx, o, 1, 1, 14, DARKWOOD, 0.1); box(ctx, o, 0.12, 0.14, 14, 0.76, 0.72, 11, C("#7a3b22")); oval(ctx, at(o, 0.5, 0.5, 26), 9, 4.8, INK); oval(ctx, at(o, 0.5, 0.5, 26), 3, 1.6, "#e3123d"); face(ctx, o, 0.87, 0.24, 0.76, 17, 22, GOLD)
    const a = at(o, 0.3, 0.3, 30), b = mv(a, 5, -21); ctx.strokeStyle = shade(GOLD, -0.3); ctx.lineWidth = 3.4; ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.quadraticCurveTo(a.x - 7, a.y - 15, b.x, b.y); ctx.stroke()
    ctx.save(); ctx.translate(b.x + 4, b.y + 1); ctx.rotate(0.5); for (let i = 0; i < 9; i++) { const t = (i / 9) * 6.28; oval(ctx, { x: 5 + Math.cos(t) * 4.4, y: Math.sin(t) * 10.4 }, 3.6, 4.2, i % 2 ? tint : shade(tint, -0.14)) } oval(ctx, { x: 5, y: 0 }, 5, 11, shade(tint, 0.1)); oval(ctx, { x: 4, y: 0 }, 3, 7, shade(tint, -0.5)); ctx.restore()
  },
  torredisco(ctx, o) { for (let i = 0; i < 17; i++) box(ctx, o, 0.18 + Math.sin(i * 1.7) * 0.06, 0.18 + Math.cos(i * 1.3) * 0.06, i * 3, 0.6, 0.6, 2.6, C(FUNDAS[(i * 3 + 1) % 10]!)); const p = at(o, 0.5, 0.48, 53); oval(ctx, p, 9, 4.6, INK); oval(ctx, p, 3, 1.6, "#ffd23f") },
  casete(ctx, o, w, _d, tint, s, f) {
    const h = 34; box(ctx, o, 0.06, 0.34, 0, w - 0.12, 0.32, h, C(tint)); face(ctx, o, 0.67, 0.2, w - 0.2, 11, h - 4, CREAM); face(ctx, o, 0.675, 0.2, w - 0.2, h - 9, h - 6, shade(tint, -0.2)); face(ctx, o, 0.675, 0.42, w - 0.42, 13, 22, INK)
    for (const x of [0.66, w - 0.66]) { const p = at(o, x, 0.68, 17.5); ctx.save(); ctx.transform(1, 0.5, 0, 1, p.x, p.y); oval(ctx, { x: 0, y: 0 }, 4.4, 4.4, CREAM); ctx.rotate(s ? f * 0.5 : 0); ctx.fillStyle = INK; for (let i = 0; i < 6; i++) { ctx.rotate(1.047); ctx.fillRect(2, -0.6, 2.4, 1.2) } ctx.restore() } face(ctx, o, 0.675, 0.4, w - 0.4, 0, 7, shade(tint, -0.25))
  },
  registradora(ctx, o, w, d, tint, s) {
    box(ctx, o, 0.04, 0.12, 0, w - 0.08, d - 0.2, 22, C(tint)); for (let i = 0; i < w * 2; i++) face(ctx, o, d - 0.07, 0.12 + i * 0.5, 0.52 + i * 0.5, 4, 18, shade(tint, 0.14)); box(ctx, o, 0, 0.06, 22, w, d - 0.06, 3, C("#e8c9a0"))
    box(ctx, o, 0.3, 0.26, 25, 0.66, 0.5, 9, C("#2f6f6a")); fillPoly(ctx, [at(o, 0.3, 0.76, 34), at(o, 0.96, 0.76, 34), at(o, 0.96, 0.4, 42), at(o, 0.3, 0.4, 42)], "#3f8f88"); for (let i = 0; i < 9; i++) { const p = at(o, 0.4 + (i % 3) * 0.2, 0.7 - Math.floor(i / 3) * 0.11, 35.4 + Math.floor(i / 3) * 2.4); px(ctx, p.x, p.y, CREAM, 2.4, 1.6) } box(ctx, o, 0.36, 0.28, 42, 0.54, 0.1, 9, C(COAL)); face(ctx, o, 0.39, 0.42, 0.84, 44, 49, "#8dff9a")
    if (s) { box(ctx, o, 0.34, 0.7, 26, 0.58, 0.3, 5, C(STEEL)); for (let i = 0; i < 4; i++) oval(ctx, at(o, 0.44 + i * 0.13, 0.86, 32), 1.8, 1.2, GOLD) }
    for (let i = 0; i < 4; i++) box(ctx, o, w - 0.72 + i * 0.12, 0.34, 25, 0.08, 0.46, 13 - i, C(FUNDAS[i * 2]!))
  },
  // ---------- la nave ----------
  muralla(ctx, o, w, _d, tint, _s, f) {
    // pared de bafles: los conos laten
    for (let i = 0; i < w; i++) for (let j = 0; j < 3; j++) {
      const z = j * 26, k = f && (i + j) % 2 === 0 ? 0.8 : 0; box(ctx, o, i + 0.02, 0.1, z, 0.96, 0.8, 25, C(j === 2 ? "#33303c" : COAL)); face(ctx, o, 0.905, i + 0.08, i + 0.92, z + 2, z + 23, "#1d1a24")
      if (j === 2) { for (const x of [0.28, 0.72]) for (const y of [7, 18]) { const p = at(o, i + x, 0.91, z + y); oval(ctx, p, 3.4, 4, "#4a4557"); oval(ctx, p, 1.6 + k, 2 + k, STEEL) } } else { const p = at(o, i + 0.5, 0.91, z + 12.5); oval(ctx, p, 9.4, 10.6, "#4a4557"); oval(ctx, p, 7.6, 8.8, "#2a2633"); oval(ctx, p, 3 + k * 1.6, 3.6 + k * 1.6, tint) }
    }
  },
  mesaluces(ctx, o, w, d, tint, s) {
    legs(ctx, o, w, d, 20, "#4a4557", 0.1); box(ctx, o, 0.04, 0.1, 19, w - 0.08, d - 0.2, 5, C(COAL)); fillPoly(ctx, [at(o, 0.1, d - 0.12, 24), at(o, w - 0.1, d - 0.12, 24), at(o, w - 0.1, 0.24, 32), at(o, 0.1, 0.24, 32)], "#33303c")
    for (let i = 0; i < w * 6; i++) { const x = 0.18 + i * 0.155; if (x > w - 0.18) break; const a = at(o, x, d - 0.2, 25), b = at(o, x, d - 0.52, 29); hair(ctx, a, b, INK); const k = ((i * 7 + s * 3) % 5) / 5; px(ctx, a.x + (b.x - a.x) * k - 1.4, a.y + (b.y - a.y) * k - 1, CREAM, 2.8, 1.8); oval(ctx, at(o, x, 0.34, 31), 1.6, 1.4, FUN[(i + s) % 6]!) }
    box(ctx, o, w - 0.8, 0.12, 32, 0.62, 0.12, 15, C(INK)); face(ctx, o, 0.245, w - 0.75, w - 0.23, 34, 45, tint); for (let i = 0; i < 5; i++) face(ctx, o, 0.25, w - 0.72 + i * 0.1, w - 0.66 + i * 0.1, 35, 37 + ((i * 5 + s * 4) % 7), CREAM)
  },
  bidon(ctx, o, _w, _d, tint, _s, f) {
    drum(ctx, o, 0.5, 0.5, 0, 0.34, 24, tint, "#2a1410"); const p = at(o, 0.5, 0.5, 8); ctx.fillStyle = shade(tint, -0.35); for (const z of [0, 9]) ctx.fillRect(p.x - 7.6, p.y - z, 15.2, 1.4); for (const [x, y] of [[-4, -4], [1, -6], [4, -2]] as const) oval(ctx, mv(p, x, y), 1.4, 1.8, "#ff9a3c")
    const q = at(o, 0.5, 0.5, 24); for (const [x, h, c] of [[-4, 13, "#ff6a2e"], [4, 15, "#ff6a2e"], [0, 21, "#ff8a3c"], [-2, 12, "#ffd23f"], [2, 10, "#fff2c2"]] as const) { const j = ((x + f * 3) % 3) * 1.4; fillPoly(ctx, [mv(q, x - 4, 1), mv(q, x + 4, 1), mv(q, x + j, -h - (f % 2) * 3)], c) }
  },
  pale(ctx, o, w, d) { for (const y of [0.08, d / 2 - 0.06, d - 0.2]) box(ctx, o, 0.04, y, 0, w - 0.08, 0.12, 4, C(DARKWOOD)); for (let i = 0; i < w * 5; i++) box(ctx, o, 0.04 + i / 5, 0.04, 4, 0.15, d - 0.08, 2, C(i % 2 ? "#c98a4e" : "#b87a42")); for (const [x, y, z, c] of [[0.1, 0.12, 6, "#c98a4e"], [w - 0.62, 0.16, 6, "#d9a066"], [w / 2 - 0.28, 0.14, 20, "#c98a4e"]] as const) { box(ctx, o, x, y, z, 0.52, 0.62, 14, C(c)); face(ctx, o, y + 0.625, x + 0.2, x + 0.32, z, z + 14, "#e8c9a0"); face(ctx, o, y + 0.63, x + 0.06, x + 0.17, z + 3, z + 7, "#e3123d") } },
  toro(ctx, o, w, _d, tint, s) {
    for (const x of [0.4, w - 0.72]) { const p = at(o, x, 0.92, 5); oval(ctx, p, 5.6, 6, INK); oval(ctx, p, 2.6, 3, STEEL) }
    box(ctx, o, 0.08, 0.14, 4, w - 0.6, 0.72, 13, C(tint)); face(ctx, o, 0.87, 0.14, w - 0.6, 5, 8, INK); for (let i = 0; i < 6; i++) face(ctx, o, 0.875, 0.16 + i * 0.22, 0.26 + i * 0.22, 5, 8, "#ffd23f"); box(ctx, o, 0.36, 0.3, 17, 0.5, 0.42, 6, C(INK)); box(ctx, o, 0.3, 0.3, 17, 0.12, 0.42, 14, C(INK))
    for (const [x, y] of [[0.12, 0.18], [0.12, 0.76], [w - 0.66, 0.18], [w - 0.66, 0.76]] as const) box(ctx, o, x, y, 17, 0.06, 0.06, 30, C(COAL)); box(ctx, o, 0.06, 0.12, 47, w - 0.54, 0.76, 2.6, C(tint)); box(ctx, o, w - 0.5, 0.2, 0, 0.08, 0.1, 52, C(STEEL)); box(ctx, o, w - 0.5, 0.7, 0, 0.08, 0.1, 52, C(STEEL))
    const z = s ? 24 : 2; box(ctx, o, w - 0.44, 0.2, z, 0.06, 0.6, 9, C(COAL)); for (const y of [0.24, 0.64]) box(ctx, o, w - 0.4, y, z, 0.4, 0.1, 2, C(STEEL)); if (s) box(ctx, o, w - 0.4, 0.22, z + 2, 0.38, 0.56, 16, C("#c98a4e"))
  },
  torreluz(ctx, o, _w, _d, _t, s) {
    for (const [x, y] of [[0.2, 0.2], [0.68, 0.2], [0.2, 0.68], [0.68, 0.68]] as const) box(ctx, o, x, y, 0, 0.09, 0.09, 74, C(STEEL)); for (let z = 6; z < 70; z += 12) { hair(ctx, at(o, 0.24, 0.76, z), at(o, 0.74, 0.76, z + 11), "#8e939c"); hair(ctx, at(o, 0.76, 0.24, z), at(o, 0.76, 0.74, z + 11), "#8e939c") }
    box(ctx, o, 0.02, 0.4, 72, 0.96, 0.2, 5, C(COAL)); [0.16, 0.5, 0.84].forEach((x, i) => { const p = at(o, x, 0.66, 70); oval(ctx, p, 5, 5.4, INK); oval(ctx, p, 3.6, 4, FUN[(s * 2 + i * (s % 2)) % 6]!); oval(ctx, mv(p, -1, -1), 1.3, 1.4, CREAM) })
  },
  humareda(ctx, o, w) { box(ctx, o, 0.1, 0.3, 0, w - 0.2, 0.5, 9, C(COAL)); drum(ctx, o, w * 0.32, 0.55, 9, 0.17, 6, "#4a4557"); const p = at(o, w * 0.66, 0.55, 9); fillPoly(ctx, [mv(p, -5, 0), mv(p, 5, 0), mv(p, 8, -16), mv(p, -8, -16)], "#5c5668"); oval(ctx, mv(p, 0, -16), 8, 4, "#33303c"); oval(ctx, mv(p, 0, -16), 5.6, 2.6, INK); face(ctx, o, 0.81, 0.2, 0.6, 3, 6, "#ffd23f") },
  flight(ctx, o, w, d, tint, s) { for (const x of [0.12, w - 0.24]) box(ctx, o, x, d - 0.24, 0, 0.12, 0.12, 3, C(INK)); box(ctx, o, 0.06, 0.1, 3, w - 0.12, d - 0.2, 20, C(COAL)); for (const z of [3, 14, 21]) face(ctx, o, d - 0.095, 0.06, w - 0.06, z, z + 1.6, STEEL); for (const x of [0.06, w - 0.14]) face(ctx, o, d - 0.09, x, x + 0.08, 3, 23, STEEL); face(ctx, o, d - 0.09, w / 2 - 0.26, w / 2 + 0.26, 6, 13, tint)
    if (s) { box(ctx, o, 0.06, 0.06, 23, w - 0.12, 0.1, 18, C(COAL)); diamond(ctx, o, 0.14, 0.18, w - 0.28, d - 0.36, "#4a4557", 23); const p = at(o, w / 2, d / 2, 24); ctx.strokeStyle = "#e3123d"; ctx.lineWidth = 2; for (const r of [7, 4.6]) { ctx.beginPath(); ctx.ellipse(p.x, p.y, r, r * 0.5, 0, 0, 7); ctx.stroke() } } else box(ctx, o, 0.04, 0.08, 23, w - 0.08, d - 0.16, 4, C("#33303c")) },
  maritimo(ctx, o, w, d, tint, s) {
    const h = 50; box(ctx, o, 0.02, 0.06, 2, w - 0.04, d - 0.12, h, C(tint)); for (let i = 0; i < w * 5; i++) face(ctx, o, d - 0.055, 0.1 + i / 5, 0.18 + i / 5, 6, h - 2, shade(tint, -0.28)); face(ctx, o, d - 0.05, 0.02, w - 0.02, 2, 5, shade(tint, -0.4)); face(ctx, o, d - 0.05, 0.02, w - 0.02, h - 1, h + 2, shade(tint, 0.2)); for (let i = 0; i < 4; i++) face(ctx, o, d - 0.045, 0.5 + i * 0.34, 0.74 + i * 0.34, 26, 38, CREAM)
    const x = w - 0.015; if (s) { side(ctx, o, x, 0.16, d - 0.16, 4, h - 2, "#17121f"); for (let i = 0; i < 6; i++) { const p = at(o, x, 0.3 + (i % 3) * ((d - 0.5) / 3), 12 + Math.floor(i / 3) * 18); oval(ctx, p, 3, 3.6, FUN[i]!) } } else { side(ctx, o, x, 0.14, d / 2 - 0.03, 4, h - 2, shade(tint, -0.06)); side(ctx, o, x, d / 2 + 0.03, d - 0.14, 4, h - 2, shade(tint, -0.06)); for (const y of [0.4, 0.62]) side(ctx, o, x + 0.005, y * d, y * d + 0.05, 5, h - 3, STEEL) }
  },
  tarima(ctx, o, w, d, tint) { box(ctx, o, 0, 0, 0, w, d, 9, C("#33303c")); for (let x = 0; x < w; x++) for (let y = 0; y < d; y++) diamond(ctx, o, x + 0.04, y + 0.04, 0.92, 0.92, (x + y) % 2 ? "#4a4557" : "#443f50", 9); for (let i = 0; i < w * 3; i++) face(ctx, o, d + 0.005, 0.1 + i / 3, 0.22 + i / 3, 3, 6, tint) },
  // ---------- la bolera ----------
  retorno(ctx, o, _w, d, tint) { box(ctx, o, 0.2, 0.06, 0, 0.6, d - 0.12, 11, C("#3f3a8c")); box(ctx, o, 0.16, 0.04, 11, 0.68, d - 0.08, 2.6, C(STEEL)); diamond(ctx, o, 0.3, 0.14, 0.4, d - 0.3, INK, 13.6); [tint, "#ffd23f", "#36b37e", "#7b4bc4"].slice(0, Math.max(2, Math.round(d * 2.4))).forEach((c, i) => { const p = at(o, 0.5, 0.26 + i * 0.36, 19); ball(ctx, p, 6, c); px(ctx, p.x, p.y - 3, INK, 1.2, 1.4); px(ctx, p.x + 2, p.y - 2, INK, 1.2, 1.4) }) },
  estantebolas(ctx, o, w) { box(ctx, o, 0.04, 0.14, 0, w - 0.08, 0.7, 4, C(COAL)); for (const x of [0.04, w - 0.14]) box(ctx, o, x, 0.14, 4, 0.1, 0.7, 38, C("#4a4557")); for (const [j, z] of [6, 21, 36].entries()) { box(ctx, o, 0.08, 0.2, z, w - 0.16, 0.56, 2, C(STEEL)); for (let i = 0; i < w * 2.4 - 0.6; i++) { const p = at(o, 0.32 + i * 0.4, 0.56, z + 8); ball(ctx, p, 5.6, ["#e3123d", "#3fb8ff", "#ffd23f", "#7b4bc4", "#36b37e", "#ff8a3c", "#ff5fa8", "#26324f"][(i * 3 + j * 5) % 8]!); px(ctx, p.x + 1, p.y - 2.6, INK, 1, 1.4); px(ctx, p.x + 2.8, p.y - 2, INK, 1, 1.4) } } },
  zapatero(ctx, o, w) { box(ctx, o, 0.04, 0.14, 0, w - 0.08, 0.6, 58, C("#a5673a")); const n = Math.round(w * 2); for (let j = 0; j < 4; j++) for (let i = 0; i < n; i++) { const x = 0.12 + i * ((w - 0.24) / n), wd = (w - 0.24) / n - 0.06, z = 3 + j * 14; face(ctx, o, 0.745, x, x + wd, z, z + 11.5, "#4a2c18"); if ((i * 5 + j * 3) % 7 !== 0) { const c = i % 2 ? "#e3123d" : "#3b8fd1", p = at(o, x + wd / 2, 0.76, z + 3); for (const dx of [-2.6, 2.6]) { oval(ctx, mv(p, dx, dx * 0.5), 2.6, 3, c); oval(ctx, mv(p, dx, dx * 0.5 + 2), 2.2, 1.4, CREAM) } } } },
  bolazo(ctx, o, _w, _d, tint) { drum(ctx, o, 0.5, 0.5, 0, 0.34, 8, GOLD); const p = at(o, 0.5, 0.5, 27); ball(ctx, p, 18, tint); for (const [x, y] of [[2, -9], [8, -7], [5, -2]] as const) oval(ctx, mv(p, x, y), 2.4, 2.8, INK); for (let i = 0; i < 5; i++) { const a = i * 1.25 + 2; oval(ctx, mv(p, -5 + Math.cos(a) * 5, 5 + Math.sin(a) * 5), 2.2, 2.2, "#d9ff6b") } },
  boloazo(ctx, o) { const p = at(o, 0.5, 0.5, 0); oval(ctx, mv(p, 0, 1), 10, 5, "#4a4557"); ctx.fillStyle = INK; const cut = (g: number, c: string) => { ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(p.x - 6 - g, p.y + g); ctx.bezierCurveTo(p.x - 16 - g, p.y - 24, p.x - 7 - g, p.y - 32, p.x - 5 - g, p.y - 42); ctx.arc(p.x, p.y - 50, 7.4 + g, 2.6, 0.54); ctx.bezierCurveTo(p.x + 7 + g, p.y - 32, p.x + 16 + g, p.y - 24, p.x + 6 + g, p.y + g); ctx.fill() }; cut(1.6, INK); cut(0, CREAM); ctx.fillStyle = "#e2d9ee"; ctx.beginPath(); ctx.ellipse(p.x + 5.6, p.y - 16, 3.4, 13, 0.06, 0, 7); ctx.fill(); ctx.fillStyle = "#e3123d"; ctx.fillRect(p.x - 5.6, p.y - 40, 11.2, 2.6); ctx.fillRect(p.x - 6.4, p.y - 35.4, 12.8, 2.6); eyes(ctx, mv(p, -1, -53), 6, INK, 2.2, 3); hair(ctx, mv(p, -3.6, -47), mv(p, 2, -47), INK) },
  batidora(ctx, o, _w, _d, tint) { box(ctx, o, 0.1, 0.14, 0, 0.8, 0.72, 24, C(CREAM)); face(ctx, o, 0.87, 0.1, 0.9, 8, 14, tint); box(ctx, o, 0.24, 0.24, 24, 0.5, 0.4, 5, C(STEEL)); box(ctx, o, 0.3, 0.26, 29, 0.14, 0.2, 20, C(STEEL)); box(ctx, o, 0.26, 0.26, 46, 0.46, 0.34, 7, C(tint)); const p = at(o, 0.58, 0.56, 30); fillPoly(ctx, [mv(p, -5, 0), mv(p, 5, 0), mv(p, 6.6, -13), mv(p, -6.6, -13)], "#ff9acb"); oval(ctx, mv(p, 0, -13), 6.6, 3.4, CREAM); ball(ctx, mv(p, 0, -17), 2.4, "#e3123d"); hair(ctx, mv(p, 3, -13), mv(p, 6, -24), "#3fb8ff") },
  mesabolera(ctx, o, w, d, tint) { box(ctx, o, w / 2 - 0.1, d / 2 - 0.1, 0, 0.2, 0.2, 15, C(STEEL)); box(ctx, o, 0.08, 0.1, 15, w - 0.16, d - 0.2, 3, C(tint)); box(ctx, o, 0.08, 0.1, 18, w - 0.16, d - 0.2, 0.8, C(CREAM)); const p = at(o, w * 0.35, d * 0.5, 19); fillPoly(ctx, [mv(p, -3, 0), mv(p, 3, 0), mv(p, 4, -9), mv(p, -4, -9)], "#ff9acb"); oval(ctx, mv(p, 0, -9), 4, 2, CREAM); hair(ctx, mv(p, 1, -9), mv(p, 3, -15), "#e3123d"); const q = at(o, w * 0.7, d * 0.55, 19); oval(ctx, q, 7, 3.4, "#e3123d"); for (const [x, y] of [[-3, -1], [0, -2], [3, 0], [1, 1]] as const) px(ctx, q.x + x, q.y + y - 3, "#ffd23f", 1.6, 5) },
  // ---------- el mercadillo ----------
  puesto(ctx, o, w, _d, tint) {
    for (const x of [0.04, w - 0.12]) box(ctx, o, x, 0.08, 0, 0.08, 0.08, 52, C("#c98a4e")); box(ctx, o, 0.06, 0.2, 0, w - 0.12, 0.66, 14, C(DARKWOOD)); face(ctx, o, 0.87, 0.06, w - 0.06, 0, 13, tint); for (let i = 0; i < w * 3; i++) tri(ctx, at(o, 0.06 + i / 3, 0.875, 13), at(o, 0.06 + (i + 0.92) / 3, 0.875, 13), at(o, 0.06 + (i + 0.46) / 3, 0.875, 7), i % 2 ? CREAM : shade(tint, -0.2)); box(ctx, o, 0.02, 0.16, 14, w - 0.04, 0.74, 2, C("#e8c9a0"))
    // la mercancía cambia con el color del toldo
    const k = Math.max(0, GENERO.indexOf(tint)), n = Math.round(w * (k === 2 || k === 4 ? 3.4 : 2.6)); for (let i = 0; i < n; i++) { const x = 0.24 + i * ((w - 0.36) / n), p = at(o, x, 0.56, 16), c = FUN[(i * 5 + k) % 6]!
      if (k === 0) for (const [a, b] of [[-3, 0], [3, 0], [0, -4]] as const) ball(ctx, mv(p, a, b - 2), 3.2, ["#ff8a3c", "#e3123d", "#8fdc4a", "#ffd23f"][i % 4]!)
      else if (k === 1) { oval(ctx, mv(p, 0, -1), 4, 2, DARKWOOD); px(ctx, p.x - 0.5, p.y - 6, STEEL, 1.4, 5); fillPoly(ctx, [mv(p, -6, -5), mv(p, 6, -5), mv(p, 3, -13), mv(p, -3, -13)], c); oval(ctx, mv(p, 0, -5), 5.6, 1.6, "#fff2c2") }
      else if (k === 2) box(ctx, o, x - 0.1, 0.4, 16, 0.16, 0.34, 9 + ((i * 7) % 4), C(["#a3402f", "#3b5fa8", "#36704f", "#e8c9a0", "#7b4bc4"][i % 5]!))
      else if (k === 3) { oval(ctx, mv(p, 0, -5), 4.6, 5.8, GOLD); oval(ctx, mv(p, 0, -6), 3.2, 4.2, "#5a2f46"); ball(ctx, mv(p, 0, 0), 2, c) }
      else if (k === 4) { box(ctx, o, x - 0.06, 0.34, 16, 0.08, 0.44, 13, C(c)); side(ctx, o, x + 0.025, 0.46, 0.66, 19, 25, CREAM) }
      else if (k === 5) { if (i % 2) { oval(ctx, mv(p, 0, -2), 7, 4.4, "#b9762f"); oval(ctx, mv(p, -1, -3), 5.4, 3, "#e0a052"); hair(ctx, mv(p, -3, -4), mv(p, -1, -1), "#8f5a22"); hair(ctx, mv(p, 0, -5), mv(p, 2, -2), "#8f5a22") } else { drum(ctx, o, x, 0.56, 16, 0.17, 6, "#ffd86b"); oval(ctx, mv(p, 1, -7), 1.4, 0.8, "#d9a52f") } }
      else if (k === 6) { drum(ctx, o, x, 0.56, 16, 0.1, 6, "#8e939c"); for (const [a, b] of [[-3.4, -9], [3.4, -9], [0, -13]] as const) { hair(ctx, mv(p, 0, -5), mv(p, a, b), "#36a35a"); ball(ctx, mv(p, a, b), 3, c); oval(ctx, mv(p, a, b), 1, 1, "#ffe066") } }
      else for (const a of [-2.6, 2.6]) { oval(ctx, mv(p, a, a * 0.5 - 1), 3, 2.6, c); oval(ctx, mv(p, a, a * 0.5 + 1), 3.2, 1.2, CREAM); px(ctx, p.x + a - 1, p.y + a * 0.5 - 3, INK, 2, 1) } }
    for (let i = 0; i < w * 3; i++) { const a = i / 3, b = (i + 1) / 3, c = i % 2 ? CREAM : tint; fillPoly(ctx, [at(o, a, 0, 56), at(o, b, 0, 56), at(o, b, 0.98, 44), at(o, a, 0.98, 44)], c); fillPoly(ctx, [at(o, a, 0.98, 44), at(o, b, 0.98, 44), at(o, b, 0.98, 39), at(o, a, 0.98, 39)], shade(c, -0.16)) }
  },
  ropero(ctx, o, w, _d, tint) { for (const x of [0.1, w - 0.18]) { box(ctx, o, x, 0.2, 0, 0.08, 0.6, 3, C(COAL)); box(ctx, o, x, 0.46, 3, 0.08, 0.08, 40, C(STEEL)) } box(ctx, o, 0.1, 0.46, 42, w - 0.2, 0.08, 2.4, C(STEEL)); const n = Math.round(w * 4); for (let i = 0; i < n; i++) { const x = 0.2 + i * ((w - 0.4) / n), c = [tint, "#3b8fd1", "#ffd23f", "#7b4bc4", "#fffdf5", "#36b37e", "#e3123d"][(i * 3) % 7]!; box(ctx, o, x, 0.24, 15 + ((i * 5) % 7), 0.12, 0.54, 25 - ((i * 5) % 7), C(c)); if (i % 3 === 0) side(ctx, o, x + 0.125, 0.4, 0.62, 24, 32, shade(c, -0.35)) } },
  ropa(ctx, o, _w, _d, tint) { const p = at(o, 0.5, 0.5, 2); [[-6, 1, tint], [6, 2, "#3b8fd1"], [0, 4, "#ffd23f"], [-3, -5, "#7b4bc4"], [5, -5, "#36b37e"], [0, -10, tint], [-1, -14, CREAM]].forEach(([x, y, c], i) => { oval(ctx, mv(p, x as number, y as number), 8 - i * 0.4, 4.6, shade(c as string, -0.12)); oval(ctx, mv(p, (x as number) - 1, (y as number) - 1), 6.4 - i * 0.4, 3.2, c as string) }); fillPoly(ctx, [mv(p, 3, -4), mv(p, 9, -1), mv(p, 13, 5), mv(p, 9, 6)], CREAM); hair(ctx, mv(p, 10, 3), mv(p, 12, 6), "#e3123d") },
  trastos(ctx, o, w, d, tint) {
    diamond(ctx, o, 0.03, 0.05, w - 0.06, d - 0.1, shade(tint, -0.25)); diamond(ctx, o, 0.1, 0.12, w - 0.2, d - 0.24, tint); for (let i = 0; i < w * 4; i++) { hair(ctx, at(o, 0.12 + i / 4, d - 0.05, 0), at(o, 0.1 + i / 4, d + 0.02, 0), CREAM) }
    box(ctx, o, 0.24, 0.2, 0, 0.3, 0.24, 11, C("#8f5a32")); face(ctx, o, 0.445, 0.28, 0.5, 2, 9, CREAM); const p = at(o, 0.86, 0.34, 0); drum(ctx, o, 0.86, 0.34, 0, 0.12, 11, "#3fb8ff"); oval(ctx, mv(p, 0, -13), 2, 1.4, "#ff5fa8"); box(ctx, o, 1.2, 0.18, 0, 0.44, 0.28, 8, C("#e3123d")); face(ctx, o, 0.465, 1.26, 1.4, 2, 6, CREAM); const q = at(o, 0.42, 0.74, 3); ball(ctx, q, 4.6, "#ffd23f"); eyes(ctx, mv(q, -1, -1), 3, INK, 1.2, 1.6); const r = at(o, 0.98, 0.72, 0); oval(ctx, mv(r, 0, -1), 7, 3.6, INK); oval(ctx, mv(r, 0, -1), 2.2, 1.2, "#d9ff6b"); for (const [x, c] of [[1.36, STEEL], [1.5, GOLD], [1.66, STEEL]] as const) box(ctx, o, x, 0.62, 0, 0.08, 0.2, 5 + x * 3, C(c))
  },
  naranjas(ctx, o, _w, _d, tint) { box(ctx, o, 0.1, 0.12, 0, 0.8, 0.76, 11, C("#c98a4e")); for (const z of [3.4, 7.4]) face(ctx, o, 0.885, 0.1, 0.9, z, z + 1, DARKWOOD); for (const [x, y, z] of [[0.28, 0.3, 13], [0.52, 0.28, 13], [0.76, 0.3, 13], [0.28, 0.54, 13], [0.76, 0.54, 13], [0.3, 0.76, 13], [0.54, 0.78, 13], [0.76, 0.76, 13], [0.42, 0.46, 18], [0.64, 0.46, 18], [0.52, 0.66, 18], [0.53, 0.52, 23]] as const) ball(ctx, at(o, x, y, z), 4.4, tint); const p = at(o, 0.53, 0.52, 28); oval(ctx, mv(p, 2, -1), 2.6, 1.3, "#36b37e") },
  radiovieja(ctx, o, _w, _d, tint, s) { legs(ctx, o, 1, 0.9, 14, DARKWOOD, 0.08); box(ctx, o, 0.04, 0.2, 14, 0.92, 0.5, 22, C(tint)); face(ctx, o, 0.71, 0.12, 0.6, 18, 33, "#e8c9a0"); for (let i = 0; i < 6; i++) face(ctx, o, 0.715, 0.14 + i * 0.08, 0.17 + i * 0.08, 19, 32, "#b98a5a"); const p = at(o, 0.78, 0.715, 27); oval(ctx, p, 5, 5.6, s ? "#ffe9a8" : "#8a7a5a"); const a = s * 1.1 - 2; hair(ctx, p, mv(p, Math.cos(a) * 4, Math.sin(a) * 4.6), "#e3123d"); for (const x of [0.68, 0.86]) oval(ctx, at(o, x, 0.72, 19), 1.8, 2, INK); hair(ctx, at(o, 0.8, 0.3, 36), at(o, 1, 0.1, 52), STEEL) },
  genio(ctx, o, _w, _d, tint) { box(ctx, o, 0.14, 0.14, 0, 0.72, 0.72, 11, C("#7b4bc4")); diamond(ctx, o, 0.22, 0.22, 0.56, 0.56, "#e3123d", 11); const p = at(o, 0.5, 0.5, 15); oval(ctx, mv(p, 0, 0), 4, 2, shade(tint, -0.35)); oval(ctx, mv(p, 0, -5), 9, 5, shade(tint, -0.15)); oval(ctx, mv(p, -1, -6), 7.4, 3.6, tint); fillPoly(ctx, [mv(p, 6, -6), mv(p, 15, -12), mv(p, 16, -9), mv(p, 7, -2)], tint); ctx.strokeStyle = tint; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(p.x - 10, p.y - 6, 4, 0.6, 5.6); ctx.stroke(); oval(ctx, mv(p, 0, -10), 3, 1.8, shade(tint, -0.25)); ball(ctx, mv(p, 0, -13), 1.8, "#e3123d") },
  loro(ctx, o, _w, _d, tint, _s, f) {
    drum(ctx, o, 0.5, 0.5, 0, 0.3, 3, COAL); box(ctx, o, 0.46, 0.46, 3, 0.08, 0.08, 34, C("#c98a4e")); box(ctx, o, 0.14, 0.46, 36, 0.72, 0.08, 2.4, C("#c98a4e")); const p = at(o, 0.5, 0.5, 39), k = f ? 1.4 : 0; tri(ctx, mv(p, 0, -4), mv(p, 9, 13), mv(p, 3, 14), "#3fb8ff"); oval(ctx, mv(p, 0, -7), 5.6, 9, tint); oval(ctx, mv(p, 3, -6), 3.4, 7, shade(tint, -0.25)); oval(ctx, mv(p, 3, -4), 2, 4, "#ffd23f"); oval(ctx, mv(p, -1.4, -17 - k), 5, 5, tint); oval(ctx, mv(p, -2.8, -17 - k), 2.6, 2.8, CREAM); px(ctx, p.x - 3.6, p.y - 18.4 - k, INK, 1.8, 2.2); tri(ctx, mv(p, -5.4, -19 - k), mv(p, -5.4, -14 - k), mv(p, -10, -14.4 - k), "#ffb35c")
  },
  jaulas(ctx, o, w) { for (let i = 0; i < w; i++) { const z = i % 2 ? 0 : 0; box(ctx, o, i + 0.12, 0.2, z, 0.76, 0.62, 4, C("#c98a4e")); const p = at(o, i + 0.5, 0.5, 4); ctx.strokeStyle = GOLD; ctx.lineWidth = 1.2; for (const x of [-9, -4.5, 0, 4.5, 9]) { ctx.beginPath(); ctx.moveTo(p.x + x, p.y); ctx.quadraticCurveTo(p.x + x, p.y - 21, p.x, p.y - 29); ctx.stroke() } oval(ctx, mv(p, 0, -31), 2, 2, GOLD); const c = ["#ffd23f", "#6ad7ff", "#ff8a3c"][i % 3]!; ball(ctx, mv(p, 0, -9), 4, c); tri(ctx, mv(p, -4, -10), mv(p, -8, -8), mv(p, -4, -7), "#ff6a2e"); px(ctx, p.x - 2.4, p.y - 11, INK, 1.4, 1.6) } },
  relojes(ctx, o, w, _d, tint) { box(ctx, o, 0.06, 0.26, 0, w - 0.12, 0.5, 40, C(tint)); face(ctx, o, 0.765, 0.12, w - 0.12, 4, 37, "#33251a"); for (let j = 0; j < 2; j++) for (let i = 0; i < Math.round(w * 2); i++) { const p = at(o, 0.34 + i * 0.44, 0.775, 12 + j * 16), a = i * 1.7 + j * 2.6; oval(ctx, p, 5.4, 6, [GOLD, STEEL, "#e3123d", "#36b37e"][(i + j) % 4]!); oval(ctx, p, 4, 4.6, CREAM); hair(ctx, p, mv(p, Math.cos(a) * 3, Math.sin(a) * 3.6), INK); hair(ctx, p, mv(p, Math.cos(a * 2) * 2, Math.sin(a * 2) * 2.6), INK) } },
} satisfies Record<string, Paint>

export const BARRIO_VIVO: Partial<Record<string, [frames: number, ms: number]>> = { hidrante: [3, 90], paloma: [2, 700], escucha: [4, 120], casete: [4, 160], muralla: [2, 240], bidon: [3, 170], loro: [2, 620] }
