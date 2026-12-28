/**
 * The owner's reminder for whoever is waiting to play online: he does this for free and accepts a hand.
 * It never shows during a match. `ENLACE` is empty until he gives a public address; his phone number must not go here,
 * because this repository and the app are public.
 */
export const ENLACE = ''
export const FRASES = [
  'Todo esto lo hace el tío Cosa gratis. Se acepta Bizum.',
  '27 millones de partidas a la vez dependen de 25 € al mes y algo más. Se aceptan Bizum y crowdfunding.',
  'El tío Cosa no piensa pagarlo solo. Se aceptan Bizum, crowdfunding y rondas.',
  'Aquí nadie cobra, y el tío Cosa menos que nadie. Se acepta Bizum.',
]
export const TURNO_MS = 20_000
/** One line at a time, so that a screen that repaints every second does not flicker between them. */
export const apoyo = (now = Date.now()) => FRASES[Math.floor(now / TURNO_MS) % FRASES.length]! + (ENLACE && ` ${ENLACE}`)
