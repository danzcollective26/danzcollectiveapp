# HOTEL DANZ

Un hotel por salas, en directo, con el píxel isométrico del Idle Studio. Código en `src/arcade/hotel/`, carpeta que comparte con EL LOCAL (`Local.tsx` y los archivos que nombra `docs/DANZ_IDLE_STUDIO.md`).
Se abre desde la biblioteca de Arcade (portada `public/arcade/hotel-danz/portada-v1.webp`, dibujada con los muñecos y objetos del juego), con `?seccion=arcade&juego=hotel` o desde `/test`. No concede DANZPOINTS.

| Archivo | Qué hace |
| --- | --- |
| `salas.ts` | Las 14 salas del hotel, los cinco sitios del barrio y todas las conexiones entre ellas |
| `plano.ts` | Medidas y caminos, con agua |
| `partida.ts` | Reglas de los nueve juegos de grupo, puras |
| `balon.ts` | Balón del campo pequeño |
| `toboganes.ts` | Recorridos de toboganes y trampolín |
| `parque.ts` | Montaña rusa, noria, tiovivo, circuito de karts y laberinto: solo geometría |
| `atracciones.ts` | Dibujo del parque y de los karts |
| `pincel.ts` | Lo que comparten los pintores |
| `muebles.ts` | Dibujo de los muebles propios |
| `calle.ts`, `barrio.ts`, `formas.ts` | Fachadas, viaducto, pistas y objetos del barrio |
| `bolos.ts`, `pista.ts` | Física de los bolos, sin azar, y la pista vista de cerca |
| `faenas.ts` | Los cuatro trabajos del barrio: reglas y dibujo |
| `viaje.tsx` | El viaje en metro |
| `cosas.ts`, `pared.ts` | Dibujo de los objetos de suelo y de pared, y el papel de las paredes |
| `decorado.ts` | Qué objeto va en cada sitio de cada sala |
| `gracias.ts` | Qué hace cada objeto al tocarlo |
| `tocar.ts`, `ruidos.ts` | Movimientos, chispas y gorros; sonidos |
| `primerplano.ts`, `manos.tsx` | Instrumentos y pruebas dibujados de cerca, y la foto |
| `casa.ts` | Habitación propia: catálogo, qué cabe dónde y comprobación al recibirla |
| `bolsillo.ts` | Fichas, inventario, desafíos y guardado en el dispositivo |
| `trabajos.ts` | Los siete trabajos |
| `cine.ts` | Los tres cortos y su horario |
| `machines.tsx` | Qué juego abre cada recreativa |
| `wire.ts` | Mensajes, limpieza de textos y comprobación de todo lo que llega de fuera |
| `net.ts` | La portería (sitio y cuánta gente hay) y la sala en directo |
| `cuenta.ts` | Partida guardada en la cuenta y su copia en el dispositivo |
| `room.ts` | Qué hay en cada sala y pintura |
| `world.ts` | Gente, movimiento, partida, cámara y dibujo |
| `Sala.tsx` | Una sala: lienzo, conexión, chat y controles |
| `paneles.tsx`, `Marcador.tsx`, `personaje.tsx` | Mapa, ascensor, tienda, decorar, trabajos, desafíos, cartel de partida y ropa |
| `HotelDanz.tsx` | Entrada, cambio de sala, turno de trabajo y avisos |

## Cómo funciona en directo

Usa la migración `20261228090000_danz_hotel_live.sql`, aplicada el 27/12/2026. Sin ella, el hotel funciona pero cada persona va sola.

- Hace falta cuenta para ver gente. Sin cuenta se juega, se trabaja y se decora igual, a solas.
- La portería (`HotelDesk`) pide sitio al servidor (`danz_hotel_pulse`) al entrar, al cambiar de sala y cada 20 segundos. Un sitio sin renovar se pierde a los 70 segundos. Cada cuenta ocupa uno: entrar desde otro dispositivo cierra el anterior.
- Con ese sitio se abre la sala (`HotelNet`): dos canales privados por la misma conexión. En el de la sala van movimientos, gestos y partidas; en el de voz solo escribe el servidor (chat, «busca gente» y expulsiones). Las políticas de `realtime.messages` comprueban el sitio al entrar.
- Lo que ven los demás es un código de 12 letras, nunca el identificador de la cuenta.
- Manda («anfitriona») quien lleva más tiempo con la sala a la vista. Si se va u oculta la app, otra persona sigue la partida.
- Con la app oculta un minuto, se suelta el sitio y la conexión; al volver, se entra de nuevo.

