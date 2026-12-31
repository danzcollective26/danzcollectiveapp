// Merendola Blindada: el tanque por piezas. Cada pieza cambia el aspecto y algo de cómo se juega; ninguna es mejor en todo.
'use strict';
const PI = Math.PI;
Object.assign(HULL, {
  pato(b, t, m) {
    b.add(sph(1.5), m, 0, 1.35, -.1, 0, 0, 0, .95, .72, 1.4).add(sph(.5), m, 0, 1.9, -2, -.5, 0, 0, .9, .7, 1).add(rbox(2.7, .4, 3.7, .16), TEAM[t], 0, 1.02, -.1);
    b.add(sph(.72), m, 0, 1.65, 1.75).add(sph(.36), '#ff8a1f', 0, 1.55, 2.4, 0, 0, 0, 1.15, .4, 1); for (const s of [-1, 1]) b.add(sph(.17, 10, 8), '#fff', s * .3, 1.92, 2.25).add(sph(.09, 8, 6), INK, s * .3, 1.94, 2.39).add(sph(.7), m, s * 1.25, 1.5, -.4, 0, 0, s * .25, .35, .65, 1.2);
  },
  micro(b, t, m) {
    b.add(rbox(2.5, 1.45, 3.4, .16), m, 0, 1.45, -.1).add(rbox(2.54, .4, 3.44, .12), TEAM[t], 0, .95, -.1).add(rbox(1.55, .95, .12, .06), '#2f3440', -.35, 1.55, 1.62).add(rbox(1.2, .65, .12, .05), '#ffd98a', -.35, 1.55, 1.66).add(rbox(.1, .9, .16, .05), '#c9d2dc', .5, 1.55, 1.7);
    for (let i = 0; i < 3; i++) b.add(cyl(.11, .1, .11, 10), ['#3cc45b', '#ffc233', '#f0433a'][i], .86, 1.85 - i * .3, 1.63, PI / 2); for (let i = 0; i < 4; i++) b.add(rbox(.06, .1, 1.3, .02, 2), '#5d6573', 1.25, 1.25 + i * .22, -.5);
  },
  coche(b, t, m) {
    b.add(rbox(2, .85, 4.1, .4), m, 0, 1.05, 0).add(rbox(1.8, .75, 2.1, .35), m, 0, 1.55, -.35).add(rbox(2.05, .36, 4.15, .14), TEAM[t], 0, .95, 0).add(rbox(1.6, .4, .1, .05), '#8fd9f2', 0, 1.62, .7, -.35);
    for (const s of [-1, 1]) b.add(sph(.22, 10, 8), '#ffe27a', s * .62, 1.15, 2, 0, 0, 0, 1, 1, .5).add(rbox(.05, .36, 1.3, .02), '#8fd9f2', s * .92, 1.62, -.35);
    b.add(cyl(.09, .6, .09, 8), '#c9d2dc', 0, 1.35, -2.2, PI / 2).add(tor(.28, .1), '#c9d2dc', -.28, 1.35, -2.5, 0, 0, 0).add(tor(.28, .1), '#c9d2dc', .28, 1.35, -2.5);
  },
  bloques(b, t, m) {
    const B = (w, h, d, c, x, y, z) => { b.add(rbox(w, h, d, .06), c, x, y, z); for (let i = 0; i < w / .6 - .3; i++) for (let j = 0; j < d / .6 - .3; j++) b.add(cyl(.17, .16, .17, 10), c, x - w / 2 + .3 + i * .6, y + h / 2 + .06, z - d / 2 + .3 + j * .6); };
    B(2.4, .55, 3.6, m, 0, .95, 0); b.add(rbox(2.46, .36, 3.66, .06), TEAM[t], 0, .85, 0); B(1.2, .6, 1.2, '#ffc233', -.6, 1.52, -1.2); B(1.2, .6, 1.2, '#3cc45b', .6, 1.52, -1.2); B(2.4, .6, 1.8, m, 0, 1.52, .3);
  },
  // Los de la calle
  super(b, t, m) {
    b.add(rbox(2.1, .18, 3.9, .08), '#8d97a8', 0, .72, 0).add(rbox(2.3, .95, 3.5, .12), m, 0, 1.2, .1).add(rbox(2.36, .3, 3.56, .1), TEAM[t], 0, .86, .1);
    for (const y of [1.78, 2.02]) { for (const s of [-1, 1]) b.add(rbox(.09, .08, 3.7, .03, 2), '#dfe6ee', s * 1.2, y, .1); for (const z of [-1.72, 1.94]) b.add(rbox(2.46, .08, .09, .03, 2), '#dfe6ee', 0, y, z); }
    for (const s of [-1, 1]) { for (let i = 0; i < 8; i++) b.add(rbox(.07, .42, .07, .02, 2), '#dfe6ee', s * 1.2, 1.82, -1.65 + i * .5); b.add(rbox(.12, .95, .12, .04, 2), '#8d97a8', s * .95, 1.95, -2.05, -.45); }
    for (const x of [-.75, 0, .75]) b.add(rbox(.07, .42, .07, .02, 2), '#dfe6ee', x, 1.82, 1.94); b.add(cyl(.13, 2.2), '#f0433a', 0, 2.36, -2.25, 0, 0, PI / 2);
    b.add(rbox(.55, .9, .55, .06), '#ffffff', .75, 1.95, 1.45, 0, .3).add(rbox(.57, .3, .57, .05), '#1f8fe0', .75, 1.95, 1.45, 0, .3).add(cyl(.16, 1.5, .13, 10), '#d9963f', -.75, 2.1, 1.4, .5, 0, .25).add(sph(.3), '#f0433a', 0, 1.9, 1.55).add(rbox(1.9, .3, 2, .1), '#8d97a8', 0, 1.8, 0);
  },
  furgo(b, t, m) {
    b.add(rbox(2.4, 1.5, 3, .22), m, 0, 1.5, -.5).add(rbox(2.3, .95, 1.5, .3), m, 0, 1.2, 1.35).add(rbox(2.46, .34, 4.3, .12), TEAM[t], 0, .9, -.05).add(rbox(1.9, .62, .1, .05), '#8fd9f2', 0, 1.72, 1.12, -.35).add(rbox(1.2, .16, .08, .03), '#3a2a35', 0, 1.1, 2.12);
    for (const s of [-1, 1]) {
      b.add(cyl(.2, .1), '#ffe27a', s * .8, 1.25, 2.1, PI / 2).add(rbox(.1, .7, 1.7, .04), '#3a2a35', s * 1.19, 1.62, -.55).add(rbox(.4, .1, 1.9, .04), '#f7f5ee', s * 1.35, 1.28, -.55);
      for (let i = 0; i < 6; i++) b.add(rbox(.62, .08, .33, .03, 2), i % 2 ? '#f7f5ee' : '#f0433a', s * 1.44, 2.08, -1.38 + i * .33, 0, 0, -s * .4);
      for (let i = 0; i < 3; i++) b.add(cyl(.08, .5, .08, 7), '#d9963f', s * 1.32, 1.56, -1 + i * .45, 0, 0, s * .15);
    }
    b.add(tor(.3, .1), '#d9963f', -.6, 2.5, -1.75).add(cyl(.1, .95, .1, 7), '#e8ae5c', .45, 2.6, -1.75, 0, 0, .3).add(cyl(.1, .95, .1, 7), '#d9963f', .7, 2.6, -1.75, 0, 0, -.3);
  },
  banera(b, t, m) {
    const ovalo = (p, q) => Array.from({ length: 28 }, (_, i) => { const a = i * PI / 14, c = Math.cos(a), d = Math.sin(a); return [Math.sign(c) * Math.abs(c) ** .5 * p, Math.sign(d) * Math.abs(d) ** .5 * q]; });
    b.add(prism(ovalo(1.02, 1.6), .5, .14), m, 0, .95, 0, PI / 2).add(prism(ovalo(1.16, 1.8), .55, .1), m, 0, 1.4, 0, PI / 2).add(prism(ovalo(1.2, 1.84), .2, .06), TEAM[t], 0, 1.14, 0, PI / 2).add(prism(ovalo(1.24, 1.9), .06, .1), '#ffffff', 0, 1.76, 0, PI / 2).add(prism(ovalo(1.12, 1.76), .04, .02), '#8fd9f2', 0, 1.87, 0, PI / 2);
    for (let i = 0; i < 16; i++) { const a = i * .393, r = .2 + (i * 7 % 5) * .045; b.add(sph(r, 10, 8), '#ffffff', Math.sin(a) * .92, 1.92, Math.cos(a) * 1.5); }
    b.add(cyl(.1, .75, .1, 10), '#f2c230', 0, 2.05, -2.15).add(tor(.24, .09, PI, 12), '#f2c230', 0, 2.4, -1.92, 0, PI / 2, 0); for (const s of [-1, 1]) b.add(cyl(.07, .4, .07, 8), '#f2c230', s * .32, 2.05, -2.12, 0, 0, PI / 2).add(sph(.13, 10, 8), s > 0 ? '#1f8fe0' : '#f0433a', s * .52, 2.05, -2.12);
    b.add(sph(.27), '#ffd23f', .6, 2.1, 1.35, 0, 0, 0, 1, .8, 1.2).add(sph(.2), '#ffd23f', .6, 2.42, 1.5).add(sph(.1, 8, 6), '#ff8a1f', .6, 2.4, 1.72, 0, 0, 0, 1.2, .5, 1);
  },
  basura(b, t, m) {
    b.add(prism([[-1.15, 0], [1.15, 0], [1.32, 1.35], [-1.32, 1.35]], 3.3, .08), m, 0, .72, -.05).add(rbox(2.62, .34, 3.62, .1), TEAM[t], 0, .95, -.05).add(rbox(2.95, .16, 3.8, .07), m, 0, 2.08, -.05).add(rbox(2.2, .16, 1.2, .06), '#3b3644', 0, 2.2, -.05);
    for (const s of [-1, 1]) { b.add(cyl(.16, .5, .16, 12), '#8d97a8', s * 1.5, 1.72, -.05, 0, 0, PI / 2); for (const z of [-1.3, 1.2]) b.add(rbox(.1, .75, .22, .03, 2), '#ffc233', s * 1.31, 1.5, z, 0, 0, -s * .12).add(rbox(.12, .2, .24, .03, 2), '#f0433a', s * 1.31, 1.5, z, 0, 0, -s * .12); }
    b.add(sph(.46), '#3b3644', -.75, 2.3, 1.45, 0, 0, 0, 1.1, .85, .9).add(new T3.ConeGeometry(.16, .3, 8), '#3b3644', -.75, 2.75, 1.45, PI).add(rbox(.9, .6, .12, .05), '#f7f5ee', 0, 1.45, 1.76).add(tor(.17, .05, PI * 1.6, 12), '#2f8f4e', 0, 1.45, 1.83);
    b.add(rbox(.5, .12, .7, .05), '#c98544', .8, 2.24, 1.4, 0, .5, .2).add(cyl(.12, .5, .12, 8), '#8fd9f2', .3, 2.3, 1.6, PI / 2, .6);
  }
});
Object.assign(TUR, {
  magdalena(b, t) { b.add(cyl(.85, .55, 1.1), '#7a5bd8', 0, .26, 0).add(sph(1.12), '#ffb1cf', 0, .6, 0, 0, 0, 0, 1, .5, 1).add(cyl(.34, .5), '#ffd3e4', 0, .4, .95, PI / 2); for (let i = 0; i < 12; i++) b.add(rbox(.07, .07, .2, .03, 2), ['#1f8fe0', '#ffc233', '#3cc45b'][i % 3], Math.sin(i * 2.4) * .8, .98 - (i % 3) * .06, Math.cos(i * 2.4) * .8, 0, i, 0); },
  cubo(b, t) { b.add(cyl(1.1, .85, .82), '#ffc233', 0, .42, 0).add(tor(.86, .08), '#f0433a', 0, .84, 0, PI / 2).add(tor(1.02, .06, PI), '#f7f5ee', 0, .3, 0, -.5).add(cyl(.32, .5), '#f0433a', 0, .4, .95, PI / 2); for (let i = 0; i < 5; i++) b.add(sph(.16, 8, 6), '#f7f5ee', Math.sin(i * 1.25 + .6) * 1, .42, Math.cos(i * 1.25 + .6) * 1, 0, 0, 0, 1, 1, .5); },
  dado(b, t) { b.add(rbox(1.75, .95, 1.75, .22), '#f7f5ee', 0, .46, 0).add(cyl(.32, .4), INK, 0, .42, .95, PI / 2); for (const s of [-1, 1]) for (const [y, z] of [[.22, -.45], [.46, 0], [.7, .45]]) b.add(sph(.13, 8, 6), INK, s * .87, y, z, 0, 0, 0, .3, 1, 1); for (const x of [-.5, .5]) for (const y of [.25, .68]) b.add(sph(.12, 8, 6), INK, x, y, -.87, 0, 0, 0, 1, 1, .3); },
  pinata(b, t) { ['#ff789f', '#ffc233', '#3cc45b', '#1f8fe0'].forEach((c, i) => b.add(cyl(1.05 - i * .1, .24), c, 0, .14 + i * .22, 0)); for (let i = 0; i < 6; i++) b.add(new T3.ConeGeometry(.2, .7, 8), ['#f0433a', '#7a5bd8'][i % 2], Math.sin(i * 1.05 + .5) * 1.25, .4, Math.cos(i * 1.05 + .5) * 1.25, Math.cos(i * 1.05 + .5) * PI / 2, 0, -Math.sin(i * 1.05 + .5) * PI / 2); b.add(cyl(.3, .4), '#ff789f', 0, .42, 1, PI / 2); }
});
// [nombre, dato que se lee, ...ajustes]
const BASE = {
  pura: { n: 'Olla exprés', hp: 142, sp: 10.5, tn: 2.6, dim: [1.25, 3.9], top: 2.12, ad: 1.12, col: '#dfe6ee', ab: 'pura' }, kiko: { n: 'Tostadora', hp: 132, sp: 14, tn: 3.6, dim: [1.1, 3.4], top: 1.92, ad: 1.49, col: '#ff8fb0', ab: 'kiko' },
  blanca: { n: 'Tetrabrik', hp: 142, sp: 8.3, tn: 2, dim: [1.5, 4.5], top: 2.27, ad: 2.25, col: '#ffffff', ab: 'blanca' }, gambin: { n: 'Lata', hp: 123, sp: 10.6, tn: 2.6, dim: [1.35, 4], top: 1.7, ad: 2.27, col: '#ffd34d', ab: 'gambin' },
  pato: { n: 'Pato de goma', hp: 130, sp: 10.4, tn: 3, dim: [1.4, 3.8], top: 2.3, ad: 1.94, col: '#ffd83d', ab: 'pompa' }, micro: { n: 'Microondas', hp: 150, sp: 8.6, tn: 2.2, dim: [1.45, 4], top: 2.18, ad: 2.17, col: '#dfe6ee', ab: 'ding' },
  coche: { n: 'Coche de cuerda', hp: 122, sp: 14.8, tn: 2.9, dim: [1.2, 4], top: 1.92, ad: 1.38, col: '#f0433a', ab: 'kiko' }, bloques: { n: 'Bloques', hp: 145, sp: 9.6, tn: 2.5, dim: [1.4, 4], top: 1.86, ad: 1.82, col: '#1f8fe0', ab: 'piezas' },
  super: { n: 'Carrito del súper', hp: 128, sp: 12.6, tn: 4.4, dim: [1.35, 3.9], top: 2, ad: 1.67, col: '#ff8a1f', ab: 'kiko' }, furgo: { n: 'Furgoneta de churros', hp: 154, sp: 9.2, tn: 2.4, dim: [1.4, 4.3], top: 2.24, ad: 2.25, col: '#8dd8c8', ab: 'pura' },
  banera: { n: 'Bañera', hp: 136, sp: 9.8, tn: 2.7, dim: [1.4, 4], top: 1.9, ad: 1.91, col: '#ff9fc0', ab: 'pompa' }, basura: { n: 'Contenedor', hp: 152, sp: 8.4, tn: 2.1, dim: [1.5, 4], top: 2.26, ad: 2.16, col: '#2f8f4e', ab: 'blanca' }
};
const TORRE = {   // asiento del piloto, altura y avance del cañón
  pura: { n: 'Tapa de olla', hp: 0, tt: 5, m: [.5, .38, .95] }, kiko: { n: 'Huevera', hp: -5, tt: 6.5, m: [.42, .34, .75] }, blanca: { n: 'Queso', hp: 10, tt: 4, m: [.72, .42, 1.1] }, gambin: { n: 'Medio limón', hp: 0, tt: 5, m: [.5, .38, .8] },
  magdalena: { n: 'Magdalena', hp: 5, tt: 4.6, m: [.95, .4, 1.05] }, cubo: { n: 'Cubo de playa', hp: 12, tt: 3.8, m: [.6, .4, 1.05] }, dado: { n: 'Dado', hp: 8, tt: 4.4, m: [.85, .42, 1] }, pinata: { n: 'Piñata', hp: -8, tt: 7, m: [.8, .42, 1.1] }
};
const GUN = {   // w: lo que frena; rng: distancia a la que la usa la máquina
  pura: { n: 'Sartén', dmg: 26, re: 1.5, sh: 50, w: .05, rng: 15, len: GUN0.pura[0], f: GUN0.pura[1] }, kiko: { n: 'Pajita', dmg: 14, re: .85, sh: 54, w: 0, rng: 10, len: GUN0.kiko[0], f: GUN0.kiko[1] },
  blanca: { n: 'Botella de leche', dmg: 32, re: 1.9, sh: 44, w: .08, rng: 14, len: GUN0.blanca[0], f: GUN0.blanca[1] }, gambin: { n: 'Pimentero', dmg: 44, re: 2.3, sh: 72, w: .1, rng: 26, len: GUN0.gambin[0], f: GUN0.gambin[1] },
  agua: { n: 'Pistola de agua', dmg: 11, re: .62, sh: 44, w: 0, rng: 9, len: 1.9, f: b => b.add(cyl(.2, 1.3), '#3cc45b', 0, 0, .65, PI / 2).add(cyl(.12, .4), '#ff8a1f', 0, 0, 1.5, PI / 2).add(cyl(.17, .14), '#ff8a1f', 0, 0, 1.75, PI / 2).add(sph(.34), '#8fd9f2', 0, .42, .5, 0, 0, 0, .9, 1, 1.3) },
  batidora: { n: 'Batidora', dmg: 7, re: .45, sh: 50, w: .02, rng: 9, len: 2.2, f: b => { b.add(cyl(.26, .8), '#f7f5ee', 0, 0, .4, PI / 2).add(cyl(.28, .14), '#f0433a', 0, 0, .7, PI / 2); for (const s of [-1, 1]) { b.add(cyl(.04, .6, .04, 6), '#c9d2dc', s * .15, 0, 1.05, PI / 2); for (const r of [0, PI / 2]) b.add(tor(.2, .03, PI * 2, 14), '#c9d2dc', s * .17, 0, 1.75, r, PI / 2, 0, 2, 1, 1); } } },
  lapiz: { n: 'Lápiz', dmg: 34, re: 1.9, sh: 66, w: .06, rng: 20, len: 2.8, f: b => b.add(cyl(.22, 2, .22, 6), '#ffc233', 0, 0, 1.1, PI / 2).add(cyl(.22, .5, .05, 6), '#f3d9b0', 0, 0, 2.35, PI / 2).add(cyl(.09, .2, .02, 6), INK, 0, 0, 2.62, PI / 2).add(cyl(.24, .2), '#c9d2dc', 0, 0, .15, PI / 2) },
  rodillo: { n: 'Rodillo de amasar', dmg: 54, re: 2.6, sh: 46, w: .12, rng: 14, len: 2.6, f: b => b.add(cyl(.42, 1.7), '#d9a566', 0, 0, 1.15, PI / 2).add(cyl(.16, .5), '#8a5a32', 0, 0, 2.25, PI / 2).add(sph(.2, 10, 8), '#8a5a32', 0, 0, 2.5) },
  trompeta: { n: 'Trompeta', dmg: 21, re: 1.2, sh: 48, w: .03, rng: 13, len: 2.2, f: b => { b.add(cyl(.13, 1.6), '#ffd34d', 0, 0, .8, PI / 2).add(cyl(.5, .6, .14), '#ffd34d', 0, 0, 1.85, -PI / 2, 0, 0).add(tor(.3, .08), '#e0a82a', 0, -.1, .8, 0, PI / 2, 0, 1.4, 1, 1); for (let i = 0; i < 3; i++) b.add(cyl(.07, .3, .07, 8), '#f7f5ee', 0, .22, .55 + i * .22); } }
};
const RUEDA = {
  galletas: { n: 'Galletas', hp: 0, sp: 1, tn: 1 }, donuts: { n: 'Donuts', hp: 10, sp: .95, tn: 1 }, limones: { n: 'Limones', hp: 0, sp: 1.02, tn: .92 }, vinilos: { n: 'Vinilos', hp: -10, sp: 1.08, tn: 1 }, juguete: { n: 'De juguete', hp: -5, sp: .98, tn: 1.3 }, tapas: { n: 'Tapas de alcantarilla', hp: 14, sp: .94, tn: .98 }, pizza: { n: 'Pizzas', hp: 0, sp: 1, tn: 1 }, sandia: { n: 'Sandías', hp: 0, sp: 1, tn: 1 }
};
function wheels(b, k, team, w, l) {
  const guard = y => { for (const s of [-1, 1]) b.add(rbox(.95, .28, l * .98, .12), TEAM[team], s * w, y, 0); };
  for (const s of [-1, 1]) {
    const x = s * w, track = k === 'galletas' || k === 'donuts' || k === 'limones' || k === 'pizza' || k === 'sandia';
    if (track) { b.add(rbox(.8, 1.05, l, .5), '#4a3648', x, .55, 0); for (let i = 0; i < 7; i++) b.add(rbox(.86, .12, .2, .05, 2), '#2f2030', x, .06, (i - 3) * l * .125); } else b.add(rbox(.5, .4, l * .8, .15), '#4a3648', x, .75, 0);
    const disco = k === 'vinilos' || k === 'tapas', n = track ? 4 : disco ? 3 : 2;
    for (let i = 0; i < n; i++) {
      const z = (i - (n - 1) / 2) * l * (track ? .225 : n === 3 ? .31 : .58), X = x + s * (track ? .4 : .22), c = (g, col, dx = 0, y = .5) => b.add(g, col, X + s * dx, y, z, 0, 0, PI / 2); b.eje = [disco ? .62 : k === 'juguete' ? .68 : .5, z];
      if (k === 'galletas') { c(cyl(.4, .16, .4, 14), '#c98544'); c(cyl(.17, .2, .17, 8), '#5b3420', .02); for (let q = 0; q < 5; q++) b.add(sph(.06, 6, 5), '#5b3420', X + s * .09, .5 + Math.cos(q * 1.26 + i) * .29, z + Math.sin(q * 1.26 + i) * .29); }
      if (k === 'donuts') { b.add(tor(.28, .15, PI * 2, 16), '#d9a566', X, .5, z, 0, PI / 2, 0).add(tor(.28, .13, PI * 2, 16), i % 2 ? '#ff8fb8' : '#8a4b2c', X + s * .07, .5, z, 0, PI / 2, 0); for (let q = 0; q < 5; q++) b.add(rbox(.05, .05, .14, .02, 2), ['#ffd23f', '#8fd9f2', '#ffffff'][q % 3], X + s * .2, .5 + Math.cos(q * 1.26) * .28, z + Math.sin(q * 1.26) * .28, q); }
      if (k === 'pizza') { c(cyl(.43, .16, .43, 18), '#d99a4e'); c(cyl(.36, .2, .36, 18), '#ffd35e', .01); for (let q = 0; q < 5; q++) b.add(cyl(.08, .05, .08, 9), '#d8372e', X + s * .12, .5 + Math.cos(q * 1.26 + i) * .21, z + Math.sin(q * 1.26 + i) * .21, 0, 0, PI / 2); b.add(rbox(.05, .07, .1, .02, 2), '#3cab5b', X + s * .12, .5, z, .6); }
      if (k === 'sandia') { c(cyl(.43, .16, .43, 18), '#2f9e4f'); c(cyl(.38, .18, .38, 18), '#e9f7d0', .005); c(cyl(.33, .2, .33, 18), '#ff4f5e', .01); for (let q = 0; q < 6; q++) b.add(sph(.035, 6, 5), INK, X + s * .12, .5 + Math.cos(q * 1.05) * .19, z + Math.sin(q * 1.05) * .19, 0, 0, 0, .6, 1.4, 1); }
      if (k === 'limones') { c(cyl(.42, .16, .42, 16), '#ffd83d'); c(cyl(.34, .18, .34, 16), '#fff7c2', .01); for (let j = 0; j < 6; j++) b.add(rbox(.04, .28, .1, .02, 2), '#ffe14a', X + s * .1, .5 + Math.cos(j * 1.05) * .17, z + Math.sin(j * 1.05) * .17, j * 1.05); }
      if (k === 'vinilos') { c(cyl(.62, .16, .62, 22), '#2a2530', .1, .62); c(cyl(.24, .2), ['#ff789f', '#d9ff6b', '#8dd8c8'][i], .1, .62); b.add(tor(.43, .02), '#6a6474', X + s * .19, .62, z, 0, PI / 2, 0).add(rbox(.04, .3, .1, .02, 2), '#f7f5ee', X + s * .2, .75, z); }
      if (k === 'tapas') { c(cyl(.63, .2, .63, 22), '#8d97a8', .1, .62); c(cyl(.52, .22, .52, 20), '#4d5563', .1, .62); c(cyl(.11, .27, .11, 8), '#c9d2dc', .1, .62); for (let q = 0; q < 12; q++) { const r = q % 2 ? .39 : .25; b.add(rbox(.06, .11, .17, .02, 2), '#aab4c0', X + s * .21, .62 + Math.cos(q * .524) * r, z + Math.sin(q * .524) * r, q * .524); } }
      if (k === 'juguete') { c(cyl(.68, .55, .68, 18), '#35303d', .1, .68); c(cyl(.4, .6, .4, 14), i ? '#ffc233' : '#3cc45b', .1, .68); c(cyl(.14, .66, .14, 8), '#f7f5ee', .1, .68); for (let q = 0; q < 6; q++) b.add(rbox(.5, .14, .2, .05, 2), '#4d4757', X + s * .1, .68 + Math.cos(q * 1.05) * .66, z + Math.sin(q * 1.05) * .66, q * 1.05); }
    }
    b.eje = null;
  }
  guard(k === 'vinilos' || k === 'tapas' || k === 'juguete' ? 1.32 : 1.13);
}
const ADORNO = {
  nada: { n: 'Nada' }, molinillo: { n: 'Molinillo', f: b => { b.add(cyl(.05, 1.5, .05, 6), '#f7f5ee', 0, .7, 0); for (let i = 0; i < 4; i++) b.add(new T3.ConeGeometry(.24, .6, 4), ['#f0433a', '#ffc233', '#1f8fe0', '#3cc45b'][i], Math.sin(i * PI / 2) * .32, 1.5 + Math.cos(i * PI / 2) * .32, -.06, 0, 0, -i * PI / 2, 1, 1, .3); b.add(sph(.09, 8, 6), '#fff', 0, 1.5, -.16); } },
  sombrilla: { n: 'Sombrilla', f: b => { b.add(cyl(.05, 1.7, .05, 6), '#e9c27a', 0, .8, 0).add(sph(.08, 8, 6), '#e9c27a', 0, 1.9, 0); for (let i = 0; i < 8; i++) b.add(new T3.CylinderGeometry(.06, .9, .44, 3, 1, false, i * PI / 4, PI / 4), i % 2 ? '#ffffff' : '#ff789f', 0, 1.65, 0); } },
  vela: { n: 'Vela', f: b => b.add(cyl(.15, 1), '#8fd9f2', 0, .5, 0).add(tor(.15, .04), '#fff', 0, .4, 0, PI / 2 - .4).add(tor(.15, .04), '#fff', 0, .7, 0, PI / 2 - .4).add(sph(.17, 10, 8), '#ffb020', 0, 1.2, 0, 0, 0, 0, 1, 1.6, 1) },
  globo: { n: 'Globo', f: b => b.add(cyl(.02, 1.6, .02, 5), '#f7f5ee', 0, .8, 0).add(sph(.52), '#f0433a', 0, 2.1, 0, 0, 0, 0, 1, 1.18, 1).add(new T3.ConeGeometry(.1, .16, 8), '#f0433a', 0, 1.5, 0) },
  altavoz: { n: 'Altavoz', f: b => b.add(rbox(.8, 1.2, .6, .1), '#2a2530', 0, .6, 0).add(cyl(.27, .1), '#d9ff6b', 0, .42, -.31, PI / 2).add(cyl(.12, .14), '#2a2530', 0, .42, -.33, PI / 2).add(cyl(.15, .1), '#ff789f', 0, .92, -.31, PI / 2) },
  banderin: { n: 'Banderín', f: b => { b.add(cyl(.05, 1.8, .05, 6), '#f7f5ee', 0, .9, 0); for (let i = 0; i < 3; i++) b.add(rbox(.12, .5 - i * .12, .34, .03), ['#d9ff6b', '#ff789f', '#8dd8c8'][i], 0, 1.5, -.2 - i * .3); } },
  cuchara: { n: 'Cuchara', f: b => b.add(cyl(.06, 1.4, .06, 8), '#dfe6ee', 0, .7, 0, .15).add(sph(.32), '#dfe6ee', 0, 1.6, .12, .15, 0, 0, .8, 1.25, .35) },
  flamenco: { n: 'Flamenco', f: b => b.add(cyl(.07, .7, .07, 6), '#ff8a5c', 0, .35, 0).add(sph(.36), '#ff8fb8', 0, .85, 0, 0, 0, 0, .8, .8, 1.25).add(tor(.25, .08, PI, 10), '#ff8fb8', 0, 1.25, -.2, 0, PI / 2, PI / 2).add(sph(.16, 10, 8), '#ff8fb8', 0, 1.52, -.15).add(new T3.ConeGeometry(.08, .28, 8), INK, 0, 1.45, -.36, -2) },
  bola: { n: 'Bola de disco', f: b => { b.add(cyl(.05, .8, .05, 6), '#c9d2dc', 0, .4, 0).add(sph(.45, 12, 8), '#dfe6ee', 0, 1.15, 0); for (let i = 0; i < 20; i++) { const a = i * 2.4, y = 1 - i / 10; b.add(rbox(.13, .13, .06, .02, 2), ['#ff789f', '#8fd9f2', '#d9ff6b', '#fff'][i % 4], Math.sin(a) * Math.sqrt(1 - y * y) * .43, 1.15 + y * .43, Math.cos(a) * Math.sqrt(1 - y * y) * .43, 0, a, 0); } } },
  // Premios de migas
  micro: { n: 'Micrófono', f: b => { b.add(cyl(.05, 1.1, .05, 8), '#aab4c0', 0, .55, 0).add(cyl(.13, .55, .19, 14), '#7a5cff', 0, 1.25, -.06, -.35).add(sph(.29, 16, 12), '#dfe6ee', 0, 1.68, -.22).add(tor(.28, .05), '#d9ff6b', 0, 1.6, -.19, PI / 2 - .35); for (let i = 0; i < 9; i++) b.add(rbox(.05, .05, .05, .01, 2), '#6a7684', Math.sin(i * .7) * .28, 1.72 + (i % 3) * .06, -.22 - Math.cos(i * .7) * .28); } },
  helado: { n: 'Cucurucho', f: b => { b.add(new T3.ConeGeometry(.36, .95, 16), '#e0a458', 0, .55, 0, PI); for (let i = 0; i < 6; i++) b.add(rbox(.04, .75, .04, .01, 2), '#b9792f', Math.sin(i * 1.05) * .22, .62, Math.cos(i * 1.05) * .22, Math.cos(i * 1.05) * .36, 0, -Math.sin(i * 1.05) * .36); b.add(sph(.4), '#ff8fb8', 0, 1.18, 0).add(sph(.33), '#fff4df', 0, 1.62, 0).add(sph(.25), '#8fd6b0', 0, 1.98, 0).add(sph(.1, 10, 8), '#f0433a', 0, 2.24, 0).add(rbox(.12, .6, .12, .04), '#8a4b2c', .24, 1.95, .1, 0, 0, -.5); } },
  cinta: { n: 'Cinta de casete', f: b => { b.add(rbox(1.5, .95, .24, .09), '#ff789f', 0, .72, 0).add(rbox(1.24, .5, .27, .05), '#fff6df', 0, .8, 0).add(rbox(.8, .24, .3, .1), '#2a2530', 0, .76, 0).add(rbox(.9, .16, .3, .04), '#d94f78', 0, .32, 0); for (const s of [-1, 1]) for (const q of [-1, 1]) b.add(cyl(.09, .05, .09, 10), '#fff', s * .24, .76, q * .15, PI / 2); b.add(rbox(1.0, .06, .29, .01), '#1f8fe0', 0, .98, 0); } },
  zapatilla: { n: 'Zapatilla de baile', f: b => { b.add(rbox(.62, .16, 1.55, .08), '#fff', 0, .14, 0).add(rbox(.56, .42, 1.0, .18), '#f0433a', 0, .4, .22).add(sph(.31), '#f0433a', 0, .3, -.45, 0, 0, 0, .92, .75, 1.05).add(rbox(.5, .5, .46, .16), '#f0433a', 0, .72, .46).add(sph(.24, 12, 8), '#fff', 0, .24, -.62, 0, 0, 0, 1.1, .6, .8); for (let i = 0; i < 4; i++) b.add(rbox(.46, .06, .07, .03, 2), '#fff', 0, .62 - i * .05, .1 - i * .13); for (const s of [-1, 1]) b.add(rbox(.04, .2, .44, .02, 2), '#d9ff6b', s * .29, .42, .12, .5); } },
  pina: { n: 'Piña', f: b => { b.add(sph(.44), '#f2b632', 0, .66, 0, 0, 0, 0, 1, 1.35, 1); for (let y = 0; y < 5; y++) for (let i = 0; i < 9; i++) { const a = i * .698 + y * .35, h = .24 + y * .21, r = .44 * Math.sqrt(Math.max(.05, 1 - ((h - .66) / .6) ** 2)); b.add(new T3.ConeGeometry(.06, .09, 4), '#b9762a', Math.sin(a) * r, h, Math.cos(a) * r, Math.cos(a) * 1.5, 0, -Math.sin(a) * 1.5); } for (let i = 0; i < 9; i++) { const a = i * 1.4, t = i < 5 ? .55 : .2; b.add(new T3.ConeGeometry(.09, .72, 5), i % 2 ? '#3cc45b' : '#1f8d48', Math.sin(a) * t * .35, 1.5, Math.cos(a) * t * .35, Math.cos(a) * t, 0, -Math.sin(a) * t, 1, 1, .5); } } },
  guitarra: { n: 'Guitarra', f: b => { b.add(cyl(.46, .24, .46, 20), '#c8693a', 0, .48, 0, PI / 2).add(cyl(.35, .24, .35, 20), '#c8693a', 0, 1.02, 0, PI / 2).add(cyl(.17, .27, .17, 16), '#2a2530', 0, .86, 0, PI / 2).add(tor(.19, .03), '#fff6df', 0, .86, -.13).add(rbox(.15, 1.15, .1, .03), '#5a3420', 0, 1.75, -.05).add(rbox(.27, .34, .1, .05), '#2a2530', 0, 2.42, -.05).add(rbox(.36, .07, .08, .02), '#2a2530', 0, .36, -.13); for (const s of [-1, 0, 1]) b.add(rbox(.015, 1.95, .015, .004, 2), '#fff', s * .045, 1.35, -.17); for (const s of [-1, 1]) for (let i = 0; i < 2; i++) b.add(sph(.05, 6, 5), '#f2c230', s * .17, 2.33 + i * .16, -.05); } },
  cactus: { n: 'Cactus', f: b => { b.add(cyl(.3, .42, .38, 14), '#d9643f', 0, .22, 0).add(cyl(.42, .12, .42, 14), '#e8794f', 0, .44, 0).add(sph(.29), '#3cab5b', 0, .98, 0, 0, 0, 0, 1, 2.1, 1); for (const s of [-1, 1]) b.add(cyl(.11, .34, .11, 10), '#3cab5b', s * .36, .9 + s * .14, 0, 0, 0, PI / 2).add(sph(.13, 10, 8), '#3cab5b', s * .52, 1.05 + s * .14, 0, 0, 0, 0, 1, 1.9, 1); for (let i = 0; i < 16; i++) { const a = i * 2.4, y = .7 + (i % 6) * .15; b.add(new T3.ConeGeometry(.025, .1, 4), '#fff6df', Math.sin(a) * .29, y, Math.cos(a) * .29, Math.cos(a) * 1.5, 0, -Math.sin(a) * 1.5); } b.add(sph(.14, 10, 8), '#ff789f', .05, 1.62, 0).add(sph(.07, 8, 6), '#ffd23f', .05, 1.73, 0); } },
  sifon: { n: 'Sifón', f: b => { b.add(cyl(.38, 1.0, .36, 18), '#8fd9f2', 0, .55, 0).add(sph(.36), '#8fd9f2', 0, 1.05, 0, 0, 0, 0, 1, .7, 1).add(cyl(.17, .24, .15, 14), '#dfe6ee', 0, 1.4, 0).add(rbox(.2, .2, .5, .06), '#dfe6ee', 0, 1.58, -.1).add(cyl(.05, .4, .05, 8), '#dfe6ee', 0, 1.42, -.38).add(rbox(.12, .08, .62, .03), '#f0433a', 0, 1.76, .1, .25).add(cyl(.395, .34, .385, 18), '#fff6df', 0, .58, 0).add(sph(.12, 10, 8), '#f0433a', 0, .6, -.36, 0, 0, 0, 1, 1, .4); } },
  gramola: { n: 'Gramola', f: b => { b.add(rbox(1.15, 1.2, .6, .12), '#8a3a2a', 0, .62, 0).add(cyl(.57, .6, .57, 24), '#8a3a2a', 0, 1.2, 0, PI / 2).add(tor(.48, .06, PI), '#ffd23f', 0, 1.2, -.32).add(tor(.38, .05, PI), '#ff789f', 0, 1.2, -.32).add(tor(.29, .05, PI), '#8dd8c8', 0, 1.2, -.32).add(rbox(.62, .34, .1, .05), '#fff6df', 0, 1.02, -.3).add(rbox(.8, .5, .08, .05), '#2a2530', 0, .46, -.3); for (const s of [-1, 1]) b.add(cyl(.07, .95, .07, 10), '#d9ff6b', s * .5, .68, -.3); for (let i = 0; i < 4; i++) b.add(rbox(.7, .035, .03, .01, 2), '#f2c230', 0, .3 + i * .11, -.35); b.add(cyl(.16, .03, .16, 16), '#2a2530', 0, 1.3, -.33, PI / 2).add(cyl(.05, .04, .05, 10), '#f0433a', 0, 1.3, -.34, PI / 2); } },
  // Premios de la vitrina
  pato: { n: 'Patito', f: b => b.add(sph(.46), '#ffd23f', 0, .4, 0, 0, 0, 0, 1, .75, 1.25).add(sph(.32), '#ffd23f', 0, .98, -.24).add(sph(.16, 10, 8), '#ff8a1f', 0, .93, -.56, 0, 0, 0, 1.2, .45, 1).add(new T3.ConeGeometry(.18, .4, 8), '#ffd23f', 0, .6, .6, .9).add(sph(.06, 8, 6), INK, -.17, 1.08, -.47).add(sph(.06, 8, 6), INK, .17, 1.08, -.47) },
  palmera: { n: 'Palmera', f: b => { b.add(cyl(.09, 1.3, .15, 8), '#a5652c', 0, .65, 0, 0, 0, .1); for (let i = 0; i < 7; i++) { const a = i * .9; b.add(sph(.4, 10, 6), i % 2 ? '#3cc45b' : '#2aa84a', Math.sin(a) * .42 - .06, 1.36 - (i % 2) * .06, Math.cos(a) * .42, 0, a, 0, .38, .22, 1.35); } for (const s of [-1, 1]) b.add(sph(.13, 8, 6), '#7a4c28', s * .12 - .06, 1.2, -.14); } },
  dona: { n: 'Rosquilla', f: b => { b.add(cyl(.05, .6, .05, 6), '#f7f5ee', 0, .3, 0).add(tor(.46, .24), '#d9963f', 0, 1.15, 0).add(tor(.46, .2), '#ff789f', 0, 1.15, -.08); for (let i = 0; i < 12; i++) b.add(rbox(.05, .14, .05, .02, 2), ['#fff', '#d9ff6b', '#1f8fe0'][i % 3], Math.sin(i * .52) * .46, 1.15 + Math.cos(i * .52) * .46, -.28, 0, 0, i * 1.7); } },
  tarta: { n: 'Tarta de pisos', f: b => { for (let i = 0; i < 3; i++) { const r = .62 - i * .17, y = .2 + i * .4; b.add(cyl(r, .36), ['#ff8fb8', '#fff6df', '#8dd8c8'][i], 0, y, 0); for (let k = 0; k < 9 - i * 2; k++) { const a = k * PI * 2 / (9 - i * 2); b.add(sph(.09, 8, 6), '#ffffff', Math.sin(a) * r, y + .18, Math.cos(a) * r); } } b.add(sph(.14, 10, 8), '#f0433a', 0, 1.34, 0); } },
  cohete: { n: 'Cohete', f: b => { b.add(cyl(.27, 1, .3), '#f7f5ee', 0, .85, 0).add(new T3.ConeGeometry(.28, .5, 14), '#f0433a', 0, 1.6, 0).add(cyl(.13, .1), '#1f8fe0', 0, 1.05, -.27, PI / 2).add(new T3.ConeGeometry(.17, .4, 8), '#ffb020', 0, .16, 0, PI); for (let i = 0; i < 3; i++) b.add(rbox(.08, .5, .34, .03), '#f0433a', Math.sin(i * 2.09) * .36, .5, Math.cos(i * 2.09) * .36, 0, i * 2.09, 0); } },
  trofeo: { n: 'Trofeo', f: b => { b.add(rbox(.6, .3, .6, .06), '#3b3644', 0, .15, 0).add(cyl(.09, .4, .14), '#f2c230', 0, .5, 0).add(cyl(.44, .6, .2), '#f2c230', 0, .98, 0); for (const s of [-1, 1]) b.add(tor(.2, .05), '#f2c230', s * .46, 1.02, 0); b.add(new T3.OctahedronGeometry(.17), '#ffffff', 0, 1, -.38, 0, 0, 0, 1, 1, .4); } },
  corona: { n: 'Corona de churros', f: b => { b.add(tor(.5, .15), '#d9963f', 0, .5, 0, PI / 2); for (let i = 0; i < 7; i++) { const a = i * PI * 2 / 7; b.add(cyl(.09, .62, .11, 7), i % 2 ? '#d9963f' : '#e8ae5c', Math.sin(a) * .5, .85, Math.cos(a) * .5).add(sph(.11, 8, 6), ['#f0433a', '#1f8fe0', '#d9ff6b'][i % 3], Math.sin(a) * .5, 1.22, Math.cos(a) * .5); } } }
};
const PINTURA = { fabrica: { n: 'De fábrica' }, chicle: { n: 'Chicle', c: '#ff8fb8' }, menta: { n: 'Menta', c: '#7fd6b8' }, mostaza: { n: 'Mostaza', c: '#e3a92b' }, tomate: { n: 'Tomate', c: '#e5493a' }, uva: { n: 'Uva', c: '#8a63d2' }, cielo: { n: 'Cielo', c: '#5fb3e8' }, regaliz: { n: 'Regaliz', c: '#3b3644' }, acido: { n: 'Ácido', c: '#c9ee5a' }, rosa: { n: 'Rosa DANZ', c: '#ff5f8f' }, oro: { n: 'Oro', c: '#f2c230' }, turquesa: { n: 'Turquesa', c: '#1fc4c9' }, sandia: { n: 'Sandía', c: '#ff5a5f' }, lavanda: { n: 'Lavanda', c: '#b9a4ff' }, plata: { n: 'Plata', c: '#cdd6df' }, aceituna: { n: 'Aceituna', c: '#8fa03a' }, melon: { n: 'Melón', c: '#ffa861' }, nata: { n: 'Nata', c: '#fff4df' }, berenjena: { n: 'Berenjena', c: '#5a2f63' }, cafe: { n: 'Café', c: '#7a4c33' }, marino: { n: 'Azul marino', c: '#23407a' }, cobre: { n: 'Cobre', c: '#c8693a' } };
const DIBUJO = { liso: { n: 'Liso' }, llamas: { n: 'Llamas', d: 1 }, cebra: { n: 'Cebra', d: 2 }, camuflaje: { n: 'Camuflaje', d: 3 }, cuadros: { n: 'Cuadros', d: 4 }, grafiti: { n: 'Grafiti', d: 5 }, lunares: { n: 'Lunares', d: 6 }, rayas: { n: 'Rayas', d: 7 }, notas: { n: 'Notas', d: 8 }, corazones: { n: 'Corazones', d: 9 }, estrellas: { n: 'Estrellas', d: 10 }, mantel: { n: 'Mantel', d: 11 } };
// La placa solo lleva un número o el nombre del personaje: nada de texto libre en las partidas en directo
const PLACA = { nada: { n: 'Sin placa' }, nombre: { n: 'Mi nombre' } }; for (let i = 0; i < 100; i++) PLACA['n' + i] = { n: 'Número ' + i };
// La vitrina: premios por estrellas de los episodios, por misiones de episodio pasadas y por días jugados. Ninguno es mejor en todo
// Migas: lo que deja cualquier partida acabada. Solo adornan
const MIGAS = [[2, 'a:micro'], [5, 'p:aceituna'], [9, 'd:lunares'], [13, 'a:helado'], [18, 'p:melon'], [23, 'w:pizza'], [29, 'd:rayas'], [35, 'a:cinta'], [42, 'p:nata'], [49, 'a:zapatilla'], [57, 'd:notas'], [65, 'p:berenjena'], [74, 'a:pina'], [83, 'd:corazones'], [92, 'p:cafe'], [102, 'w:sandia'], [112, 'a:guitarra'], [123, 'd:estrellas'], [134, 'p:marino'], [146, 'a:cactus'], [158, 'd:mantel'], [171, 'p:cobre'], [185, 'a:sifon'], [200, 'a:gramola']];
const VITRINA = { migas: MIGAS, misiones: [[1, 'n:nombre'], [3, 'd:llamas'], [5, 'h:super'], [8, 'd:cuadros'], [12, 'w:tapas'], [16, 'h:furgo'], [20, 'd:cebra'], [26, 'h:banera'], [32, 'd:camuflaje'], [40, 'h:basura'], [50, 'd:grafiti']], estrellas: [[15, 'a:palmera'], [40, 'p:turquesa'], [80, 'a:dona'], [130, 'p:lavanda'], [200, 'a:trofeo'], [260, 'p:plata'], [320, 'a:corona']], sellos: [[3, 'a:pato'], [7, 'p:sandia'], [15, 'a:tarta'], [30, 'a:cohete']] };
const PIEZAS = { h: ['Base', BASE], t: ['Torreta', TORRE], g: ['Cañón', GUN], w: ['Ruedas', RUEDA], a: ['Adorno', ADORNO], p: ['Pintura', PINTURA], d: ['Dibujo', DIBUJO], n: ['Placa', PLACA] };
const LIBRES = { h: ['pura', 'kiko', 'blanca', 'gambin'], t: ['pura', 'kiko', 'blanca', 'gambin'], g: ['pura', 'kiko', 'blanca', 'gambin'], w: ['galletas'], a: ['nada'], p: ['fabrica'], d: ['liso'], n: ['nada'] };
const serie = k => ({ h: k, t: k, g: k, w: 'galletas', a: 'nada', p: 'fabrica', d: 'liso', n: 'nada' });
const TRUCO = {
  pura: { abl: 'Croquetón', ablText: 'el siguiente disparo revienta media mesa', cd: 12, use: '¡Croquetón va!' }, kiko: { abl: 'Modo muelle', ablText: 'turbo que embiste y hace daño', cd: 10, use: '¡Pista, que voy!' },
  blanca: { abl: 'Buena leche', ablText: 'escudo unos segundos y recupera vida', cd: 16, use: '¡Calcio a tope!' }, gambin: { abl: 'Salsa brava', ablText: 'deja un charco que quema y frena', cd: 11, use: '¡Pica, pica!' },
  pompa: { abl: 'Pompas', ablText: 'escudo corto para ti y tus aliados cercanos', cd: 15, use: '¡Pompas para todos!' }, ding: { abl: '¡Ding!', ablText: 'onda que golpea y frena a quien esté cerca', cd: 13, use: '¡Ding!' }, piezas: { abl: 'Reconstruir', ablText: 'repara 35 de vida a todo el equipo', cd: 16, use: '¡Encajad las piezas!' }
};
function statsOf(L) { const H = BASE[L.h], T = TORRE[L.t], G = GUN[L.g], W = RUEDA[L.w]; return { ...(H.sp > 12 ? { acc: 32, fre: 40 } : H.sp < 9 ? { acc: 17, fre: 24 } : { acc: 23, fre: 32 }), hp: H.hp + T.hp + W.hp, speed: H.sp * W.sp * (1 - G.w), turn: H.tn * W.tn, reload: G.re, dmg: G.dmg, shell: G.sh, rng: G.rng, tt: T.tt, ab: H.ab, ...TRUCO[H.ab] }; }

