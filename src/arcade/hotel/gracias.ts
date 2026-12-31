/**
 * Qué hace cada objeto al tocarlo. Solo datos y reglas puras: el dibujo está en world.ts y el sonido en ruidos.ts.
 * Todo mueble del hotel, de las salas o de las habitaciones, tiene que estar aquí: lo comprueba tests/hotel.test.ts.
 */
import type { Ruido } from "./ruidos.ts"

/** Cómo se mueve. */
export type Acto = "salta" | "tiembla" | "gira" | "aplasta" | "late" | "huye" | "vuela" | "rueda" | "nada"
/** Lo que suelta. */
export type Echa = "notas" | "corazones" | "burbujas" | "hojas" | "gotas" | "estrellas" | "humo" | "papeles" | "plumas" | "fichas" | "maiz" | "chispas" | "arena" | "polvo" | "zetas"
/** Lo que le pasa a quien lo toca. */
export type Don =
  | { t: "toma"; n: number } | { t: "talla"; k: number } | { t: "gorro" } | { t: "flota" } | { t: "moja" } | { t: "baila" } | { t: "voltereta" } | { t: "corre" } | { t: "gesto"; e: string }
export type Gracia = {
  name: string; acto: Acto; echa?: Echa; ruido: Ruido; don?: Don
  /** Cambia de estado con cada toque y así se queda: canal, luz, abierto… */
  estados?: number
  /** Lo que dice; con estados, una frase por estado. */
  dice?: string[]
  /** Abre algo: un teclado, una prueba de puntería o fuerza, la foto o una recreativa. */
  abre?: "notas" | "pulso" | "foto" | "maquina" | "bolos"
  /** Aquí cabe Bau. */
  cabe?: boolean
}
const g = (name: string, acto: Acto, ruido: Ruido, mas: Omit<Gracia, "name" | "acto" | "ruido"> = {}): Gracia => ({ name, acto, ruido, ...mas })

const CIUDADES = ["Osaka", "Lisboa", "Oaxaca", "Reikiavik", "Marrakech", "Berlín", "Buenos Aires", "Nápoles", "Seúl", "Dakar"]
export const FORTUNAS = ["Hoy alguien te va a invitar a algo. Puede que seas tú.", "Veo un pato. Te está mirando.", "Vas a ganar una partida. No diré cuándo.", "Tu color de la suerte es el que llevas. Qué casualidad.", "Chicharro sonreirá. Bueno, esto lo pongo en duda.", "Encontrarás lo que buscas detrás de una planta.", "Las estrellas dicen que subas al tobogán.", "Alpi te hará una oferta. Cuenta las fichas después."]