### Línea rápida por Cloudflare

- Los pasos, gestos y partidas van por `cloudflare/salas` cuando toda la sala está conectada ahí (`linea.ts`). Si falta uno, o Cloudflare está lleno o no contesta, van por Supabase como siempre, sin cortar la partida.
- Quién entra, quién está, el chat y las expulsiones siguen en Supabase. El nombre de la línea es una clave al azar que solo ven quienes tienen sitio en la sala, y cambia cuando se echa a alguien.
- El hotel gasta como mucho la mitad del plan gratuito, para no dejar sin sitio a los juegos rápidos. A solas no abre línea.
- Con una partida en marcha el latido va cada cuatro segundos en vez de quince. Al caerse la línea, quien no lleva la sala vuelve a preguntar cómo va.
- **Contador del servidor (HD12)**: `worker.js` apunta el gasto cada veinte mensajes, porque una sala dormida lo olvidaba. Subido a `danz-salas` el 30/12 con el sí del propietario; sin probar en vivo.

### Cortes, relojes y expulsiones (HD12)

- A quien se le corta se le guarda el sitio doce segundos: la partida sigue en las dos pantallas y, si no vuelve, acaba o sigue sin esa persona. Salir a propósito avisa y no hace esperar.
- Quien entra se pone detrás de quienes ya estaban, diga lo que diga la hora de su móvil, y no lleva la sala hasta saber cómo va.
- A quien se echa se le ignora desde ese momento, aunque su app siga conectada.
- Una fase que no llega se pregunta a los tres segundos de pasarse de hora.

## Aforo

- El plan gratuito de Supabase da 200 conexiones y 100 mensajes por segundo para toda la app, contando cada entrega.
- 120 personas en directo como mucho, 10 por sala y hasta 8 copias de cada una. Lleno, se entra a solas y se pasa al directo cuando alguien sale.
- Ya no hay canal general: cuánta gente hay lo dice el servidor por HTTP, que no gasta mensajes. En casa con la puerta cerrada no se abre conexión, y a solas en una sala no se manda nada.
- El destino de cada toque sale al momento con poca gente y se agrupa (hasta 2,5 s) según `load`, la suma de los cuadrados de cada sala.
- Con partidas de otros juegos en marcha, a una sala con gente solo se entra si queda sitio en el directo (`danz_live_turns`); si no, a solas.
- Son cálculos: no se ha medido con gente real. Si muchas salas se llenan a la vez, lo primero que se agota son los mensajes, no las conexiones.

## Chat y moderación

- El servidor firma cada mensaje con la cuenta que lo escribe, tapa enlaces, correos y teléfonos, y limita a 3 cada 3 segundos y 20 por minuto. Se guardan tres días para poder adjuntarlos a una denuncia y después se borran.
- Tocar a alguien: saludar, silenciar o denunciar. La denuncia lleva lo que esa persona escribió en la sala en la última hora; no dice quién denuncia y silencia a esa persona para ti.
- Tres denuncias de personas distintas en un día pausan su chat una hora.
- Quien administra puede expulsar una hora desde la sala. En el panel de administración (con doble factor) se revisan las denuncias: sin problema, silenciar un día, expulsar un día o para siempre, y levantar sanciones.
- El dueño de una habitación puede echar a una visita durante una hora.
- Límite conocido: el chat y la entrada no se pueden falsificar, pero los movimientos y las partidas los calcula cada móvil. Alguien con conocimientos técnicos **y con cuenta** podría hacer trampas en un juego o mover a otro personaje; se le puede expulsar. Una expulsión corta el chat y las entradas al instante, y una conexión manipulada puede seguir escuchando esa sala hasta que caduque su sesión.
- `export_my_data` todavía no incluye los datos del hotel. Al borrar la cuenta se borran con ella.

