# OPERACIÓN BAFLE (nombre provisional)

Juego de correr y disparar estilo recreativa de los 90, pedido el 27/12/2026. Código en `src/arcade/bafle/`.
Publicado el 27/12/2026 por orden del propietario («Sí, publícalo ya»): biblioteca del Arcade, recreativa de HOTEL DANZ,
`/test` y `?seccion=arcade&juego=operacion-bafle`. No concede DANZPOINTS.

**Idea:** son las siete y la comunidad de vecinos se ha llevado los bafles y a medio colectivo. Aquí no muere
nadie: a quien le das con la música, sale girando del mapa, para que nada en el suelo parezca un enemigo.

| Archivo | Qué hace |
| --- | --- |
| `level.ts` | Las misiones escritas como datos (`STREET`, `METRO`, `GARAGE`, `ROOF`), con sus carteles y su jefe |
| `engine.ts` | Reglas puras y deterministas; no conoce React ni three.js |
| `crowd3d.ts` | Personas: los luchadores 3D de TEKNO K.O. con proporción adulta, más los vecinos |
| `things3d.ts`, `street3d.ts` | Armas, furgo, barredora y calle, hechas por código |
| `stage3d.ts` | Dibujo, en 3D o en píxel (misma escena, pintada pequeña y con pocos colores) |
| `bosses.ts` | Los jefes de las misiones 3 y 4 |
| `kit3d.ts`, `garage3d.ts`, `roof3d.ts` | Piezas comunes, garaje y azotea |
| `metro3d.ts` | Estación, vías, tren en marcha y cocheras |
| `audio.ts` | Música y efectos sintetizados |
| `BafleGame.tsx` | Menú, mandos y marcador |

Ya montado en la recreativa de HOTEL DANZ (`src/arcade/hotel/machines.tsx`). Para otro sitio: `<BafleGame cabinet onBack={…}/>`. Con `cabinet`
arranca siempre en píxel sin cambiar el aspecto guardado. Ocupa la pantalla
entera, no toca la URL y al desmontarse suelta música, bucle y teclado.

## Vuelta con expertos (27/12/2026)

Petición: «Preséntaselo a un experto de cada cosa […] que le den una vuelta profunda de verdad». Revisaron cuatro
expertos **simulados** por Claude (arte, diseño de juego, personajes y animación, móvil y sonido), con capturas y datos de una
partida entera. Aplicado:

- **Mecánica propia, EL BAFLE SE TRAGA EL RUIDO.** Lo que te tiran por la espalda (zapatilla, maceta, chist, basura) entra en el
  bafle; con cuatro cargas, BOLA pasa a ser DROP. Un discazo carga una y un colega libre, dos. Un golpe quita una.
- **CONGA:** bailes seguidos multiplican los puntos hasta ×5; se corta al recibir un golpe o a los 2,5 s.
- **Avisos:** «!» y sonido propio antes de cada ataque. La escoba embiste en línea recta; el dron se para antes de soltar.
- **Calle:** dos emboscadas más, cubos de agua desde las ventanas y la furgo acaba en los bolardos (antes llegaba al jefe y lo ganaba sola).
- **LA BARREDORA:** tres fases, chorro bajo, alto o a la altura del andamio, y tras embestir se queda calada y recibe el doble.
- **Fallos corregidos:** cinco plataformas a las que no se llegaba saltando, megáfono que atacaba fuera de pantalla, jefe cortado en
  vertical, textos que no seguían a la calle, cuenta atrás que no hacía nada.
- **Aspecto:** bocacalles con cielo, ventanas que hacen de ecualizador por donde ya has pasado, ondas de altavoz en vez de fuego,
  y cada vecino con su postura, su paso y su ropa.
- **Mandos y sonido:** deslizar de FUEGO a SALTAR sin dejar de disparar, pausa mínima en los golpes y música por capas según `heat`.

Propuesto para las siguientes misiones, sin hacer: la escalera o el metro, la junta en el garaje y la azotea.

## Misión 2, EL METRO (27/12/2026)

Tras la vuelta de expertos el propietario dijo «Vale mucho mejor sigamos». El costalero quedó como protagonista hasta que lo sustituyó COSA.
Los bafles van en el primer tren: vestíbulo, andén de la estación SILENCIO, vías en obras, techo de un tren en marcha y cocheras.

