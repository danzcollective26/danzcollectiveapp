# HOTEL DANZ

Sala común en directo con el píxel isométrico del Idle Studio. Código en `src/arcade/hotel/`.
Se abre con `?seccion=arcade&juego=hotel` o desde `/test`. No concede DANZPOINTS.

| Archivo | Qué hace |
| --- | --- |
| `plano.ts` | Medidas (46 × 36 baldosas) y caminos, con agua |
| `partida.ts` | Reglas de los cuatro juegos de grupo, puras |
| `balon.ts` | Balón del campo pequeño |
| `toboganes.ts` | Recorridos de toboganes y trampolín |
| `machines.tsx` | Qué juego abre cada recreativa |
| `wire.ts` | Mensajes, limpieza de textos y comprobación de todo lo que llega de fuera |
| `net.ts` | Conexión con Supabase Realtime (Broadcast y Presence) |
| `room.ts` | Zonas, muebles y pintura |
| `world.ts` | Gente, movimiento, partida, cámara y dibujo |
| `HotelDanz.tsx` | Entrada, controles y chat |

## Cómo funciona en directo

- No hay tablas ni migraciones y no se guarda nada: mote, aspecto, posición y mensajes viven en la conexión.
- Cada toque manda solo el destino; cada pantalla calcula el mismo camino.
- Manda («anfitriona») quien lleva más tiempo con la sala a la vista: mueve a la casa en la partida y decide quién llegó antes a cada silla. Si se va u oculta la app, otra persona sigue la partida.
- 12 personas por sala y 5 copias (Club, Club 2…). El plan gratuito de Supabase da 200 conexiones y 100 mensajes por segundo en total, contando cada entrega.
- Con la app oculta un minuto, se corta la conexión; al volver, se entra de nuevo.
- Sin conexión se puede jugar igual con la gente de la casa.

## Chat

- Sin cuenta: frases hechas y gestos. Con cuenta: texto libre de 90 caracteres.
- Enlaces, correos y teléfonos se tapan al enviar y al recibir. Cualquiera puede silenciar a otra persona en su pantalla.
- Límite conocido: el canal es público, así que alguien con conocimientos técnicos podría conectarse sin la app y saltarse «sin cuenta no se escribe» o hacerse pasar por anfitriona. Para cerrarlo hace falta un canal privado con políticas en `realtime.messages` (migración) y un sistema de avisos con moderación.

## Zonas

Club (pista, barra, sofá), recreativos, escenario con pantalla, campo de fútbol, piscina con dos toboganes y
trampolín, camas elásticas, terraza con segunda barra y la calle de El Pato. «Ir a…» lleva andando a cualquiera.
Lo que se dice subido al escenario sale en su pantalla (quien silencia a alguien tampoco lo ve ahí).

## Juegos de grupo

Una partida a la vez en toda la sala, hasta 8 personas y 14 s para apuntarse; con menos de 4 juega la casa. Quien
gana lleva la corona. La anfitriona decide el resultado y los tableros salen de una semilla, así no se envían.

- **La Silla**: al parar la música, toca una silla libre.
- **Colores**: se canta un color y se apaga el resto del suelo. Cada ronda hay menos baldosas y menos tiempo.
- **Tiburones**: en la piscina, cada franja roja es el camino de un tiburón.
- **El Pato**: se mantiene pulsado para andar; si el pato mira y te mueves, vuelves a la salida.

El fútbol no tiene turnos: quien pasa por el balón lo chuta y a los 5 goles se reinicia el marcador.

## Recreativas

Abren juegos de la app a pantalla completa sin salir de la sala: el resto ve que estás jugando. Un juego nuevo
necesita un componente con `export default` y la prop `onBack`, y una línea en `machines.tsx`. La máquina `bafle`
está reservada para el juego de acción que se diseña aparte (`src/arcade/bafle/BafleGame.tsx`).

## Ideas sin hacer

Habitación propia para decorar e invitar, más salas (azotea, vestíbulo), mensajes privados.