## Salas y conexiones

| Planta | Salas |
| --- | --- |
| 3 | Azotea (piscina, toboganes, terraza) |
| 2 | Cine, Recreativos, Mi habitación |
| 1 | Gimnasio (La Bomba y Pintura), El Gallinero (El Pato) |
| Baja | Vestíbulo, Cafetería, Tienda de Alpi |
| Sótano | El Club |
| Exterior | La Feria, La Playa, El Estadio, El Circuito |
| El barrio | La Calle, Tienda de discos, La Bolera, La Nave, El Mercadillo |

Al barrio se sale por la puerta del vestíbulo. De la calle se entra andando a la tienda de discos y a la bolera, y el metro
para en los cinco sitios. El tren que cruza el viaducto sale de la hora: lo ve igual toda la calle.

Se pasa por puertas y carteles, en ascensor (azotea, recreativos, habitación, gimnasio y vestíbulo) y por atajos de
bajada: barra de Recreativos a Gimnasio, barra de Gimnasio a Vestíbulo, tubo de la Azotea al mar de la Playa, tubo del
Cine a la Cafetería y trampilla de El Gallinero a El Club. El mapa lleva a cualquier sala de un toque.

El atrás del móvil va paso a paso (`backStep.ts`): recreativa, panel, partida, entrada del hotel y biblioteca.

## Habitación, fichas y desafíos

- Se empieza con 150 fichas y una habitación de 8 × 8, ampliable a 10 y 12, ya amueblada con 18 cosas. El botón «Mi habitación» lleva a ella desde cualquier sala. 112 objetos; algunos solo se ganan con desafíos.
- Fichas: jugar con gente 30 (45 si se gana), con bots 4 (8), hasta seis partidas con bots al día. Una partida de menos de 15 segundos no paga. Cinco turnos de trabajo al día se cobran enteros y los demás a la mitad; desafíos; 40 de regalo cada día.
- Ocho caprichos de 600 a 2.500 fichas. Lo que no alcanza se puede marcar para ahorrar y se ve cuánto falta.
- La llave de la 207 (`llave.ts`): cinco notas en cinco salas, cada una lleva a la siguiente. El rastro de Luismi: seis objetos que hablan de él.
- Atrasar el reloj del móvil no da otro regalo diario.
- Tres desafíos al día, iguales para todo el mundo, y el resto sin prisa.
- La habitación se puede abrir a visitas mientras su dueño está dentro: se envía al entrar alguien y se comprueba al llegar.
- Con cuenta, fichas, armario, habitación, mote y personaje se guardan en ella (`cuenta.ts`, `danz_hotel_save`) y siguen en cualquier dispositivo. Los cambios se suben agrupados cada 4 segundos; si otro dispositivo guardó antes, gana lo de la cuenta y se avisa. Lo jugado sin cuenta pasa a una cuenta vacía; si las dos tienen cosas, se pregunta.
- Sin cuenta se guarda en el dispositivo (`danz-hotel-casa-v1`). Las fichas no son DANZPOINTS, no se compran con dinero y las cuenta el móvil: no deben dar premios reales.

## Todo se toca

- Cada objeto de las salas y de la habitación tiene una entrada en `GRACIAS`: gesto, sonido, lo que suelta y, si procede, frase, estados o un efecto en la persona (gorro, bebida, encoger, crecer, flotar). `tests/hotelDanz.test.ts` falla si se coloca uno que no hace nada.
- El toque mira el dibujo, no la baldosa. El personaje se acerca y lo usa. Lo ve toda la sala (`{t:"obj"}`), y quien llega después encuentra lo que cambia de estado como quedó.
- Los instrumentos y las pruebas se ven de cerca, sin panel: se toca el propio dibujo (varios dedos a la vez; en guitarra, piano y xilófono se puede pasar el dedo). En martillo, canasta, diana, saco y patitos algo va y viene y se toca en el momento bueno. El fotomatón saca una foto que no se sube.
- Cada tipo de objeto que se prueba por primera vez da 2 fichas. Bau se esconde cada día en un sitio distinto de cada sala.