- **Enemigos nuevos:** el revisor (tres billetes en abanico, que el bafle se traga), el que llega tarde (corre sin parar y vuelve),
  el obrero (la taladradora manda una onda por el suelo) y la paloma (baja en picado). Pueden atacar tres a la vez, no dos.
- **Trampas nuevas:** vapor del suelo, vagoneta en las vías (súbete a algo; también se lleva a los vecinos) y, en el techo del
  tren, señales (agáchate) y tubos (salta). Todo lo que cruza avisa antes con texto, franja y sonido.
- **Jefa, LA TUNELADORA:** taladro por el suelo, corriente en suelo o pasarelas, derrumbe marcado y megafonía. Tras el taladro se queda calada.
- Récord y medalla por misión. Las dos misiones están a la vista en el menú común; el atrás del móvil pausa y luego vuelve al menú.


## COSA, portada y mejora gráfica (27/12/2026)

Peticiones del propietario: «El protagonista debe ser Cosa» (con foto de referencia), «puede mejorar mucho a nivel gráfico» y una
portada inspirada en Metal Slug con el protagonista.

- **COSA** sustituye al costalero (`cosa` en `crowd3d.ts`): pelo corto, barba larga, camiseta negra con su tira de letras y el bafle a cuestas.
  La foto no está en el repositorio. Quien tuviera guardado otro personaje que ya no existe pasa a COSA.
- **`paint3d.ts`:** suciedad y luz de cada lámpara en el decorado, haces de luz, carteles, fuego pintado y resplandor con corrección de color.
  Si el teléfono no llega, baja la resolución, luego quita el resplandor y al final las sombras. El aspecto píxel no lleva resplandor.
- **Metro:** arcos con vidriera sobre los azulejos.
- **Portada:** `portada-v8.webp` (de pie, con rótulo), `portada-ancha-v8.webp` (tumbado) y `portada-menu-v8.webp` (menú del móvil). COSA dibujado desde
  cero, sin píxeles de su foto, como cartel de acción de los 80: pasamontañas, cinta roja, barba fuera, bate, copa y bandolera de casetes. La v7, hecha
  con su foto, quedó descartada («Nada la portada, ponle un pasamontañas y vuelve al estilo Rambo»). Pendiente del visto bueno.

## Armas, misiones 3 y 4 y auditoría (27/12/2026)

Petición: «Quiero que tenga diferentes armas y diferentes niveles y enemigos etc.» y una auditoría con expertos de todo.

- **Armas nuevas:** BUMERÁN (vuelve y pega dos veces), CONFETI (solo de cerca), HUMO (pasa las carpetas) y COHETES (buscan solos). Con platos, casetes, graves y láser son ocho.
- **EL BATE:** si algo está a punto de darte, pulsar FUEGO en ese momento lo devuelve al que lo tiró. Exige pulsación nueva: con el botón mantenido no sale. También es el golpe de cerca.
- **Misión 3, EL GARAJE:** tres plantas por color, trasteros y sala de juntas. Portero con llaves de ida y vuelta, robot aspirador a ras de suelo, abogada con
  burofax que te sigue; coches, carritos y aceite. Jefa, LA FOTOCOPIADORA: papel, luz de escáner, sellos, copias de vecinos y atasco, que es cuando recibe el doble.
- **Misión 4, LA AZOTEA:** de la mañana al atardecer. Socorrista con flotadores, yogui flotante y vecinos en paraguas; viento, sábanas y colchones que lanzan.
  Jefe, EL MOSCARDÓN: helicóptero con pasada, botes, foco y ráfaga; se enreda en la antena y recibe el doble.
- Una canción por misión. Récord y medalla por misión; los guardados antes se conservan.

**Auditoría.** Seis expertos **simulados** por Claude, no personas, con capturas del juego y doce partidas automáticas por misión.