export const GRACIAS: Record<string, Gracia> = {
  // ---------- de toda la vida ----------
  sofa: g("Sofá", "aplasta", "boing", { echa: "polvo", dice: ["Entre los cojines había una pelusa y medio calcetín.", "Este sofá no perdona: te vas a quedar dormido.", "Has encontrado el mando. De otra tele."] }),
  pouf: g("Puf", "aplasta", "pedo", { echa: "polvo", dice: ["Prrrt.", "Ha sido el puf.", "Eso no ha sido nadie."] }),
  chair: g("Silla", "tiembla", "crujido", { dice: ["Cojea un poco. Como todas."] }),
  stool: g("Taburete", "gira", "boing", { don: { t: "voltereta" } }),
  banco: g("Banco", "tiembla", "crujido", { dice: ["Recién pintado. Ya es tarde.", "Pone «León estuvo aquí». Y «León también estuvo allí»."] }),
  banquillo: g("Banquillo", "tiembla", "silbato", { dice: ["¡Calienta, que sales!", "Cinco minutos más y entras."] }),
  butaca: g("Butaca", "aplasta", "boing", { echa: "maiz", dice: ["Había palomitas de la sesión anterior."] }),
  sillon: g("Butaca de cine", "aplasta", "boing", { echa: "maiz", dice: ["Con palomitas incluidas. Bajo el cojín."] }),
  hamaca: g("Tumbona", "aplasta", "crujido", { echa: "zetas", dice: ["Cinco minutitos."] }),
  tronco: g("Tronco", "tiembla", "madera", { dice: ["Un tronco. Lo que se dice un tronco."] }),
  grada: g("Grada", "tiembla", "palmas", { don: { t: "gesto", e: "👏" }, dice: ["¡Oéee, oé, oé, oé!"] }),
  rug: g("Alfombra", "nada", "crujido", { echa: "polvo", dice: ["Debajo hay más alfombra.", "Aquí es donde se barre todo."] }),
  toalla: g("Toalla", "nada", "crujido", { echa: "arena", dice: ["Da igual cuánto la sacudas."] }),
  colchoneta: g("Colchoneta", "nada", "boing", { don: { t: "voltereta" }, echa: "estrellas", dice: ["¡Voltereta!"] }),
  dancefloor: g("Pista de baile", "nada", "notas", { don: { t: "baila" }, echa: "notas" }),
  table: g("Mesa", "tiembla", "vidrio", { dice: ["Alguien ha dejado un cerco de vaso. Y otro. Y otro."] }),
  plant: g("Planta", "tiembla", "hojas", { echa: "hojas", cabe: true, dice: ["Le gusta que le hablen.", "Es de verdad. Creo."] }),
  palm: g("Palmera", "tiembla", "coco", { echa: "hojas", cabe: true, dice: ["¡Coco va!", "Aquí no hay cocos. Había uno."] }),
  lamp: g("Lámpara", "tiembla", "clic", { estados: 2 }),
  farol: g("Farol", "tiembla", "clic", { estados: 2 }),
  neon: g("Neón de pie", "late", "zumbido", { estados: 2 }),
  speaker: g("Altavoz", "late", "bombo", { echa: "notas", dice: ["Pum. Pum. Pum."] }),
  mic: g("Micrófono", "tiembla", "acople", { dice: ["Probando, probando.", "¿Se me oye? Vale, pues ya no."] }),
  jukebox: g("Jukebox", "late", "discos", { echa: "notas", estados: 6, dice: ["Suena lo de siempre.", "Suena algo más lento.", "Suena algo con más swing.", "Suena algo raro. Me gusta.", "Suena música de cocina.", "Suena música de sospechar."] }),
  djbooth: g("Cabina", "late", "scratch", { echa: "notas", dice: ["¡Scratch!", "Luitzmi no ha visto nada."] }),
  synth: g("Sintetizador", "tiembla", "notas", { abre: "notas" }),
  arcade: g("Recreativa", "tiembla", "moneda", { abre: "maquina" }),
  pizza: g("Pizza", "salta", "bocado", { don: { t: "toma", n: 8 }, dice: ["Queda un trozo. Siempre queda un trozo."] }),
  fridge: g("Nevera", "tiembla", "nevera", { don: { t: "toma", n: 2 }, cabe: true, dice: ["Dentro hay una cola y medio limón.", "Pone «NO TOCAR. Tomy». Demasiado tarde."] }),
  coffee: g("Cafetera", "tiembla", "vapor", { echa: "humo", dice: ["Pffff… listo.", "Descafeinado. Que aquí hay menores."] }),
  shelf: g("Estante", "tiembla", "madera", { dice: ["Todo ordenado por colores. O por casualidad."] }),
  estanteria: g("Estantería", "tiembla", "madera", { echa: "papeles", cabe: true, dice: ["«Cómo no sonreír», por Chicharro. 300 páginas.", "«Viajes sin volver», por Luismi. Tomo 12.", "Hay un libro falso. No abre nada."] }),
  recordshelf: g("Vinilos", "salta", "scratch", { echa: "notas", dice: ["Este no lo prestan.", "Cara B. La buena siempre es la cara B."] }),
  armario: g("Armario", "tiembla", "puerta", { don: { t: "gorro" }, cabe: true, dice: ["Te queda de lujo.", "Muy tú.", "No preguntes de quién era."] }),
  dogbed: g("Cama de Taro", "aplasta", "guau", { echa: "corazones", dice: ["Hay un hueso, dos pelotas y un zapato tuyo."] }),
  tele: g("Tele", "tiembla", "clic", { estados: 4, dice: ["Fuera de emisión.", "Un documental de patos.", "Un concurso. Nadie sabe las reglas.", "Dibujos. Los buenos."] }),
  camita: g("Cama", "aplasta", "boing", { echa: "zetas", don: { t: "gesto", e: "😴" }, cabe: true, dice: ["Cinco minutos más.", "Debajo hay algo. Mejor no mirar."] }),
  pecera: g("Pecera", "tiembla", "burbujas", { echa: "burbujas", dice: ["Glu.", "Glu, glu. Traducido: otra vez tú."] }),
  caballete: g("Cuadro a medias", "tiembla", "pincel", { echa: "estrellas", dice: ["Está a medias a propósito.", "Un crítico ha llorado. De alergia."] }),
  sombrilla: g("Sombrilla", "gira", "puerta", { dice: ["Sombra, por fin."] }),
  cama: g("Cama elástica", "aplasta", "boing", { don: { t: "voltereta" } }),
  maletas: g("Maletas", "salta", "cremallera", { echa: "papeles", cabe: true, dice: ["Pegatina de Osaka. Son de Luismi.", "Dentro hay otra maleta. Y dentro, otra."] }),
  fuente: g("Fuente", "tiembla", "agua", { echa: "gotas", dice: ["Has pedido un deseo. No se dice.", "La fuente devuelve el cambio. Es mentira.", "Hay 43 fichas en el fondo. No se tocan."] }),
  flotador: g("Flotador", "gira", "agua", { echa: "gotas", dice: ["¡Piiii! Un poco desinflado."] }),
  hoguera: g("Hoguera", "late", "fuego", { echa: "chispas", dice: ["Cuentan que en la planta 13… no hay planta 13."] }),
  canon: g("Cañón", "tiembla", "pum", { echa: "papeles", dice: ["¡PUM! Confeti. Menos mal."] }),
  trophies: g("Trofeos", "late", "fanfarria", { echa: "estrellas", dice: ["Este es por participar. Este, por quedarse."] }),
  patito: g("Pato de bolsillo", "aplasta", "cuac", { dice: ["Cuac.", "Te está mirando.", "Cuac, pero más bajito."] }),
  coronada: g("Vitrina con corona", "late", "fanfarria", { echa: "estrellas", dice: ["Se mira, no se toca. Bueno, un poco."] }),
  quiosco: g("Puesto de algodón", "tiembla", "bocado", { don: { t: "toma", n: 7 }, dice: ["¡Algodón recién hecho!", "Azúcar con aire. Más aire que azúcar."] }),
  ruedas: g("Neumáticos", "aplasta", "boing", { dice: ["Boing."] }),
  premio: g("Trofeo", "late", "fanfarria"),
  pato: g("El Pato", "tiembla", "cuac", { dice: ["…", "CUAC.", "No me he movido. Tú sí."] }),
  // ---------- vestíbulo ----------
  globo: g("Globo terráqueo", "tiembla", "gira", { estados: 7, dice: CIUDADES.slice(0, 7).map((c) => `Luismi anda por ${c}.`) }),
  telefono: g("Teléfono", "tiembla", "telefono", { dice: ["¿Sí? Soy Luismi. ¿Qué hora es ahí?", "Le atiende recepción. Espere. Espere más.", "Se han equivocado. Preguntaban por el Pato.", "Es Bau. Dice que está detrás de ti."] }),
  relojpie: g("Reloj de pie", "tiembla", "cuco", { cabe: true, dice: ["HORA"] }),
  armadura: g("Armadura", "tiembla", "metal", { cabe: true, dice: ["Clanc. Buenas noches.", "¿Me rascas la espalda?", "Dentro huele a 1492."] }),
  busto: g("Busto", "tiembla", "piedra", { estados: 2, dice: ["El fundador. Dicen.", "¿Me ha guiñado un ojo?"] }),
  jarron: g("Jarrón", "tiembla", "vidrio", { dice: ["¡Casi!", "Es carísimo. Lo compró Alpi por dos fichas.", "Por los pelos."] }),
  perchero: g("Perchero", "gira", "ropa", { don: { t: "gorro" }, dice: ["Cógelo, su dueño no vuelve.", "Un gorro nuevo. Bueno, nuevo no.", "Este era de Luismi. Se fue sin él."] }),
  columna: g("Columna", "tiembla", "piedra", { cabe: true, dice: ["Aguanta el techo. No le des ideas."] }),
  carrito: g("Carrito de maletas", "rueda", "ruedas", { echa: "polvo", dice: ["¡Ñiiiiic!", "La rueda mala es la de delante. Como en todos."] }),
  buzon: g("Buzón", "salta", "papel", { echa: "papeles", cabe: true, dice: ["Postal de Lisboa: «Vuelvo pronto. L.»", "Publicidad. Del propio hotel.", "Carta de amor. Para la máquina de café."] }),
  gato: g("Gata Bafle", "tiembla", "miau", { echa: "corazones", dice: ["Miau.", "Prrrrr…", "Te permite seguir."] }),
  // ---------- cafetería ----------
  tartas: g("Vitrina de tartas", "tiembla", "vidrio", { don: { t: "toma", n: 9 }, dice: ["Un trozo pequeño. El más grande de los pequeños."] }),
  tostadora: g("Tostadora", "salta", "clin", { estados: 2, dice: ["Otra vez abajo.", "¡Clin! Tostada al aire."] }),
  pizarra: g("Pizarra del día", "tiembla", "tiza", { estados: 6, dice: ["Hoy: sopa. Mañana: la misma sopa.", "Menú Chicharro: serio y sin salsa.", "Tostada Bau: aparece en tu mesa sin pedirla.", "Bocadillo León: imposible de morder.", "Zumo Roncero: con hierbas del campo y paz.", "Plato Luismi: no está, pero volverá."] }),
  heladero: g("Carrito de helados", "tiembla", "campanilla", { don: { t: "toma", n: 6 }, dice: ["¡De nata! De nata hay siempre.", "Dos bolas. La segunda es sorpresa."] }),
  piano: g("Piano", "tiembla", "notas", { abre: "notas" }),
  // ---------- tienda ----------
  cajasorpresa: g("Caja sorpresa", "salta", "sorpresa", { estados: 2, echa: "papeles", dice: ["Aquí no ha pasado nada.", "¡BÚ!"] }),
  peluche: g("Peluche gigante", "aplasta", "beso", { echa: "corazones", dice: ["Abrazo.", "Otro.", "Vale, el último."] }),
  lava: g("Lámpara de lava", "late", "burbujas", { estados: 7, echa: "burbujas" }),
  caja: g("Caja registradora", "tiembla", "moneda", { estados: 2, echa: "fichas", dice: ["Cerrada.", "¡Clin! Ni una ficha. Qué raro, Alpi."] }),
  ofertas: g("Cesta de ofertas", "salta", "moneda", { dice: ["3 por 2. Pagas los tres y te llevas dos.", "Antes 10. Ahora 12. Oferta.", "Todo a precio de amigo de Alpi."] }),
  maniqui: g("Maniquí", "gira", "ropa", { estados: 7, dice: ["Vuelta a empezar.", "¿Mejor así?", "Con este va a la boda.", "Demasiado.", "Ahora sí.", "Ahora no.", "Se siente observado."] }),
  // ---------- club ----------
  boladisco: g("Bola de disco", "gira", "discos", { echa: "estrellas", don: { t: "baila" } }),
  humo: g("Máquina de humo", "tiembla", "vapor", { echa: "humo", dice: ["Nadie ve nada. Aprovecha para bailar."] }),
  bateria: g("Batería", "tiembla", "notas", { abre: "notas" }),
  fotomaton: g("Fotomatón", "tiembla", "clic", { abre: "foto", cabe: true }),
  cordon: g("Cordón", "tiembla", "tela", { dice: ["Mono te ha visto. Mono no dice nada.", "Zona VIP. Vale cualquiera."] }),
  laser: g("Foco láser", "gira", "laser", { estados: 7, echa: "estrellas" }),
  // ---------- gimnasio ----------
  pesas: g("Pesas", "tiembla", "metal", { dice: ["Una más. Y otra. Y ya.", "Son de goma. No lo cuentes."] }),
  saco: g("Saco de boxeo", "tiembla", "golpe", { abre: "pulso" }),
  cinta: g("Cinta de correr", "tiembla", "motor", { estados: 2, don: { t: "corre" }, dice: ["Parada.", "Corres y no llegas. Como los lunes."] }),
  espaldera: g("Espaldera", "tiembla", "madera", { don: { t: "flota" }, dice: ["Desde arriba se ve el polvo."] }),
  plinto: g("Plinto", "aplasta", "boing", { don: { t: "voltereta" }, cabe: true, echa: "estrellas", dice: ["¡Un diez! El jurado es tu madre."] }),
  pelotona: g("Pelota gigante", "rueda", "boing", { dice: ["¡Boiiing!"] }),
  bascula: g("Báscula", "aplasta", "clin", { estados: 7, dice: ["Pesas lo que un bombo.", "Pesas lo que dos gatos y un pato.", "Pesas 300 vinilos.", "Baja, que no me dejas pensar.", "Pesas justo.", "Pesas lo que un altavoz sin cable.", "Error: demasiado estilo."] }),
  canasta: g("Canasta", "tiembla", "golpe", { abre: "pulso" }),
  aguafria: g("Fuente de agua", "tiembla", "burbujas", { don: { t: "toma", n: 3 }, echa: "burbujas", dice: ["Glup.", "Está fría de verdad."] }),
  lockers: g("Taquillas", "tiembla", "metal", { cabe: true, dice: ["Cerrada. Desde 2019.", "Huele a zapatilla con historia."] }),
  // ---------- gallinero ----------
  gallina: g("Gallina", "huye", "gallina", { echa: "plumas", dice: ["¡Coc!", "Co-co-co… ¿qué miras?", "¡COOOC!"] }),
  nido: g("Nido", "tiembla", "pollito", { estados: 2, dice: ["Tres huevos. Calentitos.", "¡Pío!"] }),
  paja: g("Paca de paja", "tiembla", "hojas", { echa: "arena", cabe: true, dice: ["Había una aguja. La he perdido."] }),
  espantapajaros: g("Espantapájaros", "gira", "gallina", { echa: "arena", cabe: true, dice: ["No espanto a nadie. Me traen comida.", "Busco cerebro. O unas gafas."] }),
  valla: g("Valla", "tiembla", "madera", { dice: ["No está para saltarla. Está para mirarla."] }),
  girasol: g("Girasoles", "tiembla", "hojas", { echa: "hojas", dice: ["Miran al sol. O a ti, según el día."] }),
  carretilla: g("Carretilla", "rueda", "ruedas", { dice: ["Tomates, calabazas y una patata con cara."] }),
  gallinerito: g("Caseta de las gallinas", "tiembla", "gallina", { echa: "plumas", cabe: true, dice: ["Ocupado.", "Dentro hay una reunión. No estás invitado."] }),
  // ---------- recreativos ----------
  gancho: g("Máquina del gancho", "tiembla", "gancho", { estados: 4, dice: ["Casi.", "¡Casi!", "¡¡CASI!!", "Lo tenía. Lo tenía."] }),
  futbolin: g("Futbolín", "tiembla", "golpe", { estados: 5, dice: ["Empezamos. 0 a 0.", "¡Gol! 1 a 0.", "¡Gol de portero! 2 a 0.", "2 a 1. Sin molinillo.", "¡3 a 1! El que pierde, paga."] }),
  billar: g("Billar", "tiembla", "bolas", { dice: ["La negra, no. ¡La negra, no!", "A tres bandas. Queriendo, claro.", "Has metido la blanca. Clásico."] }),
  adivina: g("Pitonisa", "late", "magia", { estados: 2, echa: "estrellas", dice: ["FORTUNA", "FORTUNA"] }),
  chicles: g("Máquina de chicles", "tiembla", "moneda", { echa: "burbujas", dice: ["De fresa. O de jabón.", "Azul. El azul no sabe a nada conocido.", "¡Plop! Te ha explotado."] }),
  expendedora: g("Máquina de bebidas", "tiembla", "moneda", { don: { t: "toma", n: 4 }, cabe: true, dice: ["Se ha quedado enganchada. Ya, ya cae."] }),
  // ---------- cine ----------
  cartelera: g("Cartel de estreno", "tiembla", "papel", { estados: 7, dice: ["Próximamente: «Ahora».", "«La venganza del puf».", "«El Pato II: más Pato».", "«Chicharro ríe». Ciencia ficción.", "«Bau en todas partes». La estás viendo.", "«León contra la gravedad».", "«Luismi, vuelve». Basada en hechos reales."] }),
  proyector: g("Proyector", "tiembla", "motor", { echa: "estrellas", dice: ["Trrrrrrrr.", "No mires la luz. Ya la has mirado."] }),
  estatuilla: g("La Palomita Dorada", "late", "fanfarria", { echa: "estrellas", dice: ["Quiero dar las gracias a mi puf.", "¡Discurso! ¡Discurso!", "Mejor crujido en una escena de miedo."] }),
  palomitera: g("Palomitera", "tiembla", "palomitas", { don: { t: "toma", n: 5 }, echa: "maiz", dice: ["¡Pop, pop, pop!"] }),
  claqueta: g("Claqueta", "tiembla", "madera", { estados: 2, dice: ["Otra vez, desde el principio.", "¡Toma 47! ¡Acción!"] }),
  // ---------- azotea ----------
  telescopio: g("Telescopio", "gira", "magia", { echa: "estrellas", dice: ["Una estrella fugaz. ¡Pide algo!", "Veo a Luismi. Saluda desde muy lejos.", "Hay alguien mirando con otro telescopio."] }),
  barbacoa: g("Barbacoa", "tiembla", "fuego", { echa: "humo", don: { t: "toma", n: 8 }, dice: ["Vuelta y vuelta.", "El de las mazorcas eres tú."] }),
  ducha: g("Ducha", "tiembla", "agua", { estados: 2, don: { t: "moja" }, echa: "gotas", dice: ["Cerrada.", "¡Está helada!"] }),
  parabolica: g("Parabólica", "gira", "radio", { estados: 6, dice: ["Solo ruido.", "«Aquí la nave. Bajad la música.»", "«Aquí la nave. No, subidla.»", "Radio Osaka. Suena Luismi pidiendo fideos.", "Tomy, en la menor.", "Resultados de la liga de 1998."] }),
  socorrista: g("Silla de socorrista", "tiembla", "silbato", { cabe: true, dice: ["¡Piiii! ¡En la piscina no se corre!", "¡Piiii! ¡Y fuera tampoco!"] }),
  flamenco: g("Flamenco", "tiembla", "cuac", { dice: ["Lleva a la pata coja desde el martes.", "Olé."] }),
  jardinera: g("Jardinera", "tiembla", "hojas", { echa: "hojas", dice: ["Huele a verano.", "Una abeja te da los buenos días."] }),
  aire: g("Aparato de aire", "tiembla", "motor", { echa: "polvo", don: { t: "flota" }, dice: ["¡Fuuuuuu!"] }),
  gaviota: g("Gaviota", "vuela", "gaviota", { echa: "plumas", dice: ["¡Mío!", "¡Mío, mío, mío!", "Ese bocadillo era mío."] }),
  // ---------- feria ----------
  martillo: g("Martillo de feria", "tiembla", "golpe", { abre: "pulso" }),
  globos: g("Puesto de globos", "tiembla", "globo", { don: { t: "flota" }, dice: ["¡Agárrate!", "Uno solo no levanta a nadie. Ah, pues sí."] }),
  seta: g("Seta gigante", "aplasta", "crece", { don: { t: "talla", k: 1.75 }, echa: "estrellas", dice: ["¡Te has hecho enorme!"] }),
  espejoloco: g("Espejo loco", "gira", "encoge", { don: { t: "talla", k: 0.55 }, echa: "estrellas", dice: ["Pequeñito. Pero matón."] }),
  patitos: g("Tiro a los patitos", "tiembla", "cuac", { abre: "pulso" }),
  papelera: g("Papelera", "tiembla", "eructo", { estados: 2, dice: ["Ñam.", "¡Burp! Perdón."] }),
  direcciones: g("Poste de direcciones", "gira", "madera", { dice: ["Todo queda a la izquierda.", "Osaka: 10.700 km. Luismi ya ha salido.", "«Aquí». Con flecha hacia abajo."] }),
  arbol: g("Árbol", "tiembla", "hojas", { echa: "hojas", cabe: true, dice: ["Ha caído una manzana. Alguien ha descubierto algo.", "Roncero lo abraza los domingos."] }),
  // ---------- playa ----------
  castillo: g("Castillo de arena", "aplasta", "arena", { estados: 2, echa: "arena", dice: ["Reconstruido. Con foso y todo.", "¡Plof! No has visto nada."] }),
  cangrejo: g("Cangrejo", "huye", "tijeras", { dice: ["¡Clac, clac!", "De frente no sé.", "Paso, paso, que voy de lado."] }),
  surf: g("Tablas de surf", "tiembla", "madera", { echa: "arena", cabe: true, dice: ["Hoy no hay olas. Ayer tampoco."] }),
  cofre: g("Cofre del tesoro", "salta", "cofre", { estados: 2, echa: "fichas", cabe: true, dice: ["Cerrado. Con las llaves dentro.", "¡Tesoro! Son de chocolate."] }),
  barca: g("Barca", "tiembla", "madera", { echa: "gotas", cabe: true, dice: ["Tiene un agujero. Pequeño. Varios.", "Se llama «Vuelvo pronto». Es de Luismi."] }),
  balonplaya: g("Balón de playa", "rueda", "boing", { dice: ["¡Va!"] }),
  guitarra: g("Guitarra", "tiembla", "notas", { abre: "notas" }),
  neverita: g("Nevera de playa", "salta", "nevera", { estados: 2, don: { t: "toma", n: 1 }, dice: ["Bien cerrada, que entra arena.", "Limonada fría. Con un poco de arena."] }),
  concha: g("Caracola", "late", "mar", { echa: "burbujas", dice: ["Se oye el mar. Está ahí al lado.", "Se oye a Tomy ensayar."] }),
  // ---------- circuito y estadio ----------
  semaforo: g("Semáforo", "tiembla", "clic", { estados: 3, dice: ["Rojo. Quieto.", "Ámbar. Depende.", "¡Verde, verde!"] }),
  herramientas: g("Caja de herramientas", "tiembla", "metal", { dice: ["Falta la llave del 10. Siempre falta la del 10."] }),
  cono: g("Cono", "salta", "boing", { don: { t: "gorro" }, dice: ["Como sombrero también vale."] }),
  surtidor: g("Surtidor", "tiembla", "agua", { echa: "gotas", dice: ["Lleno, por favor. De zumo.", "Funciona con purpurina."] }),
  podio: g("Podio", "tiembla", "fanfarria", { echa: "papeles", don: { t: "gesto", e: "👑" }, dice: ["Primer puesto en subirse aquí."] }),
  bandera: g("Bandera", "tiembla", "tela", { don: { t: "gesto", e: "🏁" } }),
  kart: g("Kart aparcado", "tiembla", "claxon", { echa: "humo", dice: ["¡Moc, moc!", "Está en venta. Pregunta por Alpi."] }),
  extintorsuelo: g("Extintor", "tiembla", "vapor", { echa: "humo", dice: ["¡Fsssss!", "Era espuma de afeitar."] }),
  copa: g("La Copa", "late", "fanfarria", { echa: "papeles", dice: ["Cabe un litro de horchata. Comprobado.", "¡Campeones! De algo."] }),
  bombo: g("Bombo de la afición", "late", "notas", { abre: "notas" }),
  balones: g("Cesta de balones", "salta", "golpe", { dice: ["Hay uno pinchado. Es el que te ha tocado."] }),
  // ---------- casa ----------
  vater: g("Váter", "tiembla", "cisterna", { estados: 2, echa: "gotas", dice: ["Tapa bajada. Gracias.", "¡Fluuuush! Tapa subida. Mal."] }),
  acuario: g("Acuario", "tiembla", "burbujas", { echa: "burbujas", dice: ["Se llaman Bombo, Caja y Platillo.", "Glu."] }),
  bau: g("Bau de cartón", "tiembla", "papel", { dice: ["Estoy en todas partes. También aquí.", "Soy de cartón, pero te oigo."] }),
  dino: g("Dinosaurio", "aplasta", "rugido", { dice: ["¡ROAAAR! Perdón, tengo tos.", "Raaawr significa hola."] }),
  ventiladorpie: g("Ventilador", "tiembla", "motor", { estados: 2, echa: "papeles", dice: ["Apagado.", "Aaa-a-a-a-aaa."] }),
  xilofono: g("Xilófono", "tiembla", "notas", { abre: "notas" }),
  tarta: g("Tarta", "salta", "soplo", { estados: 2, echa: "humo", dice: ["Velas encendidas otra vez. ¿Quién ha sido?", "¡Fuuu! Pide un deseo."] }),
  // ---------- pared ----------
  ventana: g("Ventana", "nada", "puerta", { estados: 4, dice: ["Hace bueno.", "Ya es de noche.", "Llueve. Aquí dentro, no.", "Eso no es un avión."] }),
  window: g("Ventana", "nada", "puerta", { estados: 4, dice: ["Hace bueno.", "Ya es de noche.", "Llueve. Aquí dentro, no.", "Eso no es un avión."] }),
  aplique: g("Aplique", "tiembla", "clic", { estados: 2 }),
  reloj: g("Reloj", "tiembla", "cuco", { dice: ["HORA"] }),
  cuadro: g("Retrato antiguo", "tiembla", "piedra", { estados: 3, dice: ["Los ojos… ¿se han movido?", "Se han movido.", "¡Me ha sacado la lengua!"] }),
  marco: g("Paisaje", "tiembla", "madera", { estados: 3, dice: ["Atardecer en la playa.", "La misma playa, de noche.", "La misma playa, a las 9 y sin sombrillas."] }),
  estante: g("Repisa", "tiembla", "madera", { estados: 2, dice: ["Reordenado. Peor que antes.", "Reordenado otra vez."] }),
  banderines: g("Banderines", "tiembla", "tela", { echa: "papeles" }),
  bombillas: g("Guirnalda de luces", "tiembla", "clic", { estados: 2 }),
  extintor: g("Extintor de pared", "tiembla", "vapor", { echa: "humo", dice: ["¡Fsssss!"] }),
  tuberia: g("Tubería", "tiembla", "metal", { echa: "humo", dice: ["Clonc, clonc. Alguien contesta.", "Se oye una fiesta al otro lado."] }),
  pizarron: g("Pizarra de jugadas", "tiembla", "tiza", { estados: 3, dice: ["Jugada 1: correr. Jugada 2: correr más.", "La jugada maestra: que marque otro.", "Quien borre esto, limpia."] }),
  pantalla: g("Pantalla", "nada", "clic", { estados: 5, dice: ["Un atardecer. En bucle.", "Partidazo. Empate a nada.", "Noticias: «Todo normal en el hotel».", "Barras de colores que bailan.", "Sin señal. Dale un golpe."] }),
  pez: g("Pez cantarín", "tiembla", "pez", { estados: 2, echa: "notas", dice: ["…", "♪ Llévame al río, que aquí me aburrooo ♪"] }),
  llavero: g("Casillero de llaves", "tiembla", "llaves", { dice: ["Falta la de la 207. Falta siempre.", "Juanfran te mira. Deja la llave."] }),
  diana: g("Diana", "tiembla", "golpe", { abre: "pulso" }),
  interruptor: g("Interruptor", "nada", "clic", { estados: 2, dice: ["¡Luz!", "¿Quién ha apagado la luz?"] }),
  corazon: g("Neón de corazón", "late", "zumbido", { estados: 2, echa: "corazones" }),
  rayo: g("Neón de rayo", "late", "zumbido", { estados: 2, echa: "chispas" }),
  toallero: g("Toallero", "tiembla", "tela", { dice: ["La de la izquierda está seca. Se supone."] }),
  menu: g("Carta de la pared", "tiembla", "tiza", { estados: 6, dice: ["Croquetas. Hoy, de ayer.", "Tortilla con y sin discusión.", "Batido de lo que quede.", "Bocadillo de bocadillo.", "Tostada con vistas.", "Especial de la casa: la casa invita. Mentira."] }),
  poster: g("Cartel", "tiembla", "papel", { dice: ["Detrás hay otro cartel. Y detrás, la pared.", "Fecha: hoy. Hora: tarde."] }),
  teeposter: g("Camiseta enmarcada", "tiembla", "vidrio", { dice: ["Sudada en un concierto. Con certificado."] }),
  golddisc: g("Disco de oro", "gira", "scratch", { echa: "notas", dice: ["Medio millón de copias. Todas de la madre de Tomy."] }),
  flower: g("Flor DANZ", "gira", "magia", { echa: "hojas", dice: ["Florece todo el año."] }),
  mirror: g("Espejo", "late", "magia", { echa: "estrellas", don: { t: "voltereta" }, dice: ["Guapura detectada.", "El reflejo ha tardado medio segundo. Raro."] }),
  // ---------- el barrio ----------
  coche: g("Coche", "tiembla", "claxon", { estados: 2, cabe: true, dice: ["Luces apagadas.", "¡Pi, piii! Alguien ha dejado las luces puestas."] }),
  furgoneta: g("Furgoneta", "tiembla", "puerta", { estados: 2, cabe: true, dice: ["Cerrada. Dentro caben ocho bafles o Cosa.", "Abierta: seis bafles y un bocadillo."] }),
  moto: g("Moto", "tiembla", "motor", { echa: "humo", don: { t: "corre" }, dice: ["¡Brrrum! Corres más un rato."] }),
  bici: g("Bici", "tiembla", "campanilla", { don: { t: "corre" }, dice: ["¡Ring, ring! Piernas de ciclista."] }),
  kiosco: g("Kiosco", "tiembla", "papel", { echa: "papeles", dice: ["Titular: «Un pato gana otra vez».", "Titular: «Bau, visto en dos sitios a la vez».", "Titular: «Chicharro casi sonríe. Los expertos dudan».", "Horóscopo: hoy, metro."] }),
  contenedor: g("Contenedor", "tiembla", "metal", { estados: 2, echa: "papeles", cabe: true, dice: ["Tapa bajada. Se oye masticar.", "Hay un gato. Dice que está ocupado."] }),
  hidrante: g("Boca de riego", "tiembla", "agua", { estados: 2, echa: "gotas", don: { t: "moja" }, dice: ["Cerrada. Casi del todo.", "¡Fiesta del agua!"] }),
  alcantarilla: g("Alcantarilla", "nada", "metal", { estados: 2, echa: "humo", cabe: true, dice: ["Tapada.", "Dos ojos te miran. Parpadean."] }),
  paloma: g("Paloma", "vuela", "hojas", { echa: "plumas", dice: ["¡Fru, fru!", "Volverá. Siempre vuelven."] }),
  obra: g("Valla de obra", "tiembla", "metal", { dice: ["«Obras hasta el lunes». No dice de qué año."] }),
  marquesina: g("Marquesina", "late", "clic", { estados: 3, dice: ["Anuncio: discos que suenan redondo.", "Anuncio: una bola rosa. Sin más.", "Anuncio: aquí podría ir tu cara."] }),
  funda: g("Funda de guitarra", "salta", "moneda", { echa: "fichas", dice: ["Has echado una moneda imaginaria. Se agradece igual.", "Un billete, tres monedas y un botón."] }),
  cubeta: g("Cubeta de discos", "tiembla", "papel", { estados: 2, echa: "notas", dice: ["Todo en su sitio. Más o menos.", "Has sacado uno sin nombre. Los mejores no lo llevan."] }),
  escucha: g("Puesto de escucha", "late", "discos", { estados: 6, echa: "notas", don: { t: "baila" }, dice: ["Suena algo con mucho bajo.", "Suena un saxo a las tres de la mañana.", "Suena a verano y a arena.", "Suena un vinilo rayado: suena un vinilo rayado.", "Suena algo que Tomy jura que es suyo.", "Suena lluvia. O estática."] }),
  gramofono: g("Gramófono", "late", "discos", { echa: "notas", cabe: true, dice: ["Graves no tiene. Dignidad, toda.", "Tu bisabuela ya bailaba con este."] }),
  torredisco: g("Torre de discos", "tiembla", "madera", { cabe: true, dice: ["Se tambalea. No respires.", "El que quieres está abajo del todo."] }),
  casete: g("Casete gigante", "tiembla", "clic", { estados: 2, echa: "notas", dice: ["Parado. Busca un boli para rebobinar.", "Cara B. Siempre la cara B."] }),
  registradora: g("Mostrador", "tiembla", "moneda", { estados: 2, echa: "fichas", dice: ["Cerrada.", "¡Clin! Cuatro monedas y una púa."] }),
  portadas: g("Portadas", "tiembla", "papel", { estados: 3, dice: ["Novedades de esta semana.", "Novedades de hace veinte años.", "Novedades del año que viene. No preguntes."] }),
  muralla: g("Muralla de bafles", "late", "bombo", { echa: "notas", don: { t: "gesto", e: "😱" }, dice: ["PUM. PUM. PUM.", "Lo has notado en los empastes."] }),
  mesaluces: g("Mesa de luces", "late", "laser", { estados: 6, echa: "chispas", dice: ["Todo a azul.", "Todo a rosa.", "Todo a la vez.", "Has tocado el botón que no se toca.", "Goyo hace como que no ha visto nada.", "Todo a negro. Era broma."] }),
  bidon: g("Bidón con fuego", "tiembla", "fuego", { echa: "chispas", dice: ["Calienta y da ambiente.", "Una nube. ¿Alguien tiene nubes?"] }),
  pale: g("Palé", "salta", "madera", { echa: "polvo", cabe: true, dice: ["Cajas para Tomy. En todas pone «frágil». Todas suenan a roto."] }),
  toro: g("Carretilla elevadora", "tiembla", "motor", { estados: 2, cabe: true, dice: ["Abajo.", "Arriba. León quiere subirse."] }),
  torreluz: g("Torre de luces", "tiembla", "clic", { estados: 6, dice: ["Color fijo.", "Mezcla cálida.", "Color frío.", "Mezcla rara.", "Color de atardecer.", "Mezcla de fiesta."] }),
  humareda: g("Máquina de humo", "tiembla", "vapor", { echa: "humo", dice: ["¡Fsssss! ¿Hay alguien ahí?", "Ahora sí que parece una nave."] }),
  flight: g("Caja de material", "tiembla", "cremallera", { estados: 2, cabe: true, dice: ["Cerrada con cuatro cierres y un nudo.", "Un cable. Justo el que no hace falta."] }),
  maritimo: g("Contenedor marítimo", "tiembla", "puerta", { estados: 2, cabe: true, dice: ["Cerrado. Viene de muy lejos.", "Dentro: globos. Nadie los pidió."] }),
  grafiti: g("Grafiti", "late", "soplo", { estados: 3, echa: "polvo", dice: ["Firma nueva. Fresca.", "Otra capa encima.", "Este lo ha hecho alguien con prisa."] }),
  retorno: g("Tu pista", "tiembla", "bolas", { abre: "bolos" }),
  estantebolas: g("Bolas", "tiembla", "bolas", { dice: ["La roja pesa. La rosa pesa más.", "Mete los dedos. Sácalos antes de tirar.", "Una pone «León». Está cuadrada."] }),
  zapatero: g("Zapatos", "tiembla", "ropa", { echa: "polvo", dice: ["El 42 izquierdo y el 39 derecho. Pareja de baile.", "Huelen a victoria. A muchas victorias."] }),
  bolazo: g("Bola gigante", "gira", "bolas", { cabe: true, dice: ["Se ganó en un torneo. Nadie ha podido levantarla."] }),
  boloazo: g("Bolo gigante", "tiembla", "madera", { cabe: true, dice: ["Mide lo que Mono y habla más.", "Lleva aquí desde el 84. De pie."] }),
  batidora: g("Batidos", "tiembla", "vapor", { don: { t: "toma", n: 6 }, dice: ["De fresa. O de rosa. Es un color, no un sabor."] }),
  mesabolera: g("Mesa con batido", "tiembla", "vidrio", { dice: ["Dos pajitas. Un batido. Qué bonito.", "Las patatas son de adorno. Las has mordido."] }),
  marcador: g("Marcador", "late", "gira", { estados: 2, dice: ["Récord de la casa: 300. De Pili.", "¡PLENO! Bueno, es la animación."] }),
  puesto: g("Puesto", "tiembla", "moneda", { echa: "fichas", dice: ["Dos por uno. El uno ya no queda.", "Se mira con los ojos y se paga con fichas.", "Hecho a mano. No dice de quién."] }),
  ropero: g("Ropa de segunda mano", "tiembla", "tela", { echa: "polvo", cabe: true, dice: ["Una chaqueta con hombreras. Y otra dentro.", "Huele a armario y a buenas fiestas."] }),
  ropa: g("Montón de ropa", "aplasta", "tela", { echa: "polvo", cabe: true, dice: ["Todo a una ficha. El montón, a dos.", "Has encontrado un guante. Izquierdo."] }),
  trastos: g("Manta de trastos", "tiembla", "sorpresa", { dice: ["Un teléfono sin números.", "Un marco con la foto de otra familia.", "Una llave. A saber.", "Medio ajedrez. La mitad que pierde."] }),
  naranjas: g("Naranjas", "salta", "globo", { echa: "burbujas", dice: ["¡Que ruedan, que ruedan!", "Dulces. O eso dice el Primo."] }),
  radiovieja: g("Radio antigua", "tiembla", "radio", { estados: 4, dice: ["Interferencias.", "Un partido de 1974. Van empatados.", "Una emisora que solo da la hora. Mal.", "Música. ¡Música! Se ha ido."] }),
  genio: g("Lámpara maravillosa", "tiembla", "magia", { echa: "humo", don: { t: "talla", k: 1.5 }, dice: ["Deseo concedido: más grande. No era ese, ¿no?"] }),
  loro: g("Loro", "salta", "gaviota", { echa: "plumas", dice: ["¡Precio de amigo! ¡Precio de amigo!", "¡Bau! ¡Bau! ¿Dónde está Bau?", "Repite lo que dices. Tú primero.", "¡Alpi no fía! ¡Alpi no fía!"] }),
  jaulas: g("Pajaritos", "salta", "pollito", { echa: "notas", dice: ["Cantan a tres voces. Una va por libre."] }),
  relojes: g("Relojes", "tiembla", "cuco", { dice: ["Cada uno da una hora. Uno acierta dos veces al día.", "HORA"] }),
}

