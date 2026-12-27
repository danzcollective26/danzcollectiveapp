# HOTEL DANZ

Sala común en directo con el píxel isométrico del Idle Studio. Código en `src/arcade/hotel/`.
Se abre con `?seccion=arcade&juego=hotel` o desde `/test`. No concede DANZPOINTS.

| Archivo | Qué hace |
| --- | --- |
| `silla.ts` | Reglas de LA SILLA, puras |
| `wire.ts` | Mensajes, limpieza de textos y comprobación de todo lo que llega de fuera |
| `net.ts` | Conexión con Supabase Realtime (Broadcast y Presence) |
| `room.ts` | Plano, muebles y pintura de EL CLUB |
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

## LA SILLA

Se apuntan hasta 8 personas en 12 s; si son menos de 4, juega la casa. Con música todo el mundo da vueltas
solo; al parar hay que tocar una silla libre. Quien se queda sin silla sale y quien gana lleva la corona
hasta la partida siguiente. Si solo queda la casa, la partida acaba en el acto.

## Ideas sin hacer

Habitación propia para decorar e invitar, más salas (azotea, vestíbulo), más juegos de sala, mensajes privados.
