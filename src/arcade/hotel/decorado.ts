/** Lo que llena cada sala, por zonas y sin tapar los pasos. Posiciones del plano general; las de pared, desde la esquina de la sala. */
import type { Item } from "./room.ts"
import type { Colgado, Papel } from "./pared.ts"
import type { RoomId } from "./salas.ts"

type Mas = Partial<Omit<Item, "kind" | "x" | "y">>
const i = (kind: Item["kind"], x: number, y: number, mas: Mas = {}): Item => ({ kind, x, y, ...mas })
/** Mirando a la derecha: para lo que se apoya en la pared izquierda. */
const L = { flip: true }

export const EXTRAS: Item[] = [
  // vestíbulo: recepción de hotel antiguo
  i("relojpie", 24, 58), i("jarron", 21, 58, { tint: "#3b8fd1" }), i("armadura", 34, 58), i("buzon", 35, 58), i("telefono", 20, 63, { flip: true, tint: "#c22040" }), i("carrito", 23, 60),
  i("busto", 25, 64), i("busto", 30, 64, { tint: "gafas" }), i("perchero", 37, 62), i("globo", 37, 66), i("gato", 24, 67, { tint: "#ff9a4d", open: true }),
  i("jardinera", 22, 71, { w: 2, tint: "#8f5a32" }), i("jardinera", 27, 71, { w: 2, tint: "#8f5a32" }), i("jarron", 33, 71, { tint: "#e94f6b" }), i("banco", 35, 71, { w: 2, seat: "sw", tint: "#8f5a32" }), i("papelera", 20, 68, { flip: true, tint: "#3b8fd1" }),
  // cafetería
  i("tartas", 43, 58, { w: 2 }), i("tostadora", 45, 58, { tint: "#e94f6b" }), i("pizarra", 44, 60), i("rug", 45, 64, { w: 7, d: 3, tint: "#7a3b22", flat: true }), i("piano", 42, 66, { d: 2, flip: true, tint: "#3a2458" }), i("heladero", 55, 64, { d: 2, flip: true, tint: "#ff7ab8" }),
  i("chicles", 55, 60, { tint: "#e3123d" }), i("gato", 48, 65, { tint: "#6b6480", open: true }), i("jardinera", 49, 69, { w: 2, tint: "#c98a4e" }), i("papelera", 46, 69, { tint: "#36b37e" }), i("peluche", 43, 69, { tint: "#d9964a" }),
  // tienda: escaparate de rarezas
  i("dino", 63, 58, { tint: "#36b37e" }), i("lava", 70, 58, { tint: "#ff5fa8" }), i("caja", 68, 60, { tint: "#36b37e" }), i("maniqui", 60, 64, { flip: true, tint: "#ff8a3c" }), i("ofertas", 67, 63, { tint: "#7b4bc4" }), i("rug", 62, 63, { w: 5, d: 4, tint: "#a83a6b", flat: true }),
  i("vater", 66, 66, { tint: "#ff9acb" }), i("cajasorpresa", 71, 64, { tint: "#7b4bc4" }), i("peluche", 71, 68, { tint: "#ff7ab8" }), i("ventiladorpie", 60, 68, { tint: "#6ad7ff" }), i("tarta", 64, 68, { tint: "#ff9acb" }), i("bau", 67, 68),
  // cine: vestíbulo de estreno
  i("rug", 7, 61, { w: 2, d: 9, tint: "#a3182f", flat: true }), i("estatuilla", 2, 59), i("estatuilla", 13, 59), i("cordon", 5, 70, { w: 2 }), i("cordon", 9, 70, { w: 2 }), i("palomitera", 4, 71, { tint: "#e3123d" }), i("cartelera", 0, 67, { flip: true, tint: "#3b8fd1" }), i("cartelera", 0, 64, { flip: true, tint: "#7b4bc4" }),
  i("proyector", 8, 71), i("claqueta", 11, 71), i("jarron", 15, 69, { tint: "#7b4bc4" }), i("busto", 15, 62),
  // recreativos
  i("gancho", 18, 0, { tint: "#ff5fa8" }), i("expendedora", 18, 4, { flip: true, tint: "#e3123d" }), i("chicles", 18, 7, { flip: true, tint: "#36b37e" }), i("adivina", 18, 9, { flip: true, tint: "#7b4bc4" }), i("gancho", 18, 11, { flip: true, tint: "#3fb8ff" }), i("arcade", 18, 13, L), i("papelera", 18, 15, { flip: true, tint: "#ff8a3c" }),
  i("futbolin", 20, 3, { w: 2 }), i("billar", 24, 3, { w: 2, d: 3, flip: true, solid: true }), i("neon", 28, 3),
  // el club
  i("laser", 1, 0, { tint: "#ff5fa8" }), i("laser", 5, 0, { tint: "#6ad7ff" }), i("humo", 2, 7), i("boladisco", 9, 4), i("bateria", 16, 14, { w: 2, d: 2, solid: true, tint: "#e3123d" }), i("fotomaton", 3, 0, { w: 2, tint: "#7b4bc4" }), i("cordon", 1, 15, { w: 2 }), i("chicles", 13, 15, { tint: "#ffd23f" }), i("papelera", 5, 15, { tint: "#ff5fa8" }),
  // gimnasio
  i("espaldera", 46, 7, { d: 2, flip: true }), i("espaldera", 46, 10, { d: 2, flip: true }), i("pesas", 50, 0, { w: 2 }), i("saco", 53, 0, { tint: "#c22040" }), i("cinta", 60, 0, { d: 2 }), i("canasta", 68, 0, { tint: "#ff8a3c" }), i("bascula", 71, 3), i("aguafria", 71, 11), i("lockers", 49, 0),
  i("plinto", 52, 14, { w: 2, tint: "#e94f6b" }), i("colchoneta", 47, 14, { w: 3, flat: true, tint: "#3fb8ff" }), i("pelotona", 56, 14, { tint: "#ff8a3c" }), i("banco", 66, 14, { w: 2, seat: "sw", tint: "#d9a066" }), i("saco", 68, 13, { tint: "#3b8fd1" }), i("cinta", 71, 13, { d: 2 }),
  // el gallinero
  i("gallinerito", 8, 16, { w: 2, tint: "#d9743a" }), i("espantapajaros", 10, 23, { tint: "#c22040" }), i("paja", 10, 19, { d: 2, flip: true }), i("nido", 10, 27), i("gallina", 10, 25, { tint: "#fffdf5", open: true }), i("gallina", 11, 29, { tint: "#b0683f", open: true, flip: true }), i("gallina", 1, 26, { tint: "#ffb35c", open: true, flip: true }), i("gallina", 1, 31, { tint: "#fffdf5", open: true }),
  i("girasol", 0, 20), i("girasol", 0, 22), i("valla", 0, 24, { d: 3, tint: "#fffdf5" }), i("nido", 0, 29), i("carretilla", 10, 34), i("paja", 0, 32, { d: 2, flip: true }), i("valla", 11, 34, { d: 2, tint: "#fffdf5" }),
  // estadio
  i("banquillo", 32, 5, { w: 3, seat: "sw", tint: "#3fb8ff" }), i("banquillo", 39, 5, { w: 3, seat: "sw", tint: "#ff5fa8" }), i("aguafria", 36, 5), i("neverita", 37, 5, { tint: "#3b8fd1" }), i("copa", 43, 3), i("bombo", 45, 5, { tint: "#e3123d" }), i("balones", 45, 7, { tint: "#3b8fd1" }), i("bandera", 29, 6, { tint: "#3fb8ff" }), i("bandera", 45, 14, { tint: "#ff5fa8" }), i("bandera", 29, 3, { tint: "#ff5fa8" }), i("papelera", 45, 15, { tint: "#36b37e" }),
  // azotea
  i("jardinera", 19, 16, { w: 2, tint: "#8f5a9c" }), i("jardinera", 24, 16, { w: 2, tint: "#8f5a9c" }), i("telescopio", 15, 17), i("farol", 12, 20), i("parabolica", 12, 22), i("aire", 12, 24), i("aire", 12, 26), i("gaviota", 13, 32, { tint: "#8e939c", open: true }), i("farol", 12, 34), i("jardinera", 16, 35, { w: 2, tint: "#8f5a9c" }), i("gaviota", 35, 16, { tint: "#6b6480", open: true }),
  i("socorrista", 27, 34, { tint: "#e3123d" }), i("toalla", 20, 34, { d: 2, flat: true, tint: "#ff7ab8" }), i("toalla", 29, 34, { d: 2, flat: true, tint: "#3fb8ff" }), i("jardinera", 36, 35, { w: 2, tint: "#8f5a9c" }), i("flamenco", 34, 34, { tint: "#ff7ab8" }), i("flamenco", 36, 34, { tint: "#ff9acb" }),
  i("ducha", 38, 21, { tint: "#6ad7ff" }), i("neverita", 44, 27, { tint: "#ff8a3c" }), i("barbacoa", 40, 28), i("guitarra", 44, 32, { tint: "#ff8a3c" }), i("neverita", 38, 31, { tint: "#36b37e" }), i("farol", 45, 21), i("jardinera", 41, 35, { w: 2, tint: "#d9a066" }), i("balonplaya", 36, 19),
  // la feria: una calle de puestos
  i("patitos", 2, 36, { w: 3, tint: "#3fb8ff" }), i("martillo", 7, 36, { tint: "#e3123d" }), i("seta", 9, 37, { tint: "#e3123d" }), i("espejoloco", 11, 37, { tint: "#ff5fa8" }), i("adivina", 13, 36, { tint: "#7b4bc4" }), i("heladero", 15, 36, { w: 2, tint: "#36b37e" }), i("globos", 18, 36, { tint: "#ff8a3c" }), i("canasta", 20, 36, { tint: "#ff8a3c" }), i("gancho", 22, 36, { tint: "#ffc21a" }), i("fotomaton", 24, 36, { w: 2, tint: "#ff5fa8" }),
  i("arbol", 0, 41, { tint: "#3fa34d" }), i("arbol", 0, 50, { tint: "#5cb85a" }), i("arbol", 27, 41, { tint: "#3fa34d" }), i("arbol", 27, 51, { tint: "#5cb85a" }), i("arbol", 44, 47, { tint: "#d9743a" }), i("arbol", 7, 55, { tint: "#3fa34d" }), i("arbol", 14, 55, { tint: "#d9743a" }), i("arbol", 22, 55, { tint: "#5cb85a" }),
  i("direcciones", 30, 40), i("banco", 30, 44, { d: 2, seat: "se", flip: true, tint: "#d9a066" }), i("jardinera", 31, 36, { w: 2, tint: "#e0559a" }), i("jardinera", 40, 36, { w: 2, tint: "#e0559a" }), i("fuente", 31, 54, { w: 2, d: 2, solid: true }), i("banco", 34, 55, { w: 2, seat: "sw", tint: "#e94f6b" }), i("papelera", 37, 55, { tint: "#36b37e" }), i("farol", 29, 48), i("farol", 40, 54), i("chicles", 41, 47, { tint: "#7b4bc4" }), i("seta", 25, 38, { tint: "#7b4bc4" }), i("bandera", 43, 38, { tint: "#ff5fa8" }), i("martillo", 38, 48, { tint: "#7b4bc4" }), i("jardinera", 42, 55, { w: 2, tint: "#e0559a" }),
  // la playa
  i("barca", 61, 36, { w: 2, tint: "#3b8fd1" }), i("surf", 58, 36, { tint: "#ff5fa8" }), i("heladero", 63, 36, { w: 2, tint: "#3fb8ff" }), i("cofre", 70, 36), i("castillo", 65, 45), i("castillo", 57, 45), i("cangrejo", 67, 45, { tint: "#e94f3c", open: true }), i("cangrejo", 53, 45, { tint: "#ff8a3c", open: true }), i("concha", 70, 45, { tint: "#ff9acb", open: true }), i("concha", 49, 45, { tint: "#b18cff", open: true }),
  i("toalla", 62, 38, { d: 2, flat: true, tint: "#3fb8ff" }), i("toalla", 65, 38, { d: 2, flat: true, tint: "#ff8a3c" }), i("balonplaya", 63, 41), i("guitarra", 57, 40, { tint: "#d9743a" }), i("neverita", 60, 43, { tint: "#e3123d" }), i("socorrista", 60, 45, { tint: "#ff8a3c" }), i("gaviota", 55, 38, { tint: "#8e939c", open: true }), i("gaviota", 62, 45, { tint: "#8e939c", open: true }), i("ducha", 71, 40, { tint: "#ffd23f" }), i("flamenco", 59, 36, { tint: "#ff7ab8" }), i("bandera", 68, 36, { tint: "#e3123d" }),
  // el circuito: la isleta es el taller
  i("podio", 55, 21, { w: 3 }), i("bandera", 59, 21, { tint: "cuadros" }), i("bandera", 53, 24, { tint: "cuadros" }), i("semaforo", 61, 21), i("kart", 60, 23, { w: 2, tint: "#e3123d" }), i("kart", 53, 26, { w: 2, tint: "#3fb8ff" }), i("herramientas", 55, 28, { tint: "#e3123d" }), i("surtidor", 53, 28, { tint: "#ffc21a" }), i("cono", 56, 30, { tint: "#ff8a3c" }), i("cono", 60, 25, { tint: "#ff8a3c" }), i("cono", 65, 24, { tint: "#ff8a3c" }), i("extintorsuelo", 55, 26),
  i("banquillo", 66, 32, { w: 3, seat: "sw", tint: "#e3123d" }), i("kart", 65, 34, { w: 2, tint: "#7b4bc4" }), i("herramientas", 69, 34, { tint: "#3b8fd1" }), i("arbol", 71, 28, { tint: "#3fa34d" }), i("arbol", 69, 16, { tint: "#5cb85a" }), i("jardinera", 71, 20, { d: 2, tint: "#e3123d" }), i("jardinera", 71, 24, { d: 2, tint: "#fffdf5" }), i("bandera", 71, 18, { tint: "cuadros" }), i("arbol", 46, 17, { tint: "#3fa34d" }), i("papelera", 46, 33, { flip: true, tint: "#36b37e" }),
]

