# DANZ Idle Studio

El juego ya está en este repositorio. No es una tarjeta vacía.

- Código: `src/arcade/idle` (economía) y `src/arcade/idle/studio` (gráficos nuevos)
- Entrada en la app: ARCADANZ, botón DANZ IDLE STUDIO, o `?seccion=arcade&juego=idle-studio`
- Identificador: `idle-studio`
- Los avisos de progreso llevan `claim: false`. Este juego no concede DANZPOINTS.

## Versión hotel isométrico (diciembre 2026)

La parte gráfica se ha rehecho desde cero como un «hotel de píxeles» para el móvil:

- Una nave isométrica con nueve espacios: Música, Envíos, Moda, Vídeo, Los Primos, Sello,
  Seguridad, Cocina y Sala. Los cerrados se ven a oscuras con cinta de obra y su candado.
- Todo se dibuja en código (`studio/pixel.ts`, `furni.ts`, `avatar.ts`, `room.ts`): no hay
  imágenes de otros juegos. Estilo propio con la flor DANZ, el verde lima de ARCADANZ y las
  camisetas reales (Tracks & Cocktails, Club House, Disco Culture).
- Tocas un puesto y tu personaje camina hasta él y trabaja solo. Si sales del espacio, la mesa
  para (o sigue el encargado si ya lo hay). Cada nivel trae muebles nuevos (`studio/layout.ts`).
- El equipo del colectivo aparece en su puesto al 30 y al 60 (Luitzmi, Chicharro, Roncero,
  Juanfran, Cosa, Alpi, Mike, Jokano, León, Tomy) y habla con bocadillos. Sol y Pepe viven en la
  Cocina, Vero y Lux en la Sala, Mono en Seguridad.
- La rata entra por la puerta de Seguridad cada minuto. Si la tocas antes de que llegue, la echas;
  si no, Mono (con su equipo) tiene la probabilidad de siempre de pararla.
- Pantalla completa propia (por encima de Yeppo), cámara que sigue al personaje, arrastrar para
  mirar, pellizcar o botones +/− para el zoom.

La economía (`idle-engine.ts`, `idle-config.ts`, encargos, productos, guardado) no ha cambiado y
las partidas guardadas siguen valiendo. El prototipo anterior queda en
`DanzIdleStudioPrototipo.tsx` sin usar, para poder volver atrás.

La paleta oficial de la app sigue siendo la de ARCADANZ. Conservar la flor y el wordmark.