| Quién | Qué encontró | Qué se ha hecho |
| --- | --- | --- |
| Arte | Textos del marcador ilegibles sobre carteles; en vertical, héroe pequeño | Fondo oscuro tras marcador, avisos y vida del jefe; cámara un 13 % más cerca en vertical |
| Diseño de juego | Jefe de la calle: 55 de 92 s y casi todos los golpes; embestía a la vez que mandaba escobas | 28 de 65 s; espera a que caigan los refuerzos |
| Originalidad | La portada llevaba bate y el juego no; poca variedad de armas (65 de 92 s con platos) | Bate jugable, cuatro armas y más cajas; 36 de 65 s con platos |
| Desarrollo | Dos misiones escritas a mano en ocho sitios del código | Cada misión es un bloque de datos |
| Funcionamiento | Una emboscada podía dejar a un vecino al otro lado de un hueco y no acabar nunca (misión 4) | Corregido y con prueba para todas las misiones |
| Sonido | Dos canciones para todo | Una por misión y aviso propio para cada enemigo |

Sin hacer, propuesto: mando de consola, niveles de dificultad y dos jugadores.

## Diez expertos por separado (28/12/2026)

Pedido del propietario: buscar herramientas útiles, decidir qué expertos tendría un estudio y pasarles el juego sin que se comuniquen. Son expertos simulados por Claude, cada uno con el mismo material y sin ver a los demás. Notas: diseño 7, niveles 7, tacto 7, arte 7, animación 6,5, sonido 5, interfaz 6,5, gráficos y fluidez 6,5, fallos 6, guion 7.

**Fallos corregidos**
- Al morir o ganar, el panel no salía hasta tocar algo (`over` en `BafleGame.tsx`).
- El ORO se perdía si no batías la puntuación, y al revés. Récord y medalla se guardan aparte.
- Tragar ruido parado daba puntos sin fin. Con el bafle lleno ya no puntúa.
- Morir dentro de una emboscada se la saltaba. Había sitios donde nadie llegaba: pasados 14 s sin bailes, baja una paloma.
- En pantalla ancha, los vecinos de las emboscadas aparecían a la vista. Los colchones se cortaban si no mantenías SALTAR. La furgo no acertaba de cerca y flotaba sobre un hueco.

**Mandos y pantalla:** tirón del pulgar hacia arriba en FUEGO para saltar, palanca que nace bajo el pulgar, tumbado con el suelo por encima de los botones, cámara lenta en los primeros batazos, avisos que se leen también con movimiento reducido, franja de peligro sin parpadeo y con rayas, borde rojo y empujón al recibir.

**Jefes y ritmo:** chorro bajo de la Barredora saltable, refugio en la embestida, la Fotocopiadora busca a quien se sube a la mesa, caja con arma a dos tercios y a un tercio de su energía, azotea y metro con menos peligros a la vez, arma de reserva a la mitad, conga hasta ×8.

**Imagen:** los vecinos bailan 0,4 s antes de salir (tres a la vez como mucho), golpes con el tronco, peso al caer, retroceso por arma, jefes que se encogen al avisar y bailan al caer, rojo solo para lo que hace daño, Moscardón blanco y turquesa, y COSA con la cinta roja y la canana de casetes de la portada (sin pasamontañas).

**Sonido (medido, no oído):** bombo con cuerpo, DROP en el siguiente pulso, arreglo que crece con la misión, avisos entre 900 y 2.400 Hz que apartan disparos y música, aviso del jefe que dice si saltar (sube) o agacharse (baja), victoria a tiempo.

**Fluidez:** los cuerpos y sombreadores se preparan antes de empezar, movimiento intercalado para 90 y 120 Hz (`smooth.ts`), quitar sombras sin recompilar, sonido dormido en pausa. Falta medirlo en un móvil.

**Textos (de Claude, sin aprobar):** final de la azotea, hilo entre misiones, cada vecino con sus frases, rótulos distintos en cada emboscada.

## Todo lo propuesto (28/12, OB16)

El propietario pidió «Hagamos todo eso» y después «Publicalo». Publicado el 29/12 (6265505, PR 201):