## Trabajos

- **Camarero** (Cafetería, 75 s): coger el vaso que pide cada mesa y llevarlo antes de que se canse.
- **Botones** (Vestíbulo): tres maletas a la sala del cartel, contrarreloj y sin mapa.
- **Limpieza** (Feria y Playa, 60 s): doce cosas tiradas.

Los del barrio se hacen de cerca, tocando el dibujo, y el turno acaba al cerrarlo:

- **Dependiente de discos** (75 s): describen una portada y hay que encontrarla entre seis parecidas.
- **Luces de la nave** (80 s): repetir el orden en que se encienden los focos, cada vez más largo.
- **Mecánico de la bolera** (70 s): levantar los bolos tumbados antes de que llegue la bola, cada vez más deprisa.
- **Puesto del mercadillo** (75 s): el cliente sube su oferta y se harta; cerrar el trato por encima de lo que costó.

## Cine

Tres cortos propios dibujados al vuelo, con subtítulos y un descanso entre medias. Salen de la hora: toda la sala ve lo mismo.

## Juegos de grupo

Una partida a la vez en cada sala, hasta 8 personas. Hacen falta dos; al apuntarse, el resto del hotel recibe un aviso
con un botón para ir. «Probar con bots» completa hasta cuatro con bots, siempre con «Bot» en el nombre, antena y el cartel
«Prueba con bots». La anfitriona decide el resultado y los tableros salen de una semilla, así no se envían.

- **La Silla**: al parar la música, toca una silla libre.
- **Colores**: se canta un color y se apaga el resto del suelo. Cada ronda hay menos baldosas y menos tiempo.
- **Tiburones**: en la piscina, cada franja roja es el camino de un tiburón.
- **El Pato**: se mantiene pulsado para andar; si el pato mira y te mueves, vuelves a la salida.

- **Karts**: tres vueltas; se mantiene pulsado para acelerar y se suelta antes de cada curva. Entrar pasado es un trompo.
- **La Bomba**: quien la lleva la pasa al chocar; explota entre 7 y 14 s después y elimina.
- **Pintura**: 30 s para pisar más baldosas que nadie.

- **Bolos**: tres turnos de dos bolas, todo el mundo a la vez y cada cual en su pista. Pleno, 15 puntos; todos en dos bolas, 13; si hay empate, se tira otro turno. Por la red solo va cómo sale la bola: cada pantalla calcula la misma caída y la anfitriona apunta los puntos. Fuera de partida se puede tirar en cualquier pista tocando su retorno de bolas.

- **Fútbol**: dos equipos, 90 segundos o cinco goles. Arrastrar corre y «Chutar» tira a puerta: de lejos se falla más, y un rival en medio lo rebota. Los bots que juegan con una persona hacen de portero. Fuera del partido, el balón sigue suelto para quien pase.

## Jugar juntos

- En el Vestíbulo, «Jugar» lista los juegos con quién busca gente. Al acabar, «Otra» apunta a la siguiente partida, que empieza sola con quien se haya apuntado. Quien llega a media partida también se apunta.
- Mientras se espera se puede jugar con bots y el hotel sigue avisando a la gente.
- **La Hora DANZ**: jueves de 21:00 a 21:30 (Madrid), un juego distinto cada semana (`hora.ts`). Día y hora elegidos por Claude, sin aprobar. Se salta los jueves que caen en 24, 25 y 31 de diciembre y 1 y 5 de enero.

## Noche, música y fluidez

