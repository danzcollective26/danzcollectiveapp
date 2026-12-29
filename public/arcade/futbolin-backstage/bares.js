// La gira: ocho salas, cada una con su mesa, su gente y sus reglas. `who` es [defensa, ataque] (gente.js); `mesa` es el aspecto (mesas.js); `rules` va a sim.js.
const K = (shirt, alt, pat, shorts = '#16161a', sock = shirt) => ({ shirt, alt, pat, shorts, sock });
export const BARES = [
  { id: 'paco', name: 'El Local', who: ['jokannon', 'bauldozer'], lvl: 0.1, goals: 3, rules: {}, say: 'Donde se ensaya. La alfombra ha visto cosas.', rule: ['Gana quien llegue a 3.'],
    mesa: { tipo: 'local', a: '#8dd8c8', b: '#ff789f', light: '#ffdcae', c: '#7a2540', kit: K('#2f7bf0', '#f3f0e8', 'franja', '#f3f0e8') } },
  { id: 'bodega', name: 'La Sastrería', who: ['tramoya', 'runner'], lvl: 0.5, goals: 4, rules: { ball: 'cork' }, say: 'El taller de Juanfranela. Prohibido tocar las tijeras.', rule: ['Bola de lana: rueda lenta y casi no rebota.', 'Gana quien llegue a 4.'],
    mesa: { tipo: 'sastre', a: '#ffb347', b: '#8dd8c8', light: '#ffe3bd', c: '#24508c', kit: K('#efe6d2', '#c8452f', 'rombos', '#5a3420') } },
  { id: 'cuesta', name: 'La Nave', who: ['tomyhawk', 'leonidas'], lvl: 0.6, goals: 4, rules: { slope: [0.75, 0] }, say: 'Polígono, hormigón y un suelo que no conoce el nivel.', rule: ['La mesa está coja: la bola se va hacia un lado, y tras cada gol cojea del otro.', 'Gana quien llegue a 4.'],
    mesa: { tipo: 'nave', a: '#ffc21f', b: '#ff5a3c', light: '#fff0d6', c: '#5b5955', kit: K('#ffc21f', '#17171a', 'banda') } },
  { id: 'facultad', name: 'La Cabina', who: ['bafle', 'alpixel'], lvl: 0.75, goals: 7, rules: { clock: 90 }, say: 'El tema dura minuto y medio. Luego entra otro.', rule: ['90 segundos de juego. Gana quien vaya por delante.', 'Si hay empate, gol de oro.'],
    mesa: { tipo: 'cabina', a: '#d9ff6b', b: '#ff789f', light: '#e9ecff', c: '#1b1b20', kit: K('#1fb8ab', '#101011', 'rayas', '#f3f0e8') } },
  { id: 'tropezon', name: 'Backstage', who: ['msm', 'cosanostra'], lvl: 0.95, goals: 7, rules: { values: { gk: 3, def: 3, mid: 2 } }, say: 'Detrás del telón se juega con otras cuentas.', rule: ['Gol del portero o de la defensa vale 3. Gol de la media vale 2.', 'Gana quien llegue a 7.'],
    mesa: { tipo: 'backstage', a: '#d9ff6b', b: '#ff789f', light: '#ffe6c4', c: '#2a2a2f', kit: K('#b18cff', '#101011', 'mitades', '#f3f0e8') } },
  { id: 'medianoche', name: 'La Pista', who: ['lentejuela', 'yeppo'], lvl: 1.05, goals: 5, rules: {}, dark: true, say: 'El técnico de luces va a su aire.', rule: ['Se va la luz cada poco: solo se ven bien la pista y la bola.', 'Gana quien llegue a 5.'],
    mesa: { tipo: 'pista', a: '#ff3da6', b: '#3cc4ff', light: '#d9c9ff', c: '#5a2a8c', kit: K('#18c4d9', '#ffffff', 'ajedrez', '#141424') } },
  { id: 'casino', name: 'La Azotea', who: ['ron007', 'luismisil'], lvl: 1.1, goals: 5, rules: { ball: 'fast', lead: 2 }, say: 'Atardecer, piscina y gente que dice que controla.', rule: ['Suelo mojado: la bola vuela y rebota en todo.', 'A 5, pero hay que ganar de 2.'],
    mesa: { tipo: 'azotea', a: '#ffb05c', b: '#ff789f', light: '#ffd2a0', c: '#14788a', kit: K('#f0452e', '#f3f0e8', 'flor', '#f3f0e8') } },
  { id: 'pena', name: 'Escenario Principal', who: ['segurata', 'monolito'], lvl: 0.86, goals: 7, rules: { start: [0, 2], swap: true }, say: 'La final, con la sala llena. Nadie de fuera ha ganado nunca aquí.', rule: ['Empezáis perdiendo 0 a 2.', 'Tras cada gol cambiáis de puesto.', 'Gana quien llegue a 7.'],
    mesa: { tipo: 'escenario', a: '#d9ff6b', b: '#ba9efa', light: '#f0eaff', c: '#3a2a66', kit: K('#ff6f9c', '#f3f0e8', 'flor', '#f3f0e8') } },
];
// Estrellas: ganar, ganar de 3 o más, dejarles a cero.
export const stars = (us, them, bar) => 1 + (us - them >= 3) + (them - (bar.rules.start?.[1] ?? 0) <= 0);
