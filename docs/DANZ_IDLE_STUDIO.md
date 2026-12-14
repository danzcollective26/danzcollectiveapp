# DANZ Idle Studio · Primera colección

Desde ARCADANZ se entra en un estudio isométrico de una sola persona. El objetivo de la primera campaña es entregar cinco encargos del colectivo. La ficha de colección muestra qué falta, dónde se fabrica y qué recompensa tiene. Al completar la colección se conservan el taller, el saldo y el equipo para seguir ampliándolos.

<<<<<<< HEAD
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

## Capa de enganche (revisión frente a juegos del sector)

Va en una clave aparte (`danz-idle-meta-v1`, `studio/meta.ts`) para no tocar la partida:

- Ganar fuera: al volver, "Mientras no estabas" con los Loops ganados (tope 2–8 h según Envíos).
- Monedas que vuelan al contador, contador rodante y "+X/MIN" real del último minuto.
- Mejorar ×1 / ×10 / Máx con lo que ganas en cada compra. Hitos ×2 ventas en Nv 10, 25 y 50.
- Sonido sintetizado propio por zona (no usa canciones del colectivo), se apaga en Tú.
- Vida en la sala: repartidor que se lleva las cajas, visitas del equipo, paquetes entre zonas.
- Día y noche según la hora del móvil. Tareas diarias. Colección de 19 piezas. Color de pared.
- Gira (Nv 60 de Música): reinicia el estudio en otro sitio con +50 % para siempre.
- Las ratas tardan más al principio y dan Loops si las echas tú.
- Cámara: dentro de una sala se acerca sola para verla grande; al cruzar a otra sala se aleja y
  vuelve a acercarse al llegar. Si el jugador usa +/− o pellizca, se respeta su zoom en esa sala;
  ◎ devuelve la cámara automática.

## Ritmo, primera partida y colección

- Coste de subir: `0,4 × base × L × 1,05^(L−1)` (barato al principio, más caro arriba). Calidad de
  producto: normal hasta Nv 10, buena desde 11, top desde 31. Se ajustó con
  `node scripts/sim-idle-studio.ts`: Moda abre hacia el minuto 8, Sello hacia el 23 y la primera
  gira llega hacia la hora y media de juego activo (con Repartidor y Cocina) (sin contar lo ganado fuera). La prueba
  `tests/idle-studio-pacing.test.ts` avisa si un cambio rompe ese ritmo.
- Primera partida guiada: una mano pixel señala grabar, cobrar en Envíos y mejorar. Se puede saltar
  y desaparece en cuanto se mejora algo.
- La colección tiene un dibujo pixel por puesto (disco, camiseta, claqueta, trofeo, sello).
- En Estudio, «¿Algo falla?» manda fallos o ideas a la bandeja privada de Yeppo (sección arcade).

## Puestos de apoyo, Repartidor y logros

- Cocina: +4 % a todo lo que se cobra en Envíos y a lo ganado fuera, por nivel (Nv 8 → +32 %).
- Sala: cada visita que entra al estudio deja propina. Crece con el nivel de la Sala y con la
  calidad del mejor producto.
- Seguridad: la rata tarda 1,5 s más en llegar por nivel (9 s de base), más tiempo para tocarla.
- La ficha de cada puesto muestra su efecto y qué gana al mejorar. Los ×2 de los hitos solo se
  enseñan en los puestos que fabrican.
- Repartidor: con Envíos Nv 25 llega alguien que empaqueta y cobra solo en cuanto hay 1 producto
  en el estante. Si tú vas a Envíos, coges tú los mandos. Su llegada se celebra igual que un ×2.
- Logros: 13 retos para siempre (fabricar, cobrar cajas, echar ratas, propinas, abrir todo, la
  colección, la primera gira…), en la hoja Tareas. Premio en Loops del juego, nunca DANZPOINTS.

## Gira, fan VIP e historial

- Cuando se abre todo, el panel «Siguiente paso» apunta a la gira (Música Nv 60). Al llegar dice
  «¡Gira lista!» y al tocarlo sale una pantalla con el local nuevo, el multiplicador y qué te quedas
  (colección, logros, look, pared) y qué empieza de cero (Loops, niveles, estante).
- Fan VIP: desde que Moda está abierta, cada 2,5–4,5 min aparece una estrella «VIP · tócame» durante
  12 s. Si la tocas, Envíos y propinas valen ×2 durante 1 minuto. Sin anuncios ni compras.
  Hay un logro por atender a 5.
- En Estudio, «Tu historial» suma piezas, cajas, mejoras, ratas, propinas, fans VIP, giras y logros.

## Encargos y locales de gira

- Los encargos cuentan cualquier pieza del puesto pedido y suman entre cajas (antes tenía que ir
  todo en la misma caja y con el producto de Nv 1, y al subir Música se quedaba en «0/4 USB»).
  El premio sube con la calidad del producto. Tras los 5 de historia llegan rondas que se repiten
  y piden un poco más cada vez. A la app solo se avisan los 5 de historia (`order-filled`).
- Cada local de gira tiene su fondo pixel: Ibiza (sol, mar y palmeras), Sótano (ladrillo y
  bombillas) y Azotea (ciudad con ventanas encendidas).