- **NOCHE ENTERA:** quinto modo. Las cuatro misiones seguidas; se conservan armas, bolas y puntos, y hay tres rondas para toda la noche (`carryOver`, `carryOn(g, true)`). Medalla según las rondas gastadas. No tiene tabla en la clasificación común: haría falta una migración.
- **Discos de oro y sellos:** tres discos por misión, uno dentro de un bafle de la pared que se abre a tiros, y tres sellos por misión (`SEALS`) que se guardan entre partidas.
- **Garaje:** barra de altura en la −1, apagón en la −2, vecinos que salen de los trasteros y agua que frena en la −3.
- **Metro:** trenes que pasan en sentido contrario y empujan (hay que agacharse) y una estación en la que el tren no para.
- **Animaciones:** carrera, andares, lanzamientos, golpes y victoria salen de «KayKit Character Animations 1.1» de Kay Lousberg (CC0), convertidas con `scripts/bafle-moves.mjs` a 20 KB en `moves.ts`. Los bailes y saltos siguen hechos a mano: KayKit no trae bailes.
- **Ajustes:** zurdos, con calma (cinco vidas y un 20 % más lento; no entra en la clasificación común), vibración y mando de consola (`pad.ts`).

**Falta lo que depende del propietario:** temas y voces del colectivo (hay que recibir los archivos), BrowserStack y PostHog (hay que conectar las cuentas; no hay nada preparado en el código).

## Comprobado y sin comprobar

- `tests/bafle.test.ts`: un jugador automático acaba las cuatro misiones enteras en dos semillas y dos anchos de pantalla; además, bafle, DROP, conga, plataformas, bolardos, jefe calado, armas, bate, viento, colchones, jefes nuevos y que nadie quede al otro lado de un hueco.
- `tests/e2e/bafle.spec.ts`: menú, mandos, pausa, cambio de aspecto y salida en el navegador.
- Sin comprobar: un mando de consola de verdad (solo su lectura con datos simulados), fluidez, tacto de los mandos y sonido en un móvil real; la dificultad con personas.

## Pendiente de decidir por el propietario

**27/12, segunda prueba:** «la jugabilidad mola mucho»; el protagonista y los gráficos le parecían genéricos. Propuesta:
EL COSTALERO (bafle a cuestas, costal y faja). Se probaron tres estilos de pocas tintas (cartel, grabado y gris con
color) y los descartó: el fondo se entendía peor y todo parecía lo mismo. No repetirlos. Queda el 3D a todo color, con
colores y locales propios por tramo (`STRETCHES`, `landmarks`) y amanecer según se avanza (`HOURS`).
Las siguientes misiones deben subir dificultad y cambiar trampas y enemigos.

Decidido el 27/12: 3D en Arcade y píxel en la recreativa. Tras probarlo, el propietario pidió una estética más
adulta (calle de noche, colores sucios, cuerpos sin cabezón, mandos sobrios) y que no se apelotonaran las cosas:
los vecinos guardan distancia, atacan como mucho dos a la vez y la calle tiene menos trastos. Faltan nombre, personajes, portada, y qué misiones siguen.
Ideas: el metro a primera hora, el polígono con la nave, y la junta de propietarios como final; dos jugadores.

## Móviles reales y medición anónima (29/12)

Elegido por el propietario en tarjeta: «Los dos, primero móviles reales». Publicado el 30/12 (PR 210, e661983).

Probado el juego publicado en BrowserStack con un Samsung Galaxy S23 (Android 13, Chrome) y un iPhone 15 (iOS 26, Safari): menú, primera partida y pausa. Dos fallos en el Samsung, los dos corregidos:

- **FUEGO se cortaba por la derecha** con la pantalla de 360 puntos de ancho. Los mandos ocupaban 388 y ahora se encogen en proporción (`--u` en `bafle.css`).
- **La segunda partida salía sin pintar**: si el móvil había ido lento, la siguiente empezaba sin sombras, sin mapa de sombras, y todo lo que recibe luz desaparecía. Ahora ese mapa se dibuja una vez (`shadeless` en `stage3d.ts`).

BrowserStack solo deja pulsar, no arrastrar: la palanca, la fluidez y el sonido siguen sin comprobar en un móvil real.

**Medición** (`stats.ts`): PostHog, proyecto europeo 359364, sin su librería. Cuatro avisos: `bafle_empieza`, `bafle_cae`, `bafle_gana` y `bafle_sale`. Cada uno lleva misión, punto del camino (de diez en diez, o «jefe»), segundos, puntos, vidas, imágenes por segundo, modo, personaje, aspecto, con calma y si es Arcade u hotel.

