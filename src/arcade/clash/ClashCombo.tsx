/** TEKNO K.O. — a move drawn as what you press: the arrow, and the button in its own colour. */
import type { MoveSlot } from './fighters'
import { nameOf, type Hands } from './pads'

type Part = 'fwd' | 'back' | 'down' | 'a' | 'b' | 'c' | { say: string }
const say = (text: string) => ({ say: text })
const PARTS: Record<MoveSlot | 'cut' | 'block' | 'encore' | 'beat', Part[]> = {
  jab: ['a'], heavy: ['fwd', 'a'], low: ['down', 'a'], throw: [say('PEGADO'), 'fwd', 'a'], air: [say('EN EL AIRE'), 'a'],
  special: ['b'], special2: ['fwd', 'b'], antiair: ['down', 'b'], super: ['c'],
  block: [say('MANTÉN'), 'back'], cut: ['back', say('JUSTO A TIEMPO')], beat: ['a', say('CON EL BOMBO ×2')], encore: ['a', say('CON EL BOMBO')],
}
const ARROW = { fwd: ['adelante', 'D', 'M4 12h14M12 5l7 7-7 7'], back: ['atrás', 'A', 'M20 12H6M12 5l-7 7 7 7'], down: ['abajo', 'S', 'M12 4v14M5 12l7 7 7-7'] } as const
const BUTTON = { a: 'GOLPE', b: 'ESPECIAL', c: 'DROP' } as const

export function ClashCombo({ slot, hands }: { slot: keyof typeof PARTS; hands: Hands }) {
  return <span className="clash-combo-keys">{PARTS[slot].map((part, i) => {
    if (typeof part === 'object') return <small key={i}>{part.say}</small>
    if (part === 'a' || part === 'b' || part === 'c') { const key = nameOf(hands, 0, part); return <b key={i} data-b={part}>{BUTTON[part]}{key && <kbd>{key}</kbd>}</b> }
    const [name, key, d] = ARROW[part]
    return <i key={i} role="img" aria-label={name}>{hands === 'keys' ? <kbd>{key}</kbd> : <svg viewBox="0 0 24 24" aria-hidden="true"><path d={d} /></svg>}</i>
  })}</span>
}