## Revisión de robustez (diciembre 2026)

- La partida ya no se pierde al pasar de mil millones de Loops (antes el guardado se daba por roto
  y se empezaba de cero). Tope de 10^15 y números cortos: 2,5MM (mil millones) y 5B (billones).
- `tests/idle-studio-longrun.test.ts` juega 3 giras con la simulación y comprueba cada minuto que la
  partida se guarda y se vuelve a leer igual, y que cada gira es igual o más rápida.
- Cocina, Sala y Seguridad ya no tienen un «trabajo» falso: su botón es «Ir a…» y su efecto va solo.
- Al abrirse un espacio nuevo sale su aviso con lo que aporta (y gana al aviso de «Nv X»).
- Los fondos de gira que no se mueven se pintan una vez por tamaño de pantalla.
- Revisado en iPhone SE, iPad horizontal y escritorio: en pantallas estrechas la ficha plegada y la barra de abajo ya no se cortan.

## Decorar el estudio

- Cada sala abierta tiene **2 rincones de adorno** (18 en total), pegados a la pared del fondo. Se calculan solos (`studio/deco.ts`): nunca tapan un puesto, un sitio del equipo o de las visitas, y se comprueba que, con todos ocupados, ninguna baldosa se queda sin camino (test `tests/idle-studio-deco.test.ts`).
- En **Estudio → Decorar** eliges sala, rincón y adorno. Hay 10 adornos de 300 a 400K Loops (planta, lámparas, vinilos, altavoz, tocadiscos, discos de oro y platino, vitrina, maniquí). Cambiarlo cuesta el precio del nuevo; quitarlo es gratis.
- Es solo estética: no da producción. Hay un logro por decorar 6 rincones.
- La decoración se guarda en `danz-idle-meta-v1` (`deco`) y **se conserva al irse de gira**, igual que el look y la pared.

## Revisión a fondo (13 dic)

- Premio de logros: como mínimo lo que da una tarea del día ahora (sube con Música y con el puesto del logro en la lista), para que no se queden en 60 Loops a media partida.
- Con el aviso de «Has vuelto», la ventana de gira o la guía abiertos no llegan ratas ni fans VIP (antes podía romperse un puesto mientras leías el aviso).
- Vista general (zoom alejado): sin nombres del equipo y los textos que suben no se pisan.
- Móvil en horizontal: el zoom se calcula también por la altura.
- Seguridad ordenada por precio; camiseta oscura con contorno en «Tú»; salas de Decorar en el mismo orden que Puestos.
=======
## De la primera maqueta al sello

Música y Envíos abren desde el principio. Selecciona Música y pulsa **Grabar**. El personaje camina hasta la silla y graba mientras permanece en el puesto. Cuando haya cuatro USB en el estante, elige Envíos y pulsa **Empaquetar**. Las cuatro piezas valen 20 Loops y la primera maqueta añade 12. Los Loops compran mejoras dentro del estudio. La producción se pausa al ocultar la app y la partida se guarda en el navegador.

| Encargo | Cómo se abre el taller | Primer lote | Extra |
| --- | --- | --- | --- |
| Maqueta para el sello | Música abierta al empezar | 4 USB | 12 Loops |
| Club House para el escaparate | Música a nivel 8 | 4 Club House Tee | 20 Loops |
| Clip para el viernes | Moda a nivel 8 | 4 clips | 24 Loops |
| Mecheros para la puerta | Vídeo a nivel 8 | 4 mecheros | 24 Loops |
| Single del sello | Los Primos a nivel 8 | 4 singles | 32 Loops |

Cada caja lleva hasta cuatro piezas del estante por orden de entrada. Las piezas de una colección anterior del mismo taller también sirven para el encargo. Una caja mixta se vende por su valor aunque no complete un encargo. El extra se cobra una vez por encargo.

## Los nueve puestos

Cinco talleres fabrican producto. Envíos lo convierte en Loops. Cocina se abre con Música a nivel 6, Sala con Cocina a nivel 4 y Seguridad con Música a nivel 12. Las tres últimas salas amplían los servicios del estudio. Las mesas de producción incorporan un operador a nivel 30 y un segundo puesto a nivel 60. Los incidentes, las reparaciones, el catálogo y los muebles forman parte de la partida local.

## Dirección gráfica y próximos ajustes

La cámara sigue al personaje y los muebles y las puertas mantienen su posición sobre la cuadrícula. Música y Vídeo comparten paneles acústicos con luces de distinto color. El Sello lleva discos enmarcados. Los ventanales, el suelo con textura y el mobiliario distinguen los talleres del espacio de paso. El catálogo conserva las piezas que aparecen al subir de nivel.

Para cerrar la dirección artística faltan las variantes visibles de piel y pelo en los sprites de movimiento y una revisión del contraste de personajes y carteles al decorar una sala avanzada. Para cerrar la economía falta cronometrar una campaña completa jugada por una persona y ajustar la espera entre talleres. La validación en teléfono físico sigue abierta.

Código en `src/arcade/idle`, arte en `public/idle` y entrada directa en `/test?seccion=arcade&juego=idle-studio`. Los eventos de progreso mantienen `claim: false`. La moneda del juego es local.
>>>>>>> origin/feature/arcade-arte-movimiento
