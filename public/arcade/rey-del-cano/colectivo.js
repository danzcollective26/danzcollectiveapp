// Los doce del colectivo: aspecto, carácter, ventajas, puntos flacos y poder propio.
// Todos reparten 10 puntos entre velocidad, tiro y regate; m son sus ventajas y pegas pequeñas.
// No enumerables: funcionan en el partido, pero no salen entre las habilidades del creador de equipos.
Object.entries({
  hilo: ['Hilvanado', 'Cose al suelo al rival más cercano.', '#8fd9f2'], bajonazo: ['Bajonazo', 'La onda de su bajo aparta a los que tiene cerca.', '#ff789f'],
  capas: ['Capa a capa', 'Imprime un muro delante de su portería durante 5 segundos.', '#ff8a1f'], cohete: ['Despegue', 'Sale lanzado con el balón y nadie se lo quita.', '#ff5a3d'],
  soborno: ['Soborno', 'El rival que lleva el balón se lo regala.', '#8fd48a'], oculto: ['Infiltrado', 'Desaparece con el balón durante unos segundos.', '#c9b8ff'],
  corten: ['¡Corten!', 'Los rivales se mueven a cámara lenta.', '#dfe6ee'], patada: ['¡Esto es DANZ!', 'Una patada que tumba a los que tiene delante.', '#ffd34d'],
  mazazo: ['Mazazo', 'Su próximo tiro va con mazo: cuesta mucho pararlo.', '#ffc233'], hacha: ['Hachazo', 'Su próximo tiro hace una curva imposible.', '#c98a4a'],
  gigante: ['Tú no entras', 'Se hace gigante bajo palos durante 6 segundos.', '#7fe0a0'], lag: ['Lag', 'Se teletransporta: con balón, adelante; sin él, hasta quien lo lleva.', '#3cc4ff'],
}).forEach(([k, [n, dd, c]]) => Object.defineProperty(HABS, k, { value: { n, dd, c } }));