- El Club y La Nave se ven de noche, con focos lentos y sin destellos; con «reducir movimiento» quedan quietos. Tres bailes al compás de la sala.
- Sonido propio, sin archivos: las notas de quince músicas en `musica.ts`, el fondo de cada sala en `ambiente.ts`, los avisos de las partidas en `avisos.ts`, los murmullos en `voces.ts` y quien lo toca todo en `sonido.ts`, con limitador. Volúmenes medidos con un filtro que imita el altavoz de un móvil; **falta oírlo en un móvil** (HD14, publicado el 31/12/2026). Sonido, música y vibración se quitan por separado; el fondo y los avisos van con el sonido.
- El cielo y la viñeta se guardan ya pintados. En reposo se pinta a unos 30 fotogramas y con un panel abierto a unos 12. **Sin medir en un móvil real.**

## Teclado, lector de pantalla y texto ampliado

- Las flechas andan según se ve la sala, también en los juegos de correr; Intro usa lo más cercano y se dice qué es. El foco entra en el panel que se abre y vuelve a la sala.
- El cartel de la partida solo se lee en voz alta cuando pasa algo, no a cada segundo.
- Por debajo de 300 px de ancho (texto al 200 % en un móvil) los botones bajan de línea.

## Convivencia (HD12)

- El filtro de `modales.ts` entiende insultos letra a letra, amenazas, teléfonos con barras o en palabras y correos deletreados. Los motes ya no rechazan «Mari Conde».
- Con quién has coincidido se recuerda media hora, aunque cambies de sala.
- **Migración autorizada el 30/12, pendiente de que el propietario la pegue en Supabase**: `20261230160000_danz_hotel_care.sql`. Repite el filtro en el servidor, acepta denuncias hasta media hora después de coincidir y guarda para quien modera lo que se escribió antes de filtrarlo (tres días, o lo que dure la denuncia). Sin ella, denunciar desde otra sala responde «Ya se ha ido».

## Lo que se mueve solo

Cinco personas de la casa pasean por el hotel y se montan en las atracciones. Cambian de sala y su destino sale de la hora, igual que el
giro de la noria, el tiovivo y el tren: todas las pantallas coinciden sin enviar nada. En los karts los bots conducen con
una cuenta fija a partir de la semilla. La foto se hace en el propio móvil (compartir o descargar) y no se sube.

## Recreativas

Abren juegos de la app a pantalla completa sin salir de la sala: el resto ve que estás jugando. Un juego nuevo
necesita un componente con `export default` y la prop `onBack`, y una línea en `machines.tsx`. La máquina `bafle`
abre OPERACIÓN BAFLE en píxel (`cabinet`), con el menú propio del juego.

## Ideas sin hacer

Cambiar o regalar objetos, mensajes privados, más trabajos.

## Que lleguen los amigos (HD13, 31/12/2026, publicado)

- `src/entrada.ts` convierte `/hotel` en la dirección de siempre antes de cargar la app. `vite.config.ts` crea `dist/hotel/index.html` con la tarjeta del enlace y `vercel.json` la sirve.
- `sala=casa-<código>` lleva a la habitación de alguien. El código es el mismo que ya ven los demás en la sala; no lleva mote ni cuenta. Solo se entra si está dentro y con la puerta abierta.
- `InviteWaiting` vuelve solo al hotel tras identificarse; en los demás juegos sigue el botón.

## Un motivo para volver, también a solas (HD15, 31/12/2026, publicado)

- `retos.ts`: marcas personales de los nueve juegos y el reto de cada día. El reto sale de la fecha, sin servidor: el mismo para todo el mundo, dieciocho metas en total. Vale con bots.
- Un sello por reto cumplido, guardado como número de día en `sellos`. No caducan. Con 7, 15 y 30 llegan la gallina, el podio y la carretilla, que no se venden.
- `bots.ts`: Paco despistado, Lola deprisa, Manolo lento y seguro, Puri la difícil. Salen en orden sorteado. El nivel (0 a 2) sube tras tres victorias seguidas y baja tras dos derrotas; solo cuenta en partidas con bots y una sola persona.
- Primer día (`GUIA` en `bolsillo.ts`): cuatro pasos en cualquier orden, con aspa para saltarlo. Quien ya jugaba antes no lo ve.
- `album.tsx`: sellos, objetos de cada sala (en sombra los que faltan) y marcas. Se abre desde las fichas.
- Los datos nuevos van dentro de lo que ya guardaba el bolsillo: sin tablas nuevas.

