/** Lo que no se dice en el hotel, y los motes que no valen. El servidor aplica lo mismo (migración danz_hotel_safe). */
const TILDES: Record<string, string> = Object.fromEntries([..."áàäâéèëêíìïîóòöôúùüû013457@$"].map((c, i) => [c, "aaaaeeeeiiiioooouuuuoieastas"[i]!]))
/** Sin tildes ni números haciendo de letras, y sin alargar: «P0rnooo» y «porno» son lo mismo. */
export const llano = (v: string) => [...v.normalize("NFC").toLowerCase()].map((c) => TILDES[c] ?? c).join("").replace(/[^a-zñ]/g, "").replace(/([^lr])\1+/g, "$1").replace(/l{3,}/g, "ll").replace(/r{3,}/g, "rr")
const FEAS = /^(put[ao]s?|hij[oa]s?deputa|hij[oa]putas?|maric(on|ona|ones|as?)|zorras?|gilipollas?|subnormal(es)?|retrasad[oa]s?|mongol[oa]s?|negratas?|sudacas?|nazis?|hitler|viola(r|rte|dor|dores)|suicidate|matate|porno|nudes?|pedofil[oa]s?|pollas?|follar(te|me)?)$/
const PEGADAS = /(hijoputa|hijodeputa|maricon|gilipolla|subnormal|negrata|sudaca|hitler|violador|pedofil|porno)/
const RESERVADOS = /^(admin|administrador|administradora|moderador|moderadora|mod|soporte|staff|danz|danzcollective|bot)$/

export const sinFeas = (v: string) => v.split(" ").map((w) => (FEAS.test(llano(w)) ? "···" : w)).join(" ")
/** Por qué no vale un mote, o null si vale. */
export function moteMalo(v: string): string | null {
  if (v.replace(/\D/g, "").length > 4) return "Sin números de teléfono"
  const partes = v.split(/[ ._&'-]+/).map(llano)
  if (partes.some((w) => RESERVADOS.test(w))) return "Ese mote está reservado"
  return PEGADAS.test(llano(v)) || partes.some((w) => FEAS.test(w)) ? "Con ese mote no se entra" : null
}
/** Como se llama a quien trae un mote que no vale. */
export const HUESPED = "Huésped"

export const NORMAS = ["Trata a la gente como en una fiesta de colegas.", "No des ni pidas teléfono, dirección, cole ni redes.", "Nada de insultos, acoso ni contenido sexual.", "Si alguien molesta, bloquéalo o denúncialo tocando su personaje.", "Si algo te asusta, sal y cuéntaselo a alguien de confianza."]