// Placa a los dos lados y detrás. Un material por texto, compartido
const rotulos = {}, PLG = new T3.PlaneGeometry(1.3, .56);
function placa(x, [w, l]) {
  const m = rotulos[x] || (rotulos[x] = (() => { const c = document.createElement('canvas'), k = c.getContext('2d'), t = new T3.CanvasTexture(c); c.width = 256; c.height = 110; const pinta = () => { k.fillStyle = INK; k.fillRect(0, 0, 256, 110); k.fillStyle = '#f7f5ee'; k.fillRect(8, 8, 240, 94); k.fillStyle = INK; k.textAlign = 'center'; k.textBaseline = 'middle'; let q = 84; do k.font = q + 'px Anton, Impact, sans-serif'; while (k.measureText(x).width > 222 && (q -= 4) > 16); k.fillText(x, 128, 60); t.needsUpdate = true; }; pinta(); if (document.fonts && document.fonts.load) document.fonts.load('40px Anton').then(pinta, () => {}); return new T3.MeshBasicMaterial({ map: t }); })());
  return [[w + .7, 1.22, 0, PI / 2], [-w - .7, 1.22, 0, -PI / 2], [0, 1, -l / 2 - .28, PI]].map(([a, y, z, r]) => { const e = new T3.Mesh(PLG, m); e.position.set(a, y, z); e.rotation.y = r; const f = solid(geo('placa', b => b.add(rbox(1.34, .6, .2, .05, 2), INK, 0, 0, -.11)), { line: false }); e.add(f); return e; });
}