const COLECTIVO = [
  ['juanfranela', 'Juanfranela', 'El sastre', 'Regate', 'Tiro', 3, 2, 5, 'hilo', { robo: .02 }, { a: 1, c: 1, piel: 0, pelo: 'corto', cp: 0, cb: 'bigote', toc: 'gorro', ex: 'corbata', k: 10, bz: 'munequera', ge: 'pillo', na: 'larga', f: 'baile' }, ['Te tomo medidas.', 'Te queda grande.']],
  ['chichabass', 'Chicha-Bass', 'El de los graves', 'Flow', 'Velocidad', 2, 4, 4, 'bajonazo', { flow: 1.35, aguante: .05 }, { a: 1, c: 2, piel: 1, pelo: 'degradado', cp: 1, toc: 'cascos', ex: 'guitarra', k: 1, ge: 'grito', ma: 'cuadrada', cb: 'sombra', f: 'baile' }, ['Sube eso.', 'Fuera de tempo.']],
  ['jokannon', 'Jokannon', 'El que lo imprime todo', 'Defensa', 'Tiro', 4, 2, 4, 'capas', { robo: .03 }, { a: 1, c: 0, piel: 0, pelo: 'punta', cp: 0, cb: 'barba', cara: 'gafas', tr: 'larga', k: 3, bz: 'reloj', ge: 'sonrisa', f: 'robot' }, ['Capa a capa, colega.', 'A la primera, sin soportes.']],
  ['luismisil', 'Luismísil', 'El que siempre va tarde', 'Velocidad', 'Defensa', 5, 2, 3, 'cohete', { robo: -.05 }, { a: 1, c: 0, piel: 1, pelo: 'rizos', cp: 0, cb: 'perilla', cara: 'sol', ex: 'mochila', k: 9, ge: 'grito', f: 'avion' }, ['¡YEEEEEPOOOO!', '¡Impacto confirmado!']],
  ['msm', 'M$M', 'El que paga la ronda', 'Pase', 'Velocidad', 2, 4, 4, 'soborno', { pase: 1.18, aguante: .03 }, { a: 1, c: 4, piel: 1, pelo: 'corto', cp: 0, cb: 'barba', cara: 'nada', ex: 'cadena', tr: 'chandal', k: 4, bz: 'reloj', ge: 'pillo', ma: 'redonda', f: 'siesta' }, ['¿Cuánto vale tu derrota?', 'Quédese con el cambio.']],
  ['ron007', 'Ron007', 'El agente', 'Regate', 'Fuerza', 3, 3, 4, 'oculto', { aguante: -.02, robo: .04 }, { a: 2, c: 0, piel: 0, pelo: 'mono', cp: 1, cb: 'perilla', tr: 'esmoquin', ge: 'serio', ma: 'fina', ce: 'partida', f: 'corazon' }, ['Agitado, no mezclado.', 'Archivado.']],
  ['cosanostra', 'Cosa Nostra', 'El director', 'Portería', 'Velocidad', 2, 4, 4, 'corten', { porta: .06 }, { a: 1, c: 2, piel: 1, pelo: 'corto', cp: 0, cb: 'larga', tr: 'larga', k: 11, ex: 'bufanda', toc: 'nada', ge: 'serio', na: 'patata', ce: 'gruesas', f: 'siesta' }, ['Esto es cosa nuestra.', 'Y… ¡corten!']],
  ['leonidas', 'Leónidas', 'El espartano', 'Robo', 'Regate', 4, 4, 2, 'patada', { robo: .05 }, { a: 2, c: 3, piel: 1, pelo: 'flequillo', cp: 1, toc: 'vikingo', cara: 'sol', ex: 'capa', tr: 'sinmangas', k: 0, ge: 'grito', ma: 'cuadrada', f: 'flexiones' }, ['¡Esto es DANZ!', 'Hoy cenamos en la pista.']],
  ['bauldozer', 'Bauldozer', 'El que lo monta', 'Tiro', 'Velocidad', 2, 5, 3, 'mazazo', { aguante: .09 }, { a: 1, c: 2, piel: 1, pelo: 'corto', cp: 0, cb: 'mostacho', toc: 'casco', k: 0, bz: 'venda', ge: 'pillo', na: 'patata', f: 'rodillas' }, ['Esto lo monto yo.', 'Hecho a medida.']],
  ['tomyhawk', 'Tomyhawk', 'El del hacha', 'Tiro', 'Defensa', 3, 4, 3, 'hacha', { robo: -.02, aguante: .07 }, { a: 1, c: 3, piel: 2, pelo: 'punta', cp: 1, cb: 'barba', cara: 'pintura', tr: 'sinmangas', k: 4, bz: 'tatuaje', ge: 'serio', ma: 'cuadrada', f: 'voltereta' }, ['Afilando el lanzamiento.', 'Corte final.']],
  ['monolito', 'Monolito', 'El portero de la sala', 'Portería', 'Regate', 3, 5, 2, 'gigante', { porta: .08 }, { a: 4, c: 3, piel: 2, pelo: 'degradado', cp: 0, cb: 'sombra', tr: 'larga', k: 11, ge: 'serio', ma: 'cuadrada', ce: 'gruesas', na: 'chata', f: 'robot' }, ['Tú no entras.', 'Hoy no.']],
  ['alpixel', 'Alpixel', 'El de los videojuegos', 'Regate', 'Fuerza', 4, 2, 4, 'lag', { aguante: -.05 }, { a: 0, c: 0, piel: 0, pelo: 'flequillo', cp: 1, mx: 7, cara: 'visor', toc: 'cascos', tr: 'chandal', k: 8, oj: 'grandes', ge: 'lengua', f: 'robot' }, ['No es un bug, es una feature.', 'Rival no encontrado.']],
].map(([id, n, mote, fuerte, flojo, v, s, r, h, m, look, frases]) => ({ id, n, mote, fuerte, flojo, h, m, frases, j: { ...normalizar({ j: [{ t: 'barrio', n, v, s, r, ...look }] }).j[0], n, h } }));
const DEL = id => COLECTIVO.find(c => c.id === id);
// Cuarteto listo para jugar; quien va primero es el portero.
function bandaColectivo(ids) {
  const cs = ids.map(DEL), e = { n: 'El Colectivo', l: 'Doce colegas y un local que recuperar.', c1: 11, c2: 9, d: 'rayo', p: 0, cs: -1, pt: 'DANZ', j: cs.map(c => c.j) }, b = montar(e, 'colectivo', 'Colectivo');
  b.jugadores.forEach((j, i) => { j.m = cs[i].m; j.frase = () => uno(cs[i].frases); }); return b;
}
// Lo mismo, mezclando el equipo propio (m0 a m3) con quien se le haya unido.
function bandaHistoria(ids, e) {
  const b = montar({ ...e, j: ids.map(x => DEL(x) ? DEL(x).j : e.j[x[1]]) }, 'mio');
  b.jugadores.forEach((j, i) => { const c = DEL(ids[i]); if (c) { j.m = c.m; j.frase = () => uno(c.frases); } }); return b;
}
if (typeof module !== 'undefined') module.exports = { COLECTIVO };