/** Lo de la barra, los grifos, el tablón y las puertas ya hace su trabajo por otro lado. */
export const OFICIO = new Set(["barra", "botellero", "grifo", "tablon", "escaparate", "maquina", "barrabaja", "barrasube", "tubo", "trampilla", "caseta", "senal", "porteria", "poste", "arco", "seto", "muro", "suelo", "respaldo", "cohetes", "boca"])
export const NOTAS = 8
/** Pentatónica: toque quien toque a la vez, suena bien. */
export const ESCALA = [0, 2, 4, 7, 9, 12, 14, 16]
export const TOPE = 60
/** El número que viaja al tocar un objeto: el estado siguiente, o una frase cualquiera. */
export function siguiente(gr: Gracia, ahora: number, azar: number): number { return gr.estados ? (ahora + 1) % gr.estados : Math.floor(azar * TOPE) % TOPE }
const LUCES = new Set(["neon", "corazon", "rayo"])
/** Los de dos estados solo hacen su efecto en uno: la ducha moja abierta; el neón, encendido. */
export const activa = (kind: string, gr: Gracia, n: number) => gr.estados !== 2 || (LUCES.has(kind) ? n === 0 : n === 1)
/** Lo que se lee encima del objeto. */
export function frase(kind: string, gr: Gracia, n: number, cuando = new Date()): string | null {
  if (gr.abre === "pulso") return veredicto(kind, n)
  if (!gr.dice?.length || gr.abre) return null
  const t = gr.dice[n % gr.dice.length]!
  if (t === "HORA") return `${cuando.getHours() === 1 ? "Es la" : "Son las"} ${cuando.getHours()}:${String(cuando.getMinutes()).padStart(2, "0")}. ${cuando.getHours() < 7 ? "¿No duermes?" : cuando.getHours() < 14 ? "Pronto para todo." : cuando.getHours() < 21 ? "Hora de merendar." : "Hora de bailar."}`
  return t === "FORTUNA" ? FORTUNAS[(cuando.getMinutes() + n * 3) % FORTUNAS.length]! : t
}
/** Resultado de las pruebas: de 0 a 10. */
export function veredicto(kind: string, n: number): string {
  if (n >= 10) return { martillo: "¡CAMPANA! Diez de diez", canasta: "¡Triple limpio!", diana: "¡En todo el centro!", saco: "¡El saco pide perdón!", patitos: "¡Pleno! Todos abajo" }[kind] ?? "¡Diez!"
  if (n >= 7) return { martillo: `${n} de 10. Casi suena`, canasta: "Dentro, con toque de aro", diana: `${n} puntos. Buen pulso`, saco: `${n} de 10. Eso ha dolido`, patitos: `${n} patitos` }[kind] ?? `${n}`
  if (n >= 4) return { martillo: `${n} de 10. Se puede más`, canasta: "Al aro… y fuera", diana: `${n} puntos`, saco: `${n} de 10. Un empujoncito`, patitos: `${n} patitos` }[kind] ?? `${n}`
  return { martillo: "Eso ha sido una caricia", canasta: "Ni aro", diana: "Al marco. El marco no cuenta", saco: "El saco ni se ha enterado", patitos: "Los patitos se ríen" }[kind] ?? `${n}`
}
/** Aguja que va y viene: k de 0 a 1. Diez, justo en el centro. */
export const punteria = (k: number) => Math.max(0, Math.min(10, Math.round(10.6 - Math.abs(k - 0.5) * 26)))

const mezcla = (s: string) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h ^= h >>> 13; h = Math.imul(h, 0x5bd1e995); return (h ^ (h >>> 15)) >>> 0 }
/** Dónde se esconde Bau hoy en esta sala. El mismo sitio para todo el mundo. */
export function escondite(dia: string, sala: string, kinds: string[]): number {
  const huecos = kinds.flatMap((k, i) => (GRACIAS[k]?.cabe ? [i] : []))
  return huecos.length ? huecos[mezcla(`${dia}|${sala}|bau`) % huecos.length]! : -1
}
export const DICE_BAU = ["¿Me buscabais?", "Yo ya estaba aquí.", "Shhh. Estoy trabajando.", "También estoy en la otra sala.", "Me has pillado. Una vez.", "Estoy en todas partes."]