function tankModel(L, team, pilot) {
  const g = new T3.Group(), body = new T3.Group(), tur = new T3.Group(), gun = new T3.Group(), crew = new T3.Group(), H = BASE[L.h], col = PINTURA[L.p].c || H.col, mt = pinturas(DIBUJO[L.d] && DIBUJO[L.d].d), o1 = { mat: mt.M, lin: mt.L };
  body.add(solid(geo('h' + L.h + team + L.w + col, b => { wheels(b, L.w, team, ...H.dim); b.tinta = col; HULL[L.h](b, team, col); b.tinta = ''; b.add(cyl(.05, 1.5, .05, 6), '#f7f5ee', H.dim[0] - .35, H.top + .1, -H.dim[1] * .4).add(rbox(.07, .5, .95, .03), TEAM[team], H.dim[0] - .35, H.top + .58, -H.dim[1] * .4 - .5); }), o1));
  if (ADORNO[L.a].f) { const a = solid(geo('a' + L.a, ADORNO[L.a].f), o1); a.position.set(-.82, H.ad, -1.35); body.add(a); }
  if (L.n && L.n !== 'nada') body.add(...placa(L.n === 'nombre' ? pilot.n : L.n.slice(1), H.dim));
  const [seat, gy, gz] = TORRE[L.t].m, G = GUN[L.g]; tur.position.y = H.top; tur.add(solid(geo('t' + L.t + team, b => TUR[L.t](b, team)), o1)); gun.position.set(0, gy, gz); gun.add(solid(geo('g' + L.g, G.f), o1)); tur.add(gun);
  crew.position.set(0, seat, -.12); const eyes = new T3.Group();
  if (pilot.cara && !pilot.img) { const [l, f, o, y] = escultura(pilot); for (const q of l) crew.add(solid(q, o1)); if (f) crew.add(solid(f, { mat: mt.M, line: false })); eyes.position.y = y; if (o) eyes.add(solid(o, { flat: true })); }
  else { const [cg, eg, ey] = pilotGeo(pilot); crew.add(solid(cg, o1)); eyes.position.y = ey; if (pilot.img) for (const q of avatar(pilot.img)) { q.userData.foto = 1; crew.add(q); } else if (eg) eyes.add(solid(eg, { flat: true })); }
  // Guantes: solo salen para bailar
  // (los esculpidos ya traen las suyas)
  const manos = (pilot.cara && !pilot.img ? [] : [-1, 1]).map(s => { const q = solid(geo('guante', b => { b.add(sph(.24, 12, 9), '#ffffff').add(cyl(.17, .14), '#ff789f', 0, -.24, 0); for (let i = -1; i < 2; i++) b.add(sph(.1, 8, 6), '#ffffff', i * .14, .2, 0); }), o1); q.position.set(s * .95, .5, .2); q.visible = false; crew.add(q); return q; });
  crew.add(eyes); tur.add(crew); body.add(tur); g.add(body);
  // Aro del color del equipo en el suelo: se sabe quién es quién de un vistazo
  const ring = new T3.Mesh(AROG, new T3.MeshBasicMaterial({ color: TEAM[team], transparent: true, opacity: .62, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -6, polygonOffsetUnits: -6 })); ring.rotation.x = -PI / 2; ring.position.y = .1; g.add(ring);
  const pie = new T3.Mesh(PIEG, new T3.MeshBasicMaterial({ color: INK, transparent: true, opacity: .3, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -5, polygonOffsetUnits: -5 })); pie.rotation.x = -PI / 2; pie.position.y = .08; pie.visible = false; g.add(pie);
  const lineas = []; body.traverse(o => { if (o.material && o.material.side === T3.BackSide) lineas.push(o); });
  return { g, pie, body, tur, gun, crew, eyes, manos, lineas, mt, seat, top: H.top, muzzle: G.len + gz, gunY: H.top + gy };
}
const PIEG = new T3.CircleGeometry(2.4, 24), AROG = new T3.RingGeometry(2.75, 3.05, 36);