- Sin cuenta, nombre, cookies ni nada guardado en el móvil. El identificador es aleatorio, distinto en cada partida, así que no se pueden juntar dos partidas de la misma persona ni saber cuánta gente juega: se cuentan partidas.
- Sin lugar. La dirección IP llega a PostHog, como a cualquier servidor, y el proyecto está puesto para no guardarla.
- Callado en local y en pruebas, con «No rastrear» y si se apaga en los ajustes del menú. En las vistas previas de Vercel cuenta como `entorno = preview`.

## Comité de expertos, tanda 1: gráficos (30/12)

El propietario pidió un comité de expertos y eligió en tarjeta «Todo, empezando por gráficos», viendo cada tanda antes de publicar. Publicado el 30/12 (PR 210, e661983).

- **La música enciende el sitio.** Por donde ya ha pasado COSA barren tres focos de color a compás; por delante está apagado (`CLUB` en `paint3d.ts`). En la azotea, que no tiene pared, los focos cortan el cielo (`beams` en `roof3d.ts`). El fondo pierde algo de color para que se lean los cuerpos.
- **COSA como en la portada**: pasamontañas, sin mangas, más ancho y con el bafle más grande. Los conos del bafle se encienden según se carga, en vez de un aro alrededor.
- **Vecinos** con siluetas distintas, tres bailes a compás (antes salía siempre el mismo) y un gesto al recibir. El último golpe para la imagen 0,03 s.
- **Se lee mejor**: un solo aro por explosión y por detrás de los cuerpos, franja de peligro detrás y con borde, chispas estiradas, color de boca por arma, jefes sin velo blanco al recibir, protegido parpadea entero y no en gris, y menos rojo en objetos que no hacen daño.
- **Menos tirones**: la malla de cada persona ya no recalcula su esfera al aparecer; quitar el brillo ya no compila sombreadores a la vista.
- **Nitidez**: el móvil empieza en 1,5 y sube a 2 si aguanta cuatro segundos seguidos; si luego no puede, baja y no lo intenta más en esa sesión.
- Aviso «LLAMANDO A LOS VECINOS» desde el principio de la carga. El juego está en la lista de los que se abren sin conexión.
- FURGO ENTERA pide haberse montado: antes se regalaba. La medición añade `tirones`, el tanto por ciento de imágenes que llegan tarde.

Mirado en capturas de las cuatro misiones con tarjeta gráfica emulada. **Sin comprobar en un móvil real**: fluidez y nitidez con estas luces.

## Comité de expertos, tanda 2: cómo se juega (30/12)

Publicado el 30/12 (PR 210, e661983). «Con calma» conserva las reglas de antes.

- **En guardia**: el revisor y el socorrista paran lo ligero por delante mientras se acercan o avisan (`guarding` en `engine.ts`). Entran lo pesado, el bate, la espalda y el segundo que quedan abiertos tras tirar.
- **Platos y casetes ya no borran lo que te tiran**: hay que batearlo, esquivarlo o tragárselo. El burofax sí, porque persigue. Aporrear FUEGO no batea: hace falta soltar 0,3 s antes.
- **Más presión**: la siguiente oleada sale cuando queda uno; emboscadas de tres a cinco; la cámara se asoma más allá del cierre y una flecha dice de qué lado vienen.
- **Jefes más cortos**: 130, 180, 260 y 210 de energía (antes 145, 255, 330 y 260).
- **Armas**: bumerán 3,2; el humo llega más lejos y frena a la mitad; el confeti empuja. El arma guardada se cambia tocando su nombre o con E.
- **Al repetir ronda** vuelven las cajas con premio, y el panel dice qué te dio y qué hacer.
- **Pantalla**: la carga del bafle rodea a BOLA; vibración, zurdos, menos movimiento y empezar de nuevo en la pausa.
- Garaje: un chorro de vapor y una mancha de aceite menos.

Las misiones se terminan con el jugador simulado de las pruebas. **La dificultad con personas está sin comprobar.**

## Comité de expertos, tanda 3: sonido y retos (30/12)

Publicado el 30/12 (PR 210, e661983).

