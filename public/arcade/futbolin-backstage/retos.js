// Desafíos: doce pruebas cortas con tres estrellas. `mide`: goles (a favor), aguanta (encajados), dif (diferencia) o gana (ganar, de 2, sin encajar).
const P = (id, name, say, who, mesa, lvl, goals, rules, mide, s, o = {}) => ({ id, name, say, who, mesa, lvl, goals, rules, mide, s, ...o });
export const RETOS = [
  P('prueba', 'Prueba de sonido', 'Mesa vacía y 45 segundos. Mete todos los que puedas.', ['jokannon', 'bauldozer'], 0, 0.1, 99, { nadie: 1, clock: 45, seco: 1 }, 'goles', [4, 7, 10]),
  P('sinporteria', 'El portero no ha venido', 'Gana a 3 sin portero en tu lado.', ['tramoya', 'runner'], 1, 0.35, 3, { sinGk: 0 }, 'gana'),
  P('atras', 'Desde el fondo de la sala', 'Llevas la defensa. Solo cuentan los goles de portero y defensa. 90 segundos.', ['tomyhawk', 'leonidas'], 2, 0.3, 99, { solo: ['gk', 'def', 'own'], clock: 90, seco: 1 }, 'goles', [1, 2, 4], { seat: 0 }),
  P('oscuras', 'Se fue la luz', 'Todo el partido a oscuras, a 3 goles.', ['lentejuela', 'yeppo'], 5, 0.6, 3, {}, 'gana', null, { dark: true }),
  P('remonta', 'Último tema', 'Vais perdiendo 0 a 3 y quedan 90 segundos.', ['bafle', 'alpixel'], 3, 0.45, 99, { start: [0, 3], clock: 90, seco: 1 }, 'dif', [0, 1, 3]),
  P('muro', 'Aforo completo', 'Llevas la defensa. Que no entre nadie en 75 segundos.', ['segurata', 'monolito'], 7, 0.8, 99, { clock: 75, seco: 1 }, 'aguanta', [4, 2, 0], { seat: 0 }),
  P('bolon', 'Bola de discoteca', 'La bola es enorme. A 4 goles.', ['lentejuela', 'yeppo'], 5, 0.7, 4, { fijo: ['bolon'] }, 'gana'),
  P('barra', 'Barra libre', 'Un cubata derramado en el centro y la vista regular. A 4 goles.', ['msm', 'cosanostra'], 4, 0.75, 4, { fijo: ['cubata', 'resaca'] }, 'gana'),
  P('cera', 'Recién encerado', 'La bola no frena nunca. A 4 goles.', ['ron007', 'luismisil'], 6, 0.75, 4, { fijo: ['hielo'] }, 'gana'),
  P('reves', 'Cables cruzados', 'Los mandos van al revés. A 3 goles.', ['bafle', 'alpixel'], 3, 0.4, 3, { fijo: ['reves'] }, 'gana'),
  P('todomal', 'Todo mal', 'Un marrón detrás de otro. A 5 goles.', ['cosanostra', 'tramoya'], 4, 0.8, 5, { marron: 2.5 }, 'gana'),
  P('jefe', 'Contra el sastre', 'Uno contra uno con Juanfranela, a 5 goles. Te va a tomar medidas.', ['juanfranela', 'juanfranela'], 1, 1.35, 5, {}, 'gana', null, { solo1: true }),
];
export function nota(r, a, c, gana) { // estrellas: a = goles a favor, c = en contra
  if (r.mide === 'gana') return gana ? 1 + (a - c >= 2) + (c === 0) : 0;
  const v = { goles: a, aguanta: -c, dif: a - c }[r.mide], s = r.mide === 'aguanta' ? r.s.map((q) => -q) : r.s; return s.filter((q) => v >= q).length;
}
export const metas = (r) => (r.mide === 'gana' ? ['Gana', 'Gana de 2 o más', 'Gana sin encajar'] : r.s.map((q) => ({ goles: `${q} ${q === 1 ? 'gol' : 'goles'}`, aguanta: q ? `Encaja ${q} como mucho` : 'No encajes ninguno', dif: q ? `Acaba ganando de ${q}` : 'Acaba empatando' })[r.mide]));
