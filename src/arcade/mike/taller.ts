/**
 * EL FONDO DE MIKE: the money picked up in every run, won or lost, buys permanent upgrades.
 * Pure rules plus local storage. It is joke money: no DANZPOINTS, no purchases and nothing leaves the phone.
 */
export type PerkId = 'chaleco' | 'fajos' | 'suelas' | 'cartera' | 'fianza'
export type Perks = Record<PerkId, number>
export type Fund = { money: number; perks: Perks }

export const PERKS: Record<PerkId, { name: string; text: string; costs: number[] }> = {
  chaleco: { name: 'Chaleco forrado', text: '+8 de vida máxima por nivel.', costs: [120, 350, 900, 1900, 3200] },
  fajos: { name: 'Fajos más gordos', text: 'Todas las armas pegan un 4 % más por nivel.', costs: [150, 450, 1100, 2300, 3800] },
  suelas: { name: 'Suelas nuevas', text: 'Mike corre un 3 % más por nivel.', costs: [140, 800, 2200] },
  cartera: { name: 'Cartera magnética', text: 'Recoges billetes un 12 % más lejos por nivel.', costs: [100, 550, 1500] },
  fianza: { name: 'La fianza', text: 'Una vez por partida, Mike paga y se levanta con media vida.', costs: [3500] },
}
export const PERK_IDS = Object.keys(PERKS) as PerkId[]
export const NO_PERKS: Perks = { chaleco: 0, fajos: 0, suelas: 0, cartera: 0, fianza: 0 }
export const costOf = (fund: Fund, id: PerkId): number | null => PERKS[id].costs[fund.perks[id]] ?? null
export const canBuy = (fund: Fund, id: PerkId) => { const cost = costOf(fund, id); return cost !== null && fund.money >= cost }
/** The cheapest upgrade still for sale and what is missing for it; null when everything is bought. */
export function nextUpgrade(fund: Fund): { id: PerkId; cost: number; missing: number } | null {
  let best: { id: PerkId; cost: number; missing: number } | null = null
  for (const id of PERK_IDS) { const cost = costOf(fund, id); if (cost !== null && (!best || cost < best.cost)) best = { id, cost, missing: Math.max(0, cost - fund.money) } }
  return best
}
export function buy(fund: Fund, id: PerkId): Fund {
  const cost = costOf(fund, id)
  if (cost === null || fund.money < cost) return fund
  return { money: fund.money - cost, perks: { ...fund.perks, [id]: fund.perks[id] + 1 } }
}
export const earn = (fund: Fund, amount: number): Fund => ({ ...fund, money: Math.min(9_999_999, fund.money + Math.max(0, Math.floor(amount) || 0)) })

const STORE = 'danz-mike-money-fondo-v1'
/** Accepts anything found in storage and returns a valid fund. */
export function cleanFund(value: unknown): Fund {
  const raw = value && typeof value === 'object' ? value as { money?: unknown; perks?: Record<string, unknown> } : {}
  const whole = (v: unknown, max: number) => typeof v === 'number' && Number.isFinite(v) ? Math.max(0, Math.min(max, Math.floor(v))) : 0
  return { money: whole(raw.money, 9_999_999), perks: Object.fromEntries(PERK_IDS.map(id => [id, whole(raw.perks?.[id], PERKS[id].costs.length)])) as Perks }
}
export function readFund(): Fund { try { return cleanFund(JSON.parse(localStorage.getItem(STORE) ?? 'null')) } catch { return cleanFund(null) } }

const HELD = 'danz-mike-money-pendiente-v1'
/** Leaving the app mid-run writes its money down, so a phone that closes it does not lose the run. */
export function holdRun(money: number) { try { localStorage.setItem(HELD, String(Math.max(0, Math.floor(money) || 0))) } catch { /* Private mode. */ } }
/** Takes that note away and returns its amount (0 when there is none). */
export function takeHeld(): number { try { const v = Number(localStorage.getItem(HELD)); localStorage.removeItem(HELD); return Number.isFinite(v) ? Math.max(0, Math.floor(v)) : 0 } catch { return 0 } }
/** The fund at the start of a visit, with the money of a run that was cut short. */
export function openFund(): Fund { const held = takeHeld(), fund = readFund(); if (!held) return fund; const next = earn(fund, held); saveFund(next); return next }
export function saveFund(fund: Fund) { try { localStorage.setItem(STORE, JSON.stringify(fund)) } catch { /* Private mode: the fund lasts this visit. */ } }