- **A compás:** las cadencias de las armas caen en partes del compás de la canción y no pierden restos entre pasos; los disparos gordos (graves, bumerán, confeti, cohetes, bajo) suenan en el medio paso más cercano, a 54 ms como mucho. El disparo en sí no espera, solo su sonido.
- **DROP** con golpe propio, que también se oye con la música apagada. Avisos, bailes y explosiones suenan por el lado del que vienen; muchas explosiones juntas ya no saturan.
- **PASAR EL ACTA** (`acta.ts`): al ganar una misión se comparte un enlace con misión, reparto y puntos (`&acta=1-…`), sin nombre ni servidor. Quien lo abre juega la misma con los puntos a batir en el marcador. Si la misión cambia, los enlaces viejos dejan de valer. No protege de quien edite el enlace a mano: es un pique entre amigos, no una clasificación.
- **ORDEN DEL DÍA** (`orden.ts`): una misión con una regla (una vida, solo humo, solo cohetes, solo confeti, apagón, junta plena), igual para todos y hasta medianoche de Madrid. 24 días seguidos recorren las 24 parejas. Sin DANZPOINTS, sin clasificación, sin sellos ni récord de misión. Sale en «Retos de hoy» y con `&reto=hoy`.
- **Ropa de COSA** por sellos: bafle de oro con 3, todo de negro con 6, de after con 9.
- **Final en la azotea:** quien hayas soltado entra a bailar con el protagonista, ocho segundos y con botón para saltarlo.
- **Decisiones de Claude, sin aprobar:** nombres, frases y reglas del día, y los sellos que pide cada ropa.
- **Sin comprobar:** sonido de oído, compartir desde un móvil real y dificultad de las reglas con personas (un jugador simulado termina las cuatro misiones con todas menos «una vida», que es la misión normal sin repetir).

## Segunda vuelta del comité y fallos corregidos (30/12)

Los mismos ocho expertos simulados sobre la versión con las tres tandas: media de 6,3 a 6,8. Informe: https://claude.ai/artifact/5ovQKqDzWMmBH54UmYV3rV. Corregido y publicado el 30/12 (PR 210):

- La música calla siempre con la app oculta, también después de ganar, y vuelve al volver.
- Panel de victoria en dos columnas tumbado, sin desplazamiento a 740×360, y por encima del marcador.
- El acta recibida se guarda (`save.acta`) hasta ganarla o dejarla, y el botón grande de la portada la acepta. Al caer dice cuánto faltaba.
- El reto del día se comparte con día y puntos (`&reto=hoy&acta=d-…`); si es de otro día, lo dice. La portada cambia de orden a medianoche.
- La nitidez cambia antes de pintar (dejaba un fotograma negro). Un móvil fijo a 30 imágenes recupera la nitidez si quitarla no ayuda.
- Un guardado con campos dañados ya no impide abrir el juego. E y Q no cambian de arma en pausa.

Propuesto entonces: rehacer golpe, baile y salida y separar fondos (elegido, sección siguiente); vecinos que aprieten; sonido para altavoz de móvil; clasificación del reto diario (sin decidir).

## Golpe, baile, salida y fondos (30/12)

Elegido por el propietario en tarjeta: «Seguir con lo visual». Publicado el 30/12 (PR 210, e661983).

- **Golpe:** el vecino se dobla hacia atrás, destella y suelta lo que llevaba (escoba, zapatilla, maceta, llaves…), que sale volando.
- **Baile** (`dances.ts`): cuatro bailes de cuerpo entero, una postura marcada por tiempo de la música, con cadera, rodillas, giro completo y la cara siempre a la vista. Dura 1,1 s (antes 0,87); siguen siendo tres a la vez como mucho.
- **Salida:** se agacha, salta en estrella y se va por arriba y por delante del decorado. Ya no vuelve a caer ni atraviesa balcones.
- **Fondos:** paredes del fondo con menos color y escaparates con género y menos luz; conos de los altavoces de la azotea en ciruela y chimeneas gris azulado; el rojo vivo queda sobre todo para COSA y lo que hace daño. Borde de luz más fuerte en COSA. Al apuntar arriba, el arma ya no le tapa la cara. El colega liberado se aparta.
- **Jefes:** pierden chapa a dos tercios y a un tercio de energía y se rinden en tres golpes. El Moscardón ya no queda tapado por su barra, y esa barra no pisa el botón de cambiar de arma.
- **Final en la azotea:** cámara más cerca y hasta siete vecinos bailando con el grupo (cuatro si el móvil va justo).
- Con «menos movimiento» no vuelan objetos ni chapas y no hay aplastamientos ni vueltas en el aire.
- **Sin comprobar:** fluidez en un móvil real, sobre todo en el final, que dibuja más cuerpos.

