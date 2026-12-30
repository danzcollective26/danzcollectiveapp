// La gente del backstage. Nadie lleva cara (solo Juanfranela): se les distingue por la cabeza. Cada cual tiene un tiro propio.
export const TIROS = {
  canon: { name: 'Tiro fuerte', say: 'Trallazo que aparta a quien pille. Solo puede pararlo el portero.', color: '#ff7a4a' },
  efecto: { name: 'Rosca', say: 'La bola coge efecto y busca el palo libre.', color: '#ba9efa' },
  banda: { name: 'Por banda', say: 'Rebota en la pared y entra por el otro lado.', color: '#ffd24a' },
  colocado: { name: 'Colocado', say: 'Ajustado al palo que deja libre el portero.', color: '#8dd8c8' },
  latigazo: { name: 'Latigazo', say: 'Durante 6 segundos chutas sin armar la pierna y siempre fuerte.', color: '#ff789f' },
  vaselina: { name: 'Vaselina', say: 'La bola pasa volando por encima de todos y cae ante el portero.', color: '#6fd0ff' },
};
const p = (id, name, ord, look, good, bad) => ({ id, name, ord, look, good, bad });
// look: skin (color del muñeco), head (piezas de escultura.js), cap, accent, hair, glass, gold; face solo en Juanfranela
export const GENTE = [
  p('juanfranela', 'Juanfranela', 'efecto', { skin: '#e3ab84', hair: '#2a1a12', cap: '#d8452f', accent: '#d9ff6b', face: true, head: ['gorro', 'corbata'] }, 'Te tomo medidas.', 'Eso era de otra talla.'),
  p('chicha', 'Chicha-Bass', 'latigazo', { skin: '#7a5cc9', accent: '#ff789f', head: ['lisa', 'cascosA', 'cascosB', 'cascosC'] }, 'Sube eso.', 'Fuera de tempo.'),
  p('jokannon', 'Jokannon', 'colocado', { skin: '#ff8a3c', hair: '#23232a', head: ['lisa', 'corto', 'gafas'] }, 'Capa a capa, colega.', 'Ha fallado la primera capa.'),
  p('luismisil', 'Luismísil', 'canon', { skin: '#f3f0e8', accent: '#e8402c', glass: '#3cc4ff', head: ['cohete', 'cuello2', 'aletas', 'ojobuey', 'cristal'] }, '¡Impacto confirmado!', 'Llego en cinco minutos.'),
  p('msm', 'M$M', 'banda', { skin: '#3f8f5f', cap: '#16181c', head: ['lisa', 'nuca', 'copa', 'visera', 'cadena'], hair: '#16181c' }, 'Quédate con el cambio.', '¿Cuánto por olvidar esto?'),
  p('ron007', 'Ron007', 'vaselina', { skin: '#c9cdd6', hair: '#101014', head: ['lisa', 'mono', 'goma', 'pajarita'] }, 'Agitado, no mezclado.', 'Esto queda archivado.'),
  p('cosanostra', 'Cosa Nostra', 'banda', { skin: '#8a8078', cap: '#1d1c22', accent: '#ff789f', head: ['lisa', 'fedoraC', 'fedoraA', 'fedoraB'] }, 'Esto es cosa nuestra.', 'Y… ¡corten!'),
  p('leonidas', 'Leónidas', 'canon', { skin: '#1a1512', accent: '#e8402c', gold: '#d79a35', head: ['cuello2', 'espartano', 'cepillo'] }, '¡Esto es DANZ!', 'Hoy no cenamos en la pista.'),
  p('bauldozer', 'Bauldozer', 'canon', { skin: '#5b6470', cap: '#ffc21f', head: ['lisa', 'obra'] }, 'Esto lo monto yo.', 'Falta un tornillo.'),
  p('tomyhawk', 'Tomyhawk', 'efecto', { skin: '#b4573a', hair: '#d9ff6b', head: ['lisa', 'cresta'] }, 'Corte final.', 'Se me ha ido el filo.'),
  p('monolito', 'Monolito', 'banda', { skin: '#19191d', head: ['monolito'] }, 'Tú no entras.', 'Esa no estaba en la lista.'),
  p('alpixel', 'Alpixel', 'latigazo', { skin: '#8dd8c8', glass: '#ff789f', head: ['cuello2', 'pixel', 'visorp'] }, 'No es un bug, es una feature.', 'Lag. Ha sido lag.'),
  p('yeppo', 'Yeppo', 'vaselina', { skin: '#ffd83a', head: ['flor'] }, 'Flor de un día, y es hoy.', 'Me has pisado un pétalo.'),
  p('segurata', 'Segurata', 'colocado', { skin: '#c08a66', head: ['lisa', 'solgafas'] }, 'Circulando.', 'Con esas zapatillas no.'),
  p('lentejuela', 'Lentejuela', 'efecto', { skin: '#dfe6ee', head: ['espejos'] }, 'Brillo sin querer.', 'Me ha deslumbrado el foco.'),
  p('bafle', 'Bafle', 'latigazo', { skin: '#26262c', accent: '#d9ff6b', head: ['bafle', 'conos', 'aros'] }, '¿Se oye bien por atrás?', 'He acoplado.'),
  p('tramoya', 'Tramoya', 'colocado', { skin: '#3a3a42', cap: '#101013', head: ['lisa', 'capucha'] }, 'No me has visto. Nadie me ve.', '¿Quién ha movido la cinta?'),
  p('runner', 'La Runner', 'vaselina', { skin: '#ff789f', hair: '#f3f0e8', head: ['lisa', 'melena', 'solgafas'] }, 'Eso ya estaba hecho ayer.', 'Voy, voy, voy.'),
];
export const quien = (id) => GENTE.find((g) => g.id === id) ?? GENTE[0];