## Que se vea de 10 (HD16, 31/12/2026, publicado)

- `letras.ts`: letra propia de 5×7 para paredes, fachadas y suelo. Ocupa lo mismo que la anterior.
- `sombras()` en `room.ts`: una sombra de contacto bajo cada objeto, pintada con la sala. No cuesta nada por fotograma.
- `estadio.ts`: el Estadio al aire libre, con gradas, focos, vallas, pista roja y público que salta con los goles. El escenario pasa a ser la grada de animación y conserva lo que hacía: lo que se dice encima sale en el marcador.
- Gallinero de tierra rastrillada con tablón de salida y el pato en pedestal; el foco se pone rojo cuando mira. Gimnasio de tarima, con lienzo para Pintura y colchonetas para La Bomba. Cada puesto del Mercadillo vende algo distinto.
- `pasos.ts`: House, Disco y Techno, ocho tiempos cada uno. Chutar mueve la pierna y el gol lo celebra el equipo que marca.
- Ropa: siete cortes, cuatro prendas de arriba, tres de abajo y seis zapatillas. El aspecto son diez números; en la sala viaja partido en `l` (siete, los de siempre) y `x` (lo nuevo) para que quien no haya actualizado siga viendo a los demás. Quien entra por primera vez sale con un aspecto al azar.
- En el Club y la Nave la gente se dibuja más clara, con filo de color, porque la noche se pinta encima.
- Karts: la cámara mira tres baldosas por delante, hay flechas antes de las curvas y el semáforo da la salida. Colores llena la pantalla y, como Tiburones, se dirige arrastrando el dedo.

## Cuidar a la gente (HD17, 31/12/2026, en rama)

- `ayuda.tsx`, «Normas y ayuda»: en Ajustes y en la lista de gente. Normas, qué hacer si alguien molesta, 112, ANAR (900 20 20 10) y 017, un mensaje a DANZ (va a la bandeja de Yeppo como «ayuda») y lo que guarda el hotel. Teléfonos comprobados el 31/12 en anar.org, lamoncloa.gob.es y prensa.
- Bloquear deja a la persona como una sombra gris: sin cara, nombre, voz, gestos ni baile. Ella no lo sabe y sigue pudiendo leer lo que se escribe en la sala.
- `cuidado.ts`: si alguien pide teléfono, redes, fotos, edad, dirección o verse a solas, a quien lo lee se le ofrece denunciar o bloquear, una vez por persona. No tapa nada ni avisa a nadie más: es una lista de frases, y se escaparán otras.
- Migración `20261231150000_danz_hotel_cuidar.sql`, **sin aplicar**: motivo de cada sanción (`danz_hotel_mine`), aviso a quien denunció de que se ha revisado (sin decir qué se decidió), horario del chat (siempre, de 17:00 a 22:00 o solo La Hora DANZ) y cierre automático si una denuncia de acoso o de datos, con algo escrito, lleva una hora sin que nadie abra la lista de Administración. Abrirla cuenta como mirarla. El horario empieza en «siempre», como ahora. Sin ella la app funciona igual y dice «por decisión de quien modera».
- La Hora DANZ: cuenta atrás de tres minutos y Luitzmi entra a presentarla en la sala que toque. A la hora seguida, una vez, se propone estirar.
- «Bot Loli» es Bot Lola, la estatuilla del cine es una palomita dorada, la seta gigante es violeta y el cuerpo se llama 1 y 2. Cuatro frases rápidas más, al final de la lista para que quien no haya actualizado no las confunda.
- Al arrastrar para dirigir (Colores, Tiburones, Pintura, La Bomba y Fútbol), un gesto rápido se quedaba a medias: se perdía el último punto. Corregido en `steer`.
- **Fuera, porque necesita abogado:** edad, política de privacidad y borrar la cuenta. Descartado por ahora: cuentas nuevas sin chat quince minutos.