## Vecinos que aprietan (30/12)

Elegido por el propietario en tarjeta: «Publicar y seguir». Publicado el 30/12 en el PR 218. «Con calma» conserva los vecinos de antes y las reglas de emboscada van más despacio.

- **Ritmo:** la siguiente oleada entra con dos vecinos en pie (antes uno) y en fila más junta; escoba, tardón, paraguas y obrero aguantan más; la escoba embiste desde más lejos. Entre dos y cuatro vecinos por misión alcanzan por la espalda (`back` en `level.ts`), con flecha en el borde.
- **Emboscadas con regla propia** (`rule` en `level.ts`, `RULE_EVERY` en `engine.ts`), una por misión: cubos de agua con marca en el suelo (calle), frenazos del tren que empujan a un lado y a otro (metro), coches por los dos lados (garaje) y olas de la piscina (azotea). El cartel dice qué hacer. Cubos, coches y olas también se llevan a los vecinos.
- **Garaje:** una trampa por planta. Barras, apagón, puertas y, en la última, agua con coches. Fuera el aceite, el vapor y los coches de las otras plantas.
- **Jefes:** Tuneladora 180 → 144 y Moscardón 210 → 168. El bate pega a un jefe calado.
- **DROP:** tragar carga dos en vez de una, así que con dos se llena; el batazo ya no carga; llega a 8 y quita 30 a un jefe (antes 6 y 14).
- **Armas:** casetes 150, láser 1,1 de daño, cohetes 22 con más golpe y más radio; el arma guardada se conserva entera.
- **Orden del día:** en las reglas de arma única, las cajas dan vida o bolas.
- **Medido con jugador simulado** (seis partidas por misión, sin límite de vidas): tiempo con alguien atacando antes de los jefes, calle 12 → 19 %, garaje 14 → 20 %, azotea 20 → 21 %, metro igual (39 %); vecinos que caen sin llegar a atacar, calle 73 → 49 %, garaje 60 → 41 %, azotea igual (50 %). La calle va del 42 al 40 % del tiempo sin nadie a la vista; metro y azotea suben un poco (32 → 35 % y 32 → 38 %). Nunca más de siete a la vez.
- **Sin comprobar:** dificultad con personas y un móvil real.

## Sonido en el móvil (30/12)

Elegido por el propietario en tarjeta: «Publicar y seguir con el sonido». En rama, sin publicar.

- **Bajo y bombo en un altavoz pequeño:** el bajo se dobla una octava arriba sin graves, el bombo lleva un golpe de palo y lo que añade la saturación por encima de 300 Hz va más fuerte. Los graves profundos se contienen antes del limitador, que se los comía todo.
- **Armas:** todas esperan a su sitio en la canción, una vigésima de segundo como mucho, y cada una tiene un ataque propio. Graves, bajo y explosiones tienen cuerpo en el rango que un móvil reproduce.
- **Avisos:** los coches, las olas y la sirena también apartan la música y los disparos; viento y marcas suenan más.
- **DROP:** golpe más corto y más arriba, para que no se trague lo que viene detrás.
- **Menos cortes:** la música se prepara con un cuarto de segundo de antelación (antes 0,13 s).
- **Medido** grabando el sonido del juego sin tiempo real y quitando lo que un altavoz pequeño no da (por debajo de 400 Hz): la partida gana 4 dB, el arranque de la misión 6, el DROP y los graves entre 5 y 12; el golpe del bombo sobresale 7 dB (antes 3). La energía por debajo de 250 Hz baja del 89 al 40 %. Los avisos siguen sobresaliendo 13 dB. Nada llega al tope.
- **Sin comprobar:** de oído, ni en un móvil real ni con auriculares. Con auriculares el grave pesa menos que antes.
