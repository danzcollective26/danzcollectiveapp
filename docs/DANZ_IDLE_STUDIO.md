# DANZ Idle Studio · Primera colección

Desde ARCADANZ se entra en un estudio isométrico de una sola persona. El objetivo de la primera campaña es entregar cinco encargos del colectivo. La ficha de colección muestra qué falta, dónde se fabrica y qué recompensa tiene. Al completar la colección se conservan el taller, el saldo y el equipo para seguir ampliándolos.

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