const r = (kind: Colgado["kind"], along: number, tint?: string): Colgado => ({ side: "right", along, kind, lv: 1, tint })
const l = (kind: Colgado["kind"], along: number, tint?: string): Colgado => ({ side: "left", along, kind, lv: 1, tint })
export const PAREDES: Partial<Record<RoomId, Colgado[]>> = {
  vestibulo: [l("aplique", 1.6), l("cuadro", 4.9, "#3b5fa8"), l("golddisc", 6.6), l("ventana", 10), l("aplique", 12.4), r("aplique", 0.5), r("mirror", 3.6), r("llavero", 8.7), r("ventana", 13.6)],
  cafeteria: [l("aplique", 1.4), l("menu", 5), l("aplique", 8), l("cuadro", 9.6, "#36b37e"), r("poster", 1.4, "#36b37e"), r("reloj", 6.9, "#e94f6b"), r("ventana", 8.6), r("ventana", 11)],
  tienda: [l("interruptor", 1.4), l("estante", 5.6, "#ff5fa8"), l("teeposter", 7.7), l("marco", 9), r("corazon", 0.6, "#ff5fa8"), r("banderines", 8.2)],
  cine: [l("aplique", 1.4, "#ffcf7a"), l("cuadro", 3, "#c22848"), l("aplique", 5.2, "#ffcf7a"), l("poster", 6.7, "#3b8fd1"), l("aplique", 8.4, "#ffcf7a"), l("cuadro", 9.8, "#7b4bc4"), l("aplique", 13.6, "#ffcf7a")],
  recreativos: [l("rayo", 3.7, "#ffd23f"), l("bombillas", 7.6), l("bombillas", 11.6), l("poster", 7.9, "#e94f6b"), r("interruptor", 0.4)],
  gimnasio: [r("tuberia", 0.3, "#8e939c"), r("ventana", 9.2), r("reloj", 13.6, "#ff8a3c"), r("ventana", 22.6), l("mirror", 1.4), l("extintor", 3.5), l("toallero", 9.4, "#ff8a3c"), l("pizarron", 12.2)],
  gallinero: [l("ventana", 1.6), l("ventana", 14), l("ventana", 16.6), l("banderines", 3.3), r("estante", 3.6, "#c98a4e"), r("aplique", 6, "#ffd27a"), r("bombillas", 8)],
  club: [l("aplique", 5.2, "#ff9acb"), l("golddisc", 6.6), l("poster", 8.4, "#e94f6b"), l("poster", 10, "#3b8fd1"), l("flower", 11.6), l("interruptor", 13), r("bombillas", 7.2)],
  estadio: [l("reloj", 1, "#3fb8ff"), l("pizarron", 2.6), l("toallero", 5.6, "#3fb8ff"), l("banderines", 7.4), l("banderines", 10.7), r("extintor", 0.8), r("ventana", 15.2)],
}
export const PAPEL: Partial<Record<RoomId, Papel>> = { vestibulo: "paneles", cafeteria: "azulejo", tienda: "rayas", cine: "deco", recreativos: "listones", gimnasio: "ladrillo", gallinero: "tablones", club: "ladrillo", estadio: "ladrillo" }
/** El papel que acompaña a cada color de la habitación propia. */
export const PAPEL_CASA: Papel[] = ["rayas", "ladrillo", "paneles", "listones", "rayas", "paneles", "listones", "ladrillo"]
