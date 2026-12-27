# HOTEL DANZ

Un hotel por salas, en directo, con el píxel isométrico del Idle Studio. Código en `src/arcade/hotel/`, carpeta que comparte con EL LOCAL (`Local.tsx` y los archivos que nombra `docs/DANZ_IDLE_STUDIO.md`).
Se abre con `?seccion=arcade&juego=hotel` o desde `/test`. No concede DANZPOINTS.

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
| `net.ts` | Conexión con Supabase Realtime: una conexión por sala y otra de recepción (quién está dónde) |
| `room.ts` | Qué hay en cada sala y pintura |
| `world.ts` | Gente, movimiento, partida, cámara y dibujo |
| `Sala.tsx` | Una sala: lienzo, conexión, chat y controles |
| `paneles.tsx`, `Marcador.tsx`, `personaje.tsx` | Mapa, ascensor, tienda, decorar, trabajos, desafíos, cartel de partida y ropa |
| `HotelDanz.tsx` | Entrada, cambio de sala, turno de trabajo y avisos |

## Cómo funciona en directo

- No hay tablas ni migraciones y no se guarda nada en el servidor: mote, aspecto, posición y mensajes viven en la conexión.
- Cada sala es un canal distinto. Solo se reciben los mensajes de la sala en la que estás; de las demás solo se sabe cuánta gente hay.
- Cada toque manda solo el destino, como mucho tres por segundo; en los karts, un aviso cada 0,6 s al apretar o soltar; cada pantalla calcula el mismo camino.
- Manda («anfitriona») quien lleva más tiempo con la sala a la vista: mueve a los bots en la partida y decide quién llegó antes a cada silla. Si se va u oculta la app, otra persona sigue la partida.
- 12 personas por sala y 5 copias (El Club, El Club 2…). El plan gratuito de Supabase da 200 conexiones y 100 mensajes por segundo en total, contando cada entrega.
- Con la app oculta un minuto, se corta la conexión; al volver, se entra de nuevo.
- Sin conexión se puede jugar igual, con bots.
- Cada persona ocupa una sola conexión con dos canales: sala y recepción.

## Chat

- Sin cuenta: frases hechas y gestos. Con cuenta: texto libre de 90 caracteres.
- Enlaces, correos y teléfonos se tapan al enviar y al recibir. Cualquiera puede silenciar a otra persona en su pantalla.
- Límite conocido: el canal es público, así que alguien con conocimientos técnicos podría conectarse sin la app y saltarse «sin cuenta no se escribe» o hacerse pasar por anfitriona. Para cerrarlo hace falta un canal privado con políticas en `realtime.messages` (migración) y un sistema de avisos con moderación.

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

- Se empieza con 150 fichas y una habitación de 8 × 8, ampliable a 10 y 12, ya amueblada con 18 cosas. El botón «Mi cuarto» lleva a ella desde cualquier sala. 103 objetos; algunos solo se ganan con desafíos.
- Fichas: jugar con gente 12 (25 si se gana), con bots 4 (8), hasta seis partidas con bots al día; trabajos; desafíos; 40 de regalo cada día.
- Tres desafíos al día, iguales para todo el mundo, y el resto sin prisa.
- La habitación se puede abrir a visitas mientras su dueño está dentro: se envía al entrar alguien y se comprueba al llegar.
- Todo se guarda **solo en el dispositivo** (`danz-hotel-casa-v1`). Para llevarlo a la cuenta hacen falta tablas (migración). Las fichas no son DANZPOINTS y no se compran con dinero.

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

## Lo que se mueve solo

Cinco personas de la casa pasean por el hotel y se montan en las atracciones. Cambian de sala y su destino sale de la hora, igual que el
giro de la noria, el tiovivo y el tren: todas las pantallas coinciden sin enviar nada. En los karts los bots conducen con
una cuenta fija a partir de la semilla. La foto se hace en el propio móvil (compartir o descargar) y no se sube.

## Recreativas

Abren juegos de la app a pantalla completa sin salir de la sala: el resto ve que estás jugando. Un juego nuevo
necesita un componente con `export default` y la prop `onBack`, y una línea en `machines.tsx`. La máquina `bafle`
está reservada para el juego de acción que se diseña aparte (`src/arcade/bafle/BafleGame.tsx`).

## Ideas sin hacer

Guardar la habitación en la cuenta, cambiar o regalar objetos, mensajes privados, más trabajos.
