/** Lo que no se dice en el hotel, y los motes que no valen. El servidor aplica lo mismo (migraciones danz_hotel_safe y danz_hotel_care). */
const TILDES: Record<string, string> = Object.fromEntries([..."áàäâéèëêíìïîóòöôúùüû013457@$"].map((c, i) => [c, "aaaaeeeeiiiioooouuuuoieastas"[i]!]))
/** Sin tildes ni números haciendo de letras, y sin alargar: «P0rnooo» y «porno» son lo mismo. */
export const llano = (v: string) => [...v.normalize("NFC").toLowerCase()].map((c) => TILDES[c] ?? c).join("").replace(/[^a-zñ]/g, "").replace(/([^lr])\1+/g, "$1").replace(/l{3,}/g, "ll").replace(/r{3,}/g, "rr")
const FEAS = /^(put[ao]s?|putit[ao]s?|hdp|hdlgp|joputas?|hij[oa]s?deputa|hij[oa]putas?|cabron(a|es|as|azo)?|maric(on|ona|ones|as?)|zorras?|gilipollas?|subnormal(es)?|retrasad[oa]s?|mongol[oa]s?|negratas?|sudacas?|nazis?|hitler|viola(r|rte|dor|dores)|suicidate|matate|muerete|porno|nudes?|pedofil[oa]s?|pederastas?|pollas?|follar(te|me)?)$/
const PEGADAS = /(hijoputa|hijodeputa|maricon|gilipolla|subnormal|negrata|sudaca|hitler|violador|pedofil|pederasta|porno)/
/** Solo en un mote: dicho en una frase puede no ser nada. */
const DE_MOTE = /^(tetas?|tetitas?|culos?|penes?|cono|semen|sexo)$/
const RESERVADOS = /^(admin[a-zñ]*|moderador[a-zñ]*|mod|soporte[a-zñ]*|staf[a-zñ]*|danz|danzcolective|bot)$/
/** Amenazas e insultos de varias palabras. */
const FRASES = ["te voy a matar", "te vamos a matar", "voy a matarte", "ojala te mueras", "negro de mierda", "negra de mierda", "moro de mierda", "mora de mierda", "gitano de mierda", "gitana de mierda", "vete a tu pais"].map((f) => f.split(" "))
const CIFRAS: Record<string, string> = { cero: "0", uno: "1", una: "1", dos: "2", tres: "3", cuatro: "4", cinco: "5", seis: "6", siete: "7", ocho: "8", nueve: "9", diez: "10", once: "11", doce: "12", trece: "13", catorce: "14", quince: "15",
  veinte: "2", treinta: "3", cuarenta: "4", cincuenta: "5", sesenta: "6", setenta: "7", ochenta: "8", noventa: "9", cien: "1", ciento: "1", doscientos: "2", trescientos: "3", cuatrocientos: "4", quinientos: "5", seiscientos: "6", setecientos: "7", ochocientos: "8", novecientos: "9", y: "" }
/** Contar del uno al nueve, o hacia atrás, no es dar un teléfono. */
const cuenta = (d: string) => "012345678910111213".includes(d) || "109876543210".includes(d)
const TAPA = "···"

/** Teléfonos, correos, enlaces y usuarios de redes, también los escritos para que no se noten. */
export function sinDatos(v: string): string {
  const s = v
    .replace(/(?:https?:\/\/|www\.)\S+/gi, TAPA)
    .replace(/\S+@\S+\.\S+/g, TAPA)
    .replace(/\S+\s+arroba\s+\S+(?:\s+punto\s+\S+)?/gi, TAPA)
    .replace(/\S+\s+punto\s+(?:com|net|org)(?=\s|$)/gi, TAPA)
    .replace(/(^|\s)\S+\.(?:com|es|net|org|io|gg|link|xyz)(?=[\s/,!?]|$)\S*/gi, `$1${TAPA}`)
    .replace(/(^|\s)\S+\.(?:me|app)\/\S*/gi, `$1${TAPA}`)
    .replace(/(^|\s)@[\w.]{3,}/g, `$1${TAPA}`)
    .replace(/(^|\s)(insta|instagram|ig|tiktok|snap|snapchat|telegram|discord|whatsapp|wasap|wasa|twitter)(\s+(?:es|soy)\s+|\s*[:=]\s*|\s+)(\S*[\d_]\S*)/gi, `$1$2$3${TAPA}`)
    .replace(/(?:\+?\d[\s.,/_()*|-]{0,3}){9,}/g, (m) => (cuenta(m.replace(/\D/g, "")) ? m : `${TAPA} `))
  // números dichos con palabras
  const w = s.split(" ")
  for (let i = 0; i < w.length; i++) {
    let j = i, d = "", letras = false
    for (; j < w.length; j++) {
      const t = w[j]!.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/[.,;-]/g, ""), n = /^\d+$/.test(t) ? t : CIFRAS[t]
      if (n === undefined || (!d && !n)) break
      if (!/^\d/.test(t)) letras = true
      d += n
    }
    if (letras && d.length >= 9 && !cuenta(d)) w.splice(i, j - i, TAPA); else if (j > i) i = j - 1
  }
  return w.join(" ")
}
export function sinFeas(v: string): string {
  const w = v.split(" "), l = w.map(llano), tapa = l.map((p) => FEAS.test(p) || PEGADAS.test(p))
  // letra a letra: «p u t a»
  for (let i = 0; i < w.length; i++) {
    let j = i
    while (j < w.length && l[j]!.length === 1 && [...w[j]!].length <= 2) j++
    if (j - i >= 3) { const junto = llano(l.slice(i, j).join("")); if (FEAS.test(junto) || PEGADAS.test(junto)) tapa.fill(true, i, j) }
    if (j > i) i = j - 1
  }
  for (const f of FRASES) for (let i = 0; i + f.length <= l.length; i++) if (f.every((p, k) => llano(p) === l[i + k])) tapa.fill(true, i, i + f.length)
  return w.flatMap((p, i) => (tapa[i] ? (tapa[i - 1] && !(FEAS.test(l[i]!) || PEGADAS.test(l[i]!)) ? [] : [TAPA]) : [p])).join(" ")
}
/** Por qué no vale un mote, o null si vale. */
export function moteMalo(v: string): string | null {
  if (v.replace(/\D/g, "").length > 4) return "Sin números de teléfono"
  const trozos = v.split(/[ ._&'-]+/).filter(Boolean), partes = trozos.map(llano), suelta = trozos.every((p) => [...p].length === 1) ? [llano(partes.join(""))] : []
  if ([...partes, ...suelta].some((w) => RESERVADOS.test(w))) return "Ese mote está reservado"
  return [...partes, ...suelta].some((w) => FEAS.test(w) || PEGADAS.test(w) || DE_MOTE.test(w)) ? "Con ese mote no se entra" : null
}
/** Como se llama a quien trae un mote que no vale. */
export const HUESPED = "Huésped"

export const NORMAS = ["Trata a la gente como en una fiesta de colegas.", "No des ni pidas teléfono, dirección, cole ni redes.", "Nada de insultos, acoso ni contenido sexual.", "Si alguien molesta, bloquéalo o denúncialo tocando su personaje.", "Si algo te asusta, sal y cuéntaselo a alguien de confianza."]
