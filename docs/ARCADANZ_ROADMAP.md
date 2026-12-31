# DANZ: mejoras y próximos juegos

Actualizado: 16 de noviembre de 2026. Este documento distingue el trabajo actual de las propuestas de futuro. Las diez mejoras están aceptadas como línea de trabajo progresiva; Arena y Persecución están publicados dentro de DANZ Collecta; DANZPORTER (antes Kart Mini) tiene tres modos locales, presentación 3D, garaje mecánico, daños y boxes publicados (PR 34–38), con validación GPU pendiente.

Registro general de tareas, decisiones, dependencias y evidencia vigente:
[Revisión y pendientes de DANZ](REVISION_Y_PENDIENTES_DANZ_2026-11-15.md).
Consultar ese registro para el estado de entregas posteriores y los pendientes
de música, galería, cuenta, puntos y administración.

## Base conservada y ampliación actual

- Jack y Groove conservan sus portadas exactas. DANZ Collecta incorpora la portada aprobada «Día de cobro», con su protagonista de seguridad, en el bloque de PR 30.
- Biblioteca ARCADANZ con imágenes completas y apertura de cada juego en una vista inmersiva.
- Yeppo conserva su flor y sus tres paseos; se acerca a una tarjeta real, alinea la mano y sincroniza la reacción. El recorrido se cancela al desplazarse o cambiar el tamaño de la pantalla.
- Vinyl Cut y Scratch Session se conservan como modos de Groove Ninja.

## Las diez mejoras aceptadas

| Mejora | Trabajo previsto |
| --- | --- |
| 1. Acceso más sencillo | Revisar Google/correo y recuperación de cuenta. |
| 2. Fotos más rápidas | Mejorar carga, navegación y descarga. |
| 3. Buscador | Encontrar contenido con menos pasos. |
| 4. QR y pasaporte más fiables | Conservar y recuperar pases y sellos. |
| 5. DANZPOINTS más claros | Explicar saldo, progreso y canjes. |
| 6. Arcade más espectacular | Mejorar gráficos, animaciones y presentación. Este bloque avanza la biblioteca y las portadas. |
| 7. Armas diferenciadas | Dar personalidad y comportamiento a las armas. |
| 8. Yeppo más vivo | Ampliar movimientos e interacciones. Este bloque avanza el contacto con tarjetas. |
| 9. Administración más ágil | Mejorar gestión de contenido, incidencias y sugerencias. |
| 10. PWA más sólida | Revisar instalación, estabilidad y experiencia móvil. |

Son mejoras sobre funciones existentes; esta lista no afirma que todas estén terminadas.

## Diez ideas de juegos recuperadas

| Juego | En qué consiste |
| --- | --- |
| DANZ Pinball | Rebotes, rampas y combos en una mesa con vinilos, flor y motivos del colectivo. |
| Break the Beat | Romper bloques con una bola y una pala, con estética de cabina y música. |
| Yeppo Invaders | Defender la pista de oleadas de enemigos al estilo arcade espacial. |
| Flor Blocks | Encajar piezas que caen, con colores y motivos DANZ. |
| Pong Collective | Devolver una pelota con una pala y jugar duelos rápidos. |
| Backstage Maze | Recorrer laberintos, recoger objetos y encontrar la salida del backstage. |
| DANZ Dominó | Dominó con fichas personalizadas del colectivo. |
| Memoria de la Crew | Encontrar parejas de caras, logos y objetos de DANZ. |
| Yeppo Pilla-Pilla | Perseguir o escapar entre obstáculos, con rondas cortas y cambio de papeles. |
| DANZ Kart Mini | Carreras cortas con karts propios, derrapes, atajos y objetos. |

DANZ Idle Studio sigue siendo otro concepto previo, independiente de esta lista.

## Prioridades de duelos y estructura vigente

El usuario quiere juegos 1 contra 1 en un mismo móvil y también conectándose online. Prioriza un juego original inspirado en la mecánica de Bomberman, Yeppo Pilla-Pilla y DANZ Kart Mini. Quiere una estética propia con acabado premium: personajes reconocibles, escenarios cuidados, animaciones fluidas, efectos claros y menús consistentes.

| Propuesta | Dirección visual y controles locales | Futuro modo online |
| --- | --- | --- |
| Arena DANZ, nombre provisional | Vista superior con profundidad; arenas de club, obstáculos destructibles, flor y explosiones de sonido/pétalos. Controles en extremos opuestos del móvil horizontal. Arte, personajes y niveles originales. | Sala por código, una persona en cada móvil y partidas sincronizadas. |
| Yeppo Pilla-Pilla | Arenas legibles, Yeppo animado, amagos, persecución y cambio de roles. Dos zonas de control para compartir pantalla. | Duelo de persecución, con sincronización de posiciones y capturas. |
| DANZ Kart Mini | Circuitos desde arriba o isométricos, karts personalizados, derrape y efectos de velocidad. Evaluar aceleración automática para que dos personas puedan manejarse cómodamente en un móvil. | Cada jugador con su propio móvil y controles completos. |

Pong encaja muy bien en pantalla compartida. Pinball, Dominó y Memoria permiten competir por turnos. Flor Blocks y Break the Beat admiten variantes de duelo, que necesitarían diseño adicional.

Los modos online requieren además de los gráficos: salas, conexión y reconexión, sincronización de estado y validación de resultados. No se presentan como disponibles hasta implementarlos y probarlos.

El usuario ha confirmado los tres: arena original inspirada en Bomberman, Yeppo
Pilla-Pilla y DANZ Kart Mini. La aprobación corresponde a su desarrollo; el
primer prototipo de Arena DANZ ya incluye duelo local. La nueva Persecución se integra dentro de DANZ Collecta; Kart tiene beta local publicada en PR 34; los modos online siguen pendientes. La biblioteca, Yeppo y `/test` ya tienen una primera entrega publicada; el
bloque actual reúne Arena y Persecución en DANZ Collecta. Las portadas existentes aprobadas no se vuelven a generar.

## Hugging Face y tareas aplazadas

Se mantiene la preferencia por herramientas gratuitas útiles y las reglas de
consulta de documentación y complementos recogidas en `AGENTS.md`.

El usuario ha aclarado que no quiere trabajar ahora en nuevos QR. La integración
artística de Hugging Face se reserva para cuando la necesite. El trabajo previo
queda conservado en Git en la rama `future/qr-art-hugging-face`; no se incluye ni
se activa en esta entrega. El bloque actual sigue siendo Arcade, Yeppo y `/test`.

## Arena DANZ — primer prototipo local

- Duelo para dos personas en el mismo móvil, con dos mandos independientes y teclado.
- Pista simétrica de club, cajas destructibles, altavoces que frenan las ondas,
  discos con mecha de 1,9 segundos, explosiones en cadena y mejoras de alcance/capacidad.
- Rondas de hasta 60 segundos; gana el primero en conseguir tres victorias.
- Ilustración vectorial propia, personajes flor y renderer Phaser 4.2.1 cargado
  bajo demanda. No se sustituyen los motores ni las portadas de Jack y Groove.
- Beta local: sin salas online ni recompensas competitivas. El rival automático
  se incorpora después en Último turno (PR 32).
- Accesible desde la biblioteca y `/test`. Auditoría y límites en
  `docs/AUDITORIA_ARENA_DANZ_2026-11-15.md`.


## DANZ Collecta — decisión e integración posterior del 15/11/2026 (vigente)

El propietario reúne Arena y Pilla-Pilla bajo **DANZ Collecta**, una sola portada
con selección de modos. La portada «Día de cobro», con el protagonista de
seguridad y la factura pagada, ha sido aprobada para implementación. El tono
mezcla orden en las fiestas y humor con cuentas/facturas; los protagonistas de
las otras portadas mantienen su identidad. Jack y Groove no se rediseñan.

- Arena conserva el motor de discos, cajas, cadenas y rondas. Persecución añade
  un minuto de persecución con captura, cambio de papeles, obstáculos y sprint.
- En ambos, mandos enfrentados: izquierda/derecha girados en horizontal y
  arriba/abajo en vertical. Las direcciones se interpretan desde cada jugador;
  girar el móvil pausa y libera las entradas.
- Biblioteca y `/test` abren Collecta. Los enlaces directos `juego=arena` y
  `juego=pilla-pilla` se conservan. `juego=collecta` abre sus modos.
- **Contra la máquina — Último turno** está publicado en PR 32. Rival local
  real con búsqueda de rutas, previsión de cadenas y el mismo motor de Arena.
- El lore de los modos está publicado en PR 31. La integración gráfica del
  protagonista humano sigue pendiente; las flores actuales son personajes beta.
- Groove recibe cabina detallada, efectos suaves y Trazo Club, cosmético local
  desbloqueable con 20 cortes. BPM/música reales y ranking siguen pendientes.

Estado de este bloque: publicado y verificado, PR 30. CI 181: build, 205
pruebas internas, 486 de navegador y 14 offline correctas sin reintentos.
Auditoría conectada y comprobación pública completadas en
`AUDITORIA_COLLECTA_Y_GROOVE_2026-11-15.md`. Rival IA y acabado de personajes
siguen pendientes; no se presentan como terminados.


## Nuevo bloque: turnos de Collecta y joystick

- **Arena — Cierre de pista**: el encargado frente a la crew, flightcases con
  etiquetas de cuentas y discos de aviso. Victoria en tres rondas, como antes.
- **Persecución — Pasa el marrón**: quien persigue lleva la factura; al pillar
  se la entrega al rival, aparece «Trámite cerrado» y cambian los papeles. Gana
  quien más capturas haga en 60 segundos; llevar la factura al final no decide
  por sí solo el resultado.
- Portada exacta conservada. Introducción, diálogos de pausa/resultado, objetos,
  roles y señalética siguen el mismo tono del encargado y el cierre de fiesta.
- Cada jugador elige flechas o joystick en el hub. Joystick analógico para
  Persecución y cardinal para Arena, enfrentados y sin movimiento al soltar.
- Publicado en PR 31 (`3fea5cb0`), producción READY y revisión pública correctas.
  Build y 211 pruebas internas correctos; revisión manual de tres tamaños.
  CI no arranca: multitoque/rotación/offline automatizados pendientes (T04).
  No incluye la IA rival, online ni un rediseño de los personajes humanos.


## Continuación: Contra la máquina — Último turno

Publicado en PR 32 (DC03), `df97f676`. Rival automático que busca
caminos, rompe flightcases y prevé cadenas para escapar antes de colocar disco.
Un mando P1 derecho, flechas/joystick y teclado, sin cambiar las reglas del duelo.
Build y 219 pruebas internas correctos. Auditoría:
`AUDITORIA_COLLECTA_SOLO_2026-11-15.md`. Producción READY y partida pública
comprobadas. Joystick, teclado, rival, pausa y retorno revisados en tres tamaños.
La batería automatizada de navegador/offline sigue pendiente por el fallo de
arranque de CI (T04); esto no equivale a una prueba de teléfono físico.

## Marcos exteriores compactos (A05)

Publicado en PR 33, `e981c8dc`. El borde sigue el tamaño real del tablero en
Collecta y Groove; Jack usa el espacio disponible y Destrucción reduce márgenes,
sombras y rellenos. Borde de 1 px y margen inmersivo de 4 px respetando áreas
seguras, sin cambiar coordenadas ni controles. Build correcto y revisión visual
en tres tamaños; auditoría `AUDITORIA_MARCOS_ARCADE_2026-11-15.md`.
CI 193 no ejecuta pasos (T04). Teléfonos físicos y FPS siguen pendientes en T01.

## Gráficos y Kart — bloque solicitado después de los marcos

J10 beta publicada en PR 34 (`92564a94`): Crew Race, Contrarreloj y duelo
local con dos mandos enfrentados, dos circuitos, tres vueltas, derrape/impulso,
colisiones, pausa y récord local por circuito. Integrado en biblioteca y `/test`.
M06 incorpora materiales en Jack, rig/cabinas Groove y personajes/suelo en
Collecta. Las portadas aprobadas y los marcos compactos se conservan.
P05 recoge el inciso: DANZPOINTS como moneda visible y monedero del colectivo;
el canje real y el historial transaccional siguen pendientes, sin saldos ficticios.
Build y 227 pruebas internas correctos; producción READY y revisión pública
completada para la entrega base. El monedero se revisa anónimo, sin inventar
saldo ni ejecutar canjes.
Detalles: `DANZ_KART_MINI_2026-11-15.md`.

## Kart premium — 16/11

PR 35 publicado (`50eb18d7`, producción READY): Three.js 0.186.0, kart/piloto originales, escenario de muelle, materiales
CC0 locales, cámara cercana o completa, minimapa, audio original, cuatro
carrocerías, podio y ajustes persistentes. Corrección de trazados para impedir
solapamientos, parrilla más espaciada y contacto ajustado al vehículo.

Build y 229 pruebas internas pasan; render CPU de la geometría auditado. El
navegador conectado tiene WebGL desactivado: se comprueba fallback 2D, sin
afirmar validación GPU. T01/T04 conservan Android/iPhone, FPS, batería y
regresión de navegador/offline. Atajos, objetos, fantasma y online posteriores.
Detalles y fuentes: `KART_PREMIUM_2026-11-16.md`.

Cierre: producción `dpl_D78kxanrTCTboqnFrpBT2JgdKpL2`. Carrera, duelo horizontal,
menú pequeño, monedero anónimo y actualización de PWA comprobados públicamente.
El navegador no dispone de WebGL: vista compatible probada y geometría 3D
auditada en CPU; validación GPU y móvil físico pendientes. CI 201 no ejecuta
pasos ni genera logs, por lo que T04 sigue abierto.

## Evolución a DANZPORTER

Nombre y portada con el nuevo protagonista aprobados el 16/11. Se integra la
imagen exacta, con identidad visual propia de conducción nocturna. Pendientes
activos: gas/freno, daños/boxes, tres chasis y seis tipos de ruedas con stats,
color/piloto, ambientes del circuito y horizontal solo donde resulte útil.
No se implementan compras con DANZPOINTS ni online en este bloque.

Portada/nombre publicados en PR 36 (`e0a3a359`), producción READY.
Mecánicas K02–K05 y A06 implementadas en revisión: 240 pruebas internas y
36 configuraciones/circuitos completados por simulación. Pedales, daños y
boxes reales; piezas con estadísticas y récords separados. No modifica Snake
competitivo, puntos, permisos ni las portadas aprobadas.


## DANZPORTER — ampliación de conducción y garaje

Nombre definitivo y portada exacta aprobados/publicados PR 36 (e0a3a359).
PR 37 (dc5fe5e8): gas manual, freno, auto opcional, tres chasis y seis ruedas,
pintura libre y tres pilotos, daño/degradación, boxes y recuperación con grúa.
Tres ambientes, récords por piezas mecánicas y migración de preferencias.
Horizontal con controles mayores en Kart/Collecta y botones laterales de Groove;
Jack conserva tablero cuadrado. Build, 240 pruebas internas y 36 combinaciones
de carreras correctos; revisión manual de tres tamaños y geometría CPU.
PR 38 (49a55708) encaja el garaje desplegado bajo la cabecera. T01/T04 siguen
abiertos para GPU/móvil físico y CI que no arranca pasos. La versión local abre
piezas sin compras: catálogo, canjes y movimientos reales de DANZPOINTS siguen
pendientes en P03/P05; online y contenido extra del Kart conservan su estado.


## Menús clásicos y nuevas vistas — 16/11

A07/A08 publicados en PR 39 (49f571e5): menús de consola con carruseles, teclado,
swipe, foco contenido y apertura inmersiva. Pantalla completa nativa solicitada
con gesto; fallback CSS comprobado en tres tamaños. Portadas exactas preservadas.
PR 40 revisa retorno de Destrucción a Groove y rutas públicas del worker. CI
ahora ejecuta pasos y conserva sus fallos explícitos en T04 hasta resolverlos.

K06/K07 publicados en PR 41 (11868c04): vista Rally isométrica, materiales/suelo y vegetación,
primera persona 3D más compatible por software, volante y giro relativo. Se
conservan carrera, piezas, daño y boxes; duelo con pista completa para ambos.
La cámara no altera récords ni añade un modo online. CI 225: 246 pruebas internas,
552 escenarios de navegador y 16 offline correctos. Primera persona, gas,
cambio de vista sin reinicio, preferencia y duelo revisados en la URL pública.
T04 queda cerrado; T01 conserva GPU, móviles físicos, FPS, batería y audio.
Ver auditoría de cámaras.


## Groove — sentido del corte y secuencias (G05)

Publicado PR 43 el 16/11 (2ac95f3c): arriba/abajo/izquierda/derecha se validan por
el sentido real del gesto. Secuencias de dos/tres discos numerados con +300 al
completarlas; orden y dirección incorrectos permiten reintento, y perder una
secuencia cuesta una vida. Flechas de teclado eligen dirección y 1–4 cortan.
Corregido el trazo lento por acumulación de muestras pequeñas. Se conserva
práctica local, portadas aprobadas, menús, `/test`, Scratch y Destrucción.
CI 230: 253 internas, 564 navegador y 16 offline correctas. Capturas en tres
tamaños y apertura pública revisadas; auditoría en
GROOVE_CORTES_DIRIGIDOS_2026-11-16.md. G02/G03/G08 y las pruebas físicas de
T01 siguen pendientes.


## Groove — música protegida autorizada, 16/11

Código y reproducción de Funky Fiesta/WTHIMH autorizados con acceso protegido,
sin botón de descarga y sin audios en GitHub. Ambos MP3 ya están en Storage
privado y sus URLs públicas se rechazan. Implementados selector, reloj media,
oleadas/Scratch a 127 BPM aproximados, pausa y récord por tema/modo. El servidor
valida sesión y emite enlaces de 120 s; Ensayo sigue sin cuenta y offline.
Publicado PR 46: CI 235 pasa build, 267 internas, 582 navegador y 16 offline.
Backend protegido y apertura pública comprobados; T01 conserva prueba física. Ver
GROOVE_MUSICA_PROTEGIDA_2026-11-16.md.

## DANZPORTER — cabezones, 17/11

K08 y K09 están implementados en la rama, no publicados. La cabeza sale del
cuerpo y se mueve con el volante, los baches y los golpes. «Crea tu cabezón»
dibuja en el dispositivo tras un consentimiento; las fotos no se guardan. La
Edge Function y la migración de cuenta existen en el repo y no están activadas:
hacen falta `KART_HEAD_API_KEY`, `KART_HEAD_API_URL` y aplicar
`20261117120000_kart_custom_heads.sql`. El deslizamiento en barreras de main
se mantiene. T01 sigue abierto.

## SEIS — cartas contra la IA

Juego nuevo en `src/arcade/seis/`, entrada de biblioteca y enlace
`?seccion=arcade&juego=seis`, también en `/test`. Mano de siete cartas, mazo de
90, regla SEIS estricta, especiales cerradas con el propietario e IA fácil,
normal y difícil. La práctica guarda victorias y dorsos en el navegador y no
suma DANZPOINTS. El modo con premio pide semilla al servidor y solo concede 10
puntos si la repetición confirma la victoria, con tope de 3 por semana y 20 al
año. No está publicado: queda en revisión, sin fusión. T01 sigue en el teléfono
físico.

## MANAGER HEIST — primer MVP, 16/11

> **Retirado el 08/12/2026** por decisión del propietario. Ficha en `docs/BANCO_DE_IDEAS.md`; código en la rama `feature/heist-integrado`.

Extracción con bluff en la biblioteca ARCADANZ (`juego=manager-heist` y `/test`).
Partida local de 6 minutos, dos afters, botín, alianzas y PARTY OVER. Sin
DANZPOINTS y con récord solo en el navegador. El arte es un marcador de
posición; el diseño completo (PvP, más facciones, powers de Vinyl Survivors)
sigue pendiente. No está publicado.

## DANZPORTER — circuitos con identidad propia, 13/12 (PR 152)

Implementado y probado en navegador (Chromium sin GPU física), sin publicar:

- Cinco circuitos fijos en la biblioteca: Afterhours Dock, Backstage Ring, Drop Speedway, Curva del Vinilo y Terraza 6AM. Cada uno con suelo, bordillos, monumento y zonas propias (turbos, charcos, arena o cableado, platos que empujan). AMBIENTE es la hora del día.
- Peligro vivo por circuito, con la misma función pura para física, CPU y los tres renderizadores: carretilla que cruza el muelle, chorros de CO2 en el backstage, drones de cámara en el speedway, brazo del plato que barre la pista y aspersores en la terraza.
- Sentido inverso en cada circuito (botón SENTIDO en CIRCUITO). Boxes siguen por fuera; récords separados (`dock-r`, etc.).
- Garaje: VINILO (rayas, llamas, flor, bandera), NEÓN de bajos y kart girando en 3D con las piezas elegidas. Los rivales llevan los suyos.
- Pruebas: `npm run build`, `npm test` 374/374, Playwright kart, kart-camera y test-lab 39/39. Sin prueba en teléfono físico ni medición de FPS en GPU real.
- Siguiente (propuestas aceptadas el 13/12, documento «DANZPORTER: propuestas para darle más vida»): contrarreloj con fantasma, cosmética que se gana, estela y bocina, atajos, música por circuito, Copa de la noche, desniveles y dos circuitos de forma nueva.
- Segunda tanda, 13/12 (mismo PR, sin publicar): contrarreloj con fantasma (tu mejor carrera por circuito y sentido; LA CREW, simulada en segundo plano, hasta que marques tiempo), cosmética que se desbloquea corriendo (LLAMAS, BANDERA, FLOR DANZ y tres neones; local, sin DANZPOINTS), ESTELA de turbo (humo, neón, chispas) y BOCINA sintetizada (botón PIII, tecla H / K). Pruebas: build, `npm test` 378/378, Playwright kart, kart-camera, test-lab y biblioteca 60/60.
- Tercera tanda, 13/12 (mismo PR, sin publicar): MODO CARRERA con cuatro copas (Bronce, Plata, Oro, DANZ), cada una más rápida; las carreras pagan FICHAS (moneda ficticia del Arcade, sin DANZPOINTS ni premios reales) que compran cuatro niveles de MOTOR, TURBO, NEUMÁTICOS y BLINDAJE, y solo cuentan en carrera. El podio abre la copa siguiente; ganar cada copa da su premio de garaje (ALERÓN GT, LLANTAS ORO, VINILO TIGRE, VINILO ESTRELLAS). Garaje: pestañas LLANTAS y ALERÓN, vinilos ONDAS y RAYO, seis bocinas nuevas (pato, payaso, cucaracha, láser, tren, wub) y GRABA TU CLAXON: 2 s de micro, se escucha antes de guardar, se queda en el dispositivo (IndexedDB) y, con sesión de miembro, se copia a la cuenta. La copia en cuenta necesita `supabase/migrations/20261213120000_kart_custom_horns.sql`, **no aplicada**; sin ella el claxon funciona solo en el dispositivo. Pruebas: build, `npm test` 383/383, Playwright kart, kart-camera, test-lab y biblioteca 60/60 + nueva prueba de carrera 3/3. Sin prueba de micro en teléfono físico.
- Cuarta tanda, 13/12 (mismo PR, sin publicar): dos circuitos nuevos con desnivel, **EL OCHO** (un ocho con puente: la pista pasa por encima de sí misma; los karts de arriba y de abajo no chocan entre sí) y **LA CUESTA** (colinas y una vaguada: cuesta arriba se corre menos y cuesta abajo más). Ya son 7 circuitos. **ATAJOS** con riesgo en seis circuitos (todos menos EL OCHO): grava que frena sin turbo o tablón estrecho sin margen; se ven en el minimapa, en el plano del menú y en los tres renderizadores. Copa Oro y Copa DANZ incluyen los nuevos circuitos. Pruebas: build, `npm test` 390/390, Playwright kart, kart-camera, test-lab, biblioteca y menús 69/69, revisión a ojo de capturas 3D y 2D. Sin prueba en teléfono físico ni FPS en GPU real.
- Quinta tanda, 13/12 (mismo PR, sin publicar): **música propia por circuito**, original y sintetizada en el navegador con Web Audio (sin muestras ni pistas con licencia): MUELLE DEEP, RING TECHNO, VELOCIDAD PUNTA, FUNK DEL SURCO, TERRAZA 6AM, ELECTRO OCHO y CUESTA DEMBOW, cada una con su tempo, escala y ritmo; en la última vuelta acelera un 6 %. Suena solo en carrera, por debajo del motor, y se apaga con AJUSTES, MÚSICA (o SONIDO). **COPA DE LA NOCHE**: quinta copa, cinco carreras siempre de noche, se abre con podio en la COPA DANZ y su premio es NEÓN LUNA. Pruebas: build, `npm test` 393/393 (nuevas de música y de la copa, incluida una carrera ganable con taller completo), Playwright kart, kart-camera y menús 45/45, render offline de cada canción sin saturar. Sin escucha en teléfono físico.
- Sexta tanda, 13/12 (mismo PR, sin publicar): DANZPORTER pasa al **menú común de ARCADANZ** (`ArcadeLobby`, PR 155): portada a pantalla completa, SALIR A PISTA con la última configuración y CAMBIAR abre un panel con los cuatro modos (miniatura del circuito) y las secciones CIRCUITO (o COPA Y TALLER), GARAJE y AJUSTES. El garaje conserva sus carruseles dentro del panel. Pausa y resultados usan el mismo lobby. `ArcadeLobby` acepta `initialSheet` para abrir el panel desde el botón de ajustes en carrera. Pruebas: `npm test` 393/393, build, Playwright kart, kart-camera, test-lab, menús y biblioteca 69/69. Sin prueba en teléfono físico.
- Séptima tanda, 13/12 (ronda de mejoras pedida para las 11:00, mismo PR, sin publicar): auditoría en móvil vertical y horizontal. Corregido: carteles de doble cara que se leían en espejo (pantalla de posición, gradas, cabina DJ, ferry, ATAJO); mandos que se salían 16 px en vertical y 24 px en horizontal tapando el pie o cortando GAS. Nuevo: **SALIDA PERFECTA** (gas en el último medio segundo antes del verde da impulso; antes de tiempo avisa DEMASIADO PRONTO), aviso **ÚLTIMA VUELTA** y vuelta rápida de cada piloto en resultados. Pruebas: `npm test` 394/394, build, Playwright kart, kart-camera y menús. Medidas de layout en Pixel 7, iPhone 13 e iPhone SE (emulados). Sin teléfono físico ni FPS reales (el navegador de pruebas usa GPU por software).
- Octava tanda, 14/12 (mismo PR, sin publicar). Petición: «todos los circuitos tienen el mismo recorrido, un cero deformado», «el circuito se hace demasiado estrecho y los coches se rompen rápido», «sí, haz fantasmas». Hecho: siete trazados nuevos que solo comparten la recta de salida (muelles en escalera con una ese; serpentina de tres pasadas; triángulo; peine de horquillas; M con bajada a la piscina; ocho con puente en la diagonal; caracol en espiral que sube, baja y pasa por encima de sí mismo). Pista 94 → 116 de ancho, carril de boxes recolocado, salida inversa calculada por circuito. Golpes: por debajo de 48 no dañan y el máximo baja de 0,42 a 0,22 (aprox. la mitad). Atajos y decorados recolocados. Récords y fantasmas locales con clave nueva (`danzporter-best-v4`, `danzporter-ghosts-v2`) porque los tiempos antiguos no valen. **Fantasmas de amigos**: en contrarreloj, cargar un fantasma por código o compartir el tuyo con alias y aviso de consentimiento; migración `20261214120000_kart_ghost_shares.sql` **no aplicada**. Pruebas: `npm test` 398/398, build, Playwright kart, kart-camera y menús 45/45, capturas cenitales de los siete circuitos y del panel en Pixel 7 emulado. Sin teléfono físico; el panel de amigos no se ha probado contra el servidor porque la migración no está aplicada.
- Novena tanda, 15/12 («esos circuitos me gustan, démosle caña»; mismo PR, sin publicar). **Rivales con nombre y carácter**: MOMO «la derrapes» (derrapa cada curva grande para el turbo), TITO PIT «el tanque» (va por dentro y casi no frena) y LA ZURDA «la afilada» (frena tarde y coge el ATAJO si lleva turbo). Sus nombres sustituyen a CREW 1-3 en etiquetas, podio, resultados y tabla de copa. Las copas se han recalibrado para la pista ancha: Oro 1,08, DANZ 1,20 y Noche 1,24. En simulación, sin taller se pierde la DANZ en 6 de 7 circuitos y con taller completo se gana en 6 de 7. **Objetos en pista** (Crew Race y duelo, interruptor OBJETOS en AJUSTES): dos filas de tres cajas DANZ por circuito que dan TURBO, CHARCO (aceite que deja detrás y hace trompear) o ESCUDO (6 s sin daño). El reparto va por posición: el último recibe más turbos. Mientras llevas un objeto, el botón BOXES se convierte en el del objeto (B sigue pidiendo boxes; E/I usan el objeto). La CPU los usa. No hay objetos en contrarreloj ni en carrera. Pruebas: `npm test` 400/400, build, Playwright kart, kart-camera y menús 45/45, captura 3D con cajas y nombres. Sin teléfono físico; el botón de objeto no se ha visto con los dedos en un móvil real.
- Décima tanda, 15/12 («sigamos»; mismo PR, sin publicar). Sonidos para los objetos: arpegio al coger caja, brillo al activar el escudo y caída al pisar un charco. **Avisos** de una línea para P1: «TIENES TURBO», «CHARCO DE MOMO», «¡LA ZURDA PISA TU CHARCO!» y, contra la crew, «MOMO TE PASA · «frase»» o «ADELANTAS A TITO PIT» (nada en los primeros 5 s y como mucho uno cada 2,8 s). **Medallas en contrarreloj**: bronce por ganar a LA CREW, plata un 5 % más rápido y oro un 10 % más rápido, con los tiempos de cada circuito en el menú y la medalla ganada en los resultados. Pruebas: `npm test` 402/402, build, Playwright kart, kart-camera y menús 45/45, captura del menú con medallas en Pixel 7 emulado. Sin teléfono físico.
- Undécima tanda, 15/12 («sigamos»; mismo PR, sin publicar). Monumentos propios: un **8 de neón** que gira en el lóbulo de abajo de EL OCHO y un **aerogenerador** en la esquina de LA CUESTA. Las cajas y los charcos salen en el minimapa. La ayuda del menú explica objetos, rivales y medallas. Pruebas: `npm test` 402/402, build, Playwright 45/45 y capturas 3D. Sin teléfono físico.
- Duodécima tanda, 15/12 (revisión de un analista externo simulado, diseño de apps y videojuegos; mismo PR, sin publicar). Arreglado: el botón de objeto ya no puede pedir BOXES por error con el mismo toque; OBJETOS ON/OFF se ve al momento en 3D; cambiar OBJETOS en pausa ya no reinicia la carrera (se aplica en la siguiente); los toques de boxes y objeto no se pierden en un fotograma sin física; los atajos sin turbo frenan según lo que ahorran (ganancia de ~2 % en papel); medallas más exigentes (plata −7 %, oro −14 %); la grúa lejos de boxes repara en el sitio sin quitarte la vuelta; el fantasma de un amigo no se sustituye al batir tu récord y el SENTIDO prestado se devuelve; el líder recibe menos escudos; la crew corre hasta un 4 % más o menos según la distancia a P1; tope de 10 charcos; LA CUESTA tiene 6 cajas en los dos sentidos; el escudo protege del CO2 y los aspersores; el P2 de teclado ya no da salida perfecta a MOMO; zona táctil de la bocina mayor. Migración de fantasmas endurecida (código con `gen_random_bytes`, muestras acordes al tiempo, tamaño máximo, validación de circuito) y probada en un Postgres local. Pruebas: `npm test` 403/403, build, Playwright 45/45 y captura 3D. Sin teléfono físico.
- Decimotercera tanda, 15/12 (revisión gráfica de un director de arte simulado; mismo PR, sin publicar). En horizontal el joystick va a la izquierda y los pedales a la derecha, uno por pulgar. Textos de carrera a 10–16 px y aviso de salida con fondo. En primera persona los nombres se encogen con la distancia y desaparecen de cerca, el casco del kart de delante no tapa la pista y la cámara va algo más alta. La cámara rally mira más adelante cuanto más rápido vas (fija con movimiento reducido). Niebla que funciona en la cámara rally. Más contraste entre pista y suelo en BACKSTAGE, VINILO y EL OCHO, y líneas de borde más anchas. Cajas de objeto doradas con halo (antes rosas como LA ZURDA). Anillo de color bajo tu kart y tu nombre es «TÚ» (P1/P2 solo en duelo). Pruebas: `npm test` 403/403, build, Playwright 45/45 y capturas antes y después. Sin teléfono físico.
- Decimocuarta tanda, 15/12 («haz todo lo que has propuesto»; mismo PR, sin publicar). Cada circuito tiene su propio entorno en lugar de cuatro gradas iguales: grúas, contenedores y ferry en EL MUELLE; truss, altavoces y pantalla LED en BACKSTAGE; gradas, torre de control y torres de luz en SPEEDWAY; altavoces gigantes y portadas de discos en VINILO; rascacielos con ventanas encendidas de noche en LA TERRAZA; fábricas con chimeneas en EL OCHO; colinas y pinos en LA CUESTA. Queda una sola grada con público junto a la recta. Fuera los reflejos rectos del agua. LA TERRAZA pasa a baldosa con una piscina grande en el interior. LA CUESTA tiene taludes más oscuros y flechas amarillas en cada rampa. Nueva cámara PERSECUCIÓN (perspectiva detrás del kart, gira con él, joystick a izquierda o derecha; sin retardo ni zoom con movimiento reducido; en 2D cae a pista completa). Tutorial de cuatro frases en la primera carrera del dispositivo. El gas automático viene activado para jugadores nuevos en pantallas táctiles. Pruebas: `npm test` 404/404, build, Playwright 45/45 y capturas. Sin teléfono físico ni medición de FPS.
- Propuestas pendientes: ninguna nueva.

## DANZPORTER v13 — revisión de 12 expertos, 28/12 (PR nueva, sin mergear)

Bloques A–E aplicados (controles, sensación, dificultad y progreso, circuitos, accesibilidad). Detalle y pendientes en `docs/REVISION_Y_PENDIENTES_DANZ_2026-11-15.md`, sección «DANZPORTER v13». Falta la prueba del propietario en el móvil.

## DANZPORTER — ronda 16, 20/12 (fusionada el 20/12, PR 168)

PR 152 publicado en `main` el 20/12 con las migraciones de claxon y fantasmas aplicadas. Petición: «continúa mejorando todo lo que veas posible… sin mergear nada». Implementado y probado en navegador (Chromium sin GPU física):

- **Arreglo importante**: desde PR 152 los obstáculos 3D (carretilla, dron, brazo) no se añadían a la escena: chocaban en la física pero eran invisibles. Ya se ven.
- **ONDA**, cuarto objeto: frena al kart que llevas delante (hasta 1/5 de vuelta); el escudo la absorbe. Solo sale si vas atrás, nunca al líder. Aro violeta en 3D y 2D, pulso violeta en pantalla, sonido grave y aviso «¡ONDA DE …!».
- **REBUFO**: pegado detrás de otro kart en recta ganas hasta un 7 % (la CPU un 3 %); líneas de viento en pantalla.
- **Calado**: pisar gas antes de tiempo en la cuenta atrás cala el motor 0,7 s. Con aceleración automática la cuenta atrás ya no acelera sola, para no castigar a quien juega en táctil.
- **Chispas de derrape por nivel** en las ruedas traseras: azul, naranja y morado.
- **RETO DEL DÍA** en contrarreloj: circuito, sentido y ambiente del día (igual para todos ese día), botón PREPARAR y tu mejor tiempo de hoy en el móvil.
- **Resumen de carrera** en resultados: mejor vuelta, turbos de derrape, chispa morada, adelantamientos, segundos de rebufo y objetos.
- **Vibración** en Android para golpes, charcos, ondas, salida perfecta, turbos y victoria; interruptor VIBRACIÓN en AJUSTES (solo si el navegador la admite). Nunca en DUELO.
- Pruebas: `npm test` 437/437, build, Playwright kart, kart-camera y menús 45/45. Sin prueba en teléfono físico, sin medir FPS ni vibración real.

## TEKNO K.O. — rehecho por completo, 24/12 y 25/12 (PR 172, aprobada por el propietario el 25/12)

Petición: analizar cada juego por separado y rehacerlo si se le puede dar «una revolución de verdad a nivel gráfico o de jugabilidad». Se mantienen los 12 personajes, sus nombres y el motor determinista.

- **Qué fallaba** (medido, 72 combates por estrategia contra DIFÍCIL): repetir FUERTE ganaba el 72 %, repetir GOLPE el 65 % y el gancho antiaéreo el 67 %. Los luchadores eran un retrato recortado y el marcador chocaba con el cartel y la pausa.
- **Combate**: barra de GUARDIA que se rompe si solo bloqueas; CORTE (atrás justo antes del impacto) que deja vendido al rival; ¡A LA CONTRA! si pillas al otro atacando; carrera y paso atrás con doble toque; escape de agarres; encadenados GOLPE, FUERTE o BARRIDO, ESPECIAL, DROP. Repetir el mismo golpe («MUY VISTO») hace menos daño y deja más vendido.
- **CPU**: bloquea lo que ve con retardo humano, aprende si repites, castiga los fallos y remata encadenados. Repetir cualquiera de las ocho estrategias pierde siempre contra DIFÍCIL (0 de 72 cada una). En FÁCIL sigue funcionando y en NORMAL gana sobre todo el salto con golpe (63 %).
- **Equilibrio**: cada luchador gana entre el 40 y el 60 % de sus combates CPU contra CPU en NORMAL y DIFÍCIL.
- **Gráficos**: las 72 poses dibujadas de la PR 147, deformadas en malla para respirar, encajar golpes, caer y levantarse; borde de luz por jugador, estelas, reflejos, cámara que acerca y aleja, dos escenarios con capas de profundidad (LA PISTA y EL ESTUDIO). La resolución baja sola si el móvil no llega.
- **Marcador y mandos**: vida con rastro de daño, guardia y HYPE; pausa abajo en el centro; botones mayores en vertical. Arreglado: el joystick salía como un círculo negro al entrar directo al juego.
- **Sonido**: base techno a 120 BPM sintetizada, a compás del motor.
- Pruebas: build, `npm test` 514/514, Playwright clash 9/9 y PWA; auditoría emulada en Pixel 7 vertical y horizontal sin desbordes ni errores. Sin prueba en teléfono físico. El navegador de pruebas no tiene GPU (unos 29 FPS dibujando por software tras bajar la resolución, frente a 59 de la versión anterior), así que la fluidez real está por comprobar.

### Segunda ronda, 24/12 (misma PR 172)

Petición: que el juego «se vea así», en referencia al 3D de LA FUGA y DANZ Collecta, dejando si acaso un modo arcade retro dentro. Se repasó por áreas (arte, desarrollo, diseño de lucha, aprendizaje, uso en móvil y retención); esto es lo elegido y hecho:

- **3D**: LA NOCHE, EL ESTUDIO y LA PUERTA (nuevo, la entrada del club bajo la lluvia) son locales en 3D con focos, público, reflejos y sombras. Los luchadores siguen siendo los dibujados, iluminados por píxel con los colores del local. La cámara gira en DROP y K.O.
- **RETRO**: opción ASPECTO en el menú, con el escenario plano anterior a 270 líneas. Si el navegador no da WebGL o lo pierde, entra solo el escenario plano sin pixelar.
- **ARCADE** (modo por defecto): los otros 11 seguidos, 4 en fácil, 4 en normal y 3 en difícil, con MONOLITO de jefe en LA PUERTA (LEÓNIDAS si juegas con MONOLITO). Perder no quita el sitio y suma una continuación; cada luchador guarda su escalera en el dispositivo y su estrella al completarla.
- **ENTRENAMIENTO**: seis lecciones que solo pasan si el golpe entra de verdad, comprobadas con los 12; sparring que ataca despacio.
- **CPU NORMAL**: reconoce a quien abusa del salto con golpe, que pasa de ganar el 63 % al 15 % (72 combates). DIFÍCIL sigue en 0 % para las ocho estrategias.
- **Equilibrio**: retocados cinco luchadores; los 12 quedan entre el 42 y el 58 %. El encadenado GOLPE + FUERTE ahora también sale con COSA NOSTRA.
- **Menú**: primero modo y luchador, ajustes después y botón de empezar siempre a mano.
- Pruebas: build, `npm test` 519/519, Playwright clash 12/12 y PWA 16/16. Sin teléfono físico; el navegador de pruebas dibuja el 3D por software, así que la fluidez real está por comprobar.
- Para después: ver `docs/BANCO_DE_IDEAS.md`.

### Tercera ronda, 25/12 (misma PR 172)

Petición: «Sigamos». Se siguió con las propuestas del 24/12 en su orden; que sean estas lo decidió Claude.

- **Luchadores en 3D**: los 12 modelados por código (`cast3d.ts`, entre 12.000 y 16.000 triángulos cada uno, un esqueleto común de 18 huesos) con su ropa y objetos. Brazos y piernas se calculan desde manos y pies (`rig3d.ts`), con los mismos tiempos de golpe que el dibujo. Capa, abrigo y coleta se mueven con el cuerpo. Los dibujos quedan en RETRO, en las caras y en la presentación del combate.
- **Menú**: la pareja elegida sale en 3D. Sin GPU es una imagen fija; sin WebGL vuelve el dibujo.
- **Finales**: uno por luchador al completar el ARCADE, en su local, y se pueden volver a ver desde el menú.
- **RETO DEL DÍA**: luchador, rival, local y una de seis reglas salen de la fecha del dispositivo, iguales para todos y sin servidor. Hasta tres estrellas, racha de días y resultado para compartir. Se guarda solo en el dispositivo (`danz-clash-daily-v1`).
- **Tras la captura del propietario (25/12, «se siente cutre», tomada de la versión publicada)**: los objetos de especiales, proyectiles y DROP pasan de dibujo plano a 3D (`objects3d.ts`); puños y pies paran en el cuerpo del rival y quien cae ya no lo atraviesa; títulos en Anton, porque Android no tiene Impact; el rótulo DANZ de LA NOCHE queda libre del marcador.
- El motor de combate, la CPU y el equilibrio no cambian.
- Si el móvil no llega se bajan resolución, sombras, reflejos y estelas, en ese orden.
- Pruebas: build, `npm test` 526/526, Playwright clash 18/18 y PWA 16/16. Sin teléfono físico: la fluidez real sigue por comprobar.

### Bloque 1 tras la revisión de expertos, 28/12 (que pegue y no falle)

El propietario eligió hacer los cuatro bloques de la revisión en orden, con un enlace al acabar cada uno. Sin publicar.

- **Fallos corregidos**: en los golpes y agarres a la vez el jugador 1 tenía ventaja; no salía RONDA 1; un proyectil se quedaba quieto al acabar la ronda; salir durante el K.O. perdía la victoria; el reto cambiaba a medianoche sin avisar; al girar el móvil al empezar saltaba la pausa.
- **Golpes**: el DROP congela la imagen al salir y guarda la mitad del daño para el último golpe (mismo total); la pausa del impacto depende del golpe; K.O. con más pausa y cartel retrasado; un solo rótulo por luchador; AL BEAT! es una chispa dorada y el texto sale cada tres seguidos.
- **Sonido**: sintetizado en tres capas, con música y golpes por separado. En la misma pelea de 24 s pasa de −29,2 a −23,1 LUFS, y lo que oye un altavoz de móvil (300 Hz a 4 kHz) del 5 al 19 % de la energía. Las muestras de Kenney no se han podido descargar desde este entorno y no se usan.
- **Mandos**: 3 fotogramas de margen entre botón y dirección, botones sin huecos, salto en diagonal solo a partir de 35 grados, joystick que se centra donde apoyas. AJUSTES en la pausa: mando, tamaño, transparencia, lado, vibración y sonido. Cuenta atrás de 3 al volver. Sin vibración en iPhone (el navegador no la permite).
- **Imagen**: ritmo atado al refresco de la pantalla e interpolación fuera de 60 Hz; el pie apoyado resbala 2,4 px por fotograma en vez de 7,5; fondo más apagado; público más ligero (de 268.000 a 194.000 triángulos en una pelea en LA NOCHE); calidad que se recuerda por dispositivo. `&medir=1` en la dirección enseña FPS y carga.
- **Online**: `RULES` sube a 2 en `room.ts`, para que no peleen dos versiones distintas.
- **Pruebas nuevas**: `tests/clash-fuzz.test.ts` (fast-check, solo desarrollo): combates al azar, cambiar de lado da el mismo resultado.
- **Límite**: sin probar en un teléfono físico.

### Bloque 2 tras la revisión de expertos, 28/12 (que enganche)

Sin publicar.

- **Primera pelea**: quien nunca ha jugado empieza con una clase de cinco pasos (GOLPE, fuerte, ESPECIAL, bloquear y un DROP de regalo). Se salta con YA SÉ JUGAR y no vuelve. Quien ya tiene partidas guardadas no la ve.
- **Dificultad continua**: la escala va de 0 (FÁCIL) a 2 (DIFÍCIL) y el ARCADE sube un poco en cada rival, de 0 a 1,4 en el jefe. Antes eran tres escalones. Tras dos derrotas seguidas se ofrece aflojar solo a ese rival.
- **Rival**: reacción de 12 a 16 fotogramas en DIFÍCIL (antes 9 fijos, más rápido que una persona), avanza contra quien solo dispara, comprueba el alcance antes del golpe fuerte y busca la pelea si va perdiendo y queda poco tiempo.
- **Defensa**: bloquear un golpe fuerte o un barrido deja tiempo para responder; aterrizar tiene 4 fotogramas de recuperación (8 si la patada falla); el agarre solo sale pegado y si se puede agarrar; en el suelo, atrás rueda y abajo espera. AL BEAT premia desde el segundo golpe seguido al ritmo.
- **Ayudas**: en FÁCIL el tercer GOLPE seguido se convierte en el fuerte; un consejo al perder según lo que ha pasado; GOLPES en la pausa con los de tu luchador; dos lecciones nuevas en ENTRENAMIENTO.
- **RETO DEL DÍA**: más fácil entre semana, algo más el fin de semana; la racha cuenta por pelear y perdona un día suelto a la semana; reiniciar o salir a medias gasta el intento.
- **Online**: `RULES` sube a 3.

### Bloque 3 tras la revisión de expertos, 28/12 (doce luchadores de verdad)

Sin publicar.

- **Cuerpos**: altura, hombros, brazos, mandíbula y cabeza de cada uno, con cejas que se mueven y cuatro gestos (tranquilo, esfuerzo, dolor y victoria). Antes compartían casi el mismo muñeco.
- **Movimiento**: guardia, paso y golpe fuerte propios; agarre con las dos figuras sujetas, tres reacciones según la altura del golpe y levantada seguida. El hacha de TOMYHAWK sale de la mano y vuelve.
- **Regla propia** (`perk` en `fighters.ts`, visible en el menú y en GOLPES): A MEDIDA, AL COMPÁS, CAPA SOBRE CAPA, SEGUNDA FASE, TODO TIENE PRECIO, SANGRE FRÍA, OFERTA IRRECHAZABLE, FICHAJE CERRADO, CARGA PESADA, BUMERÁN, PUERTA CERRADA y GLITCH. Vidas reajustadas.
- **Rivalidades** (`rivals.ts`): seis parejas con pregunta, respuesta y última palabra. Frases escritas por Claude, pendientes del visto bueno de cada persona.
- **CPU con carácter**: cada luchador pelea a su manera (`TEMPER` en `ai.ts`).
- **Presentación**: dura 2,6 s y se salta con un toque; al perder pone quién te gana. LA PUERTA existe también en RETRO, y M$M y ALPIXEL van en pantalón corto como en 3D.
- **OPERACIÓN BAFLE** usa los mismos muñecos: se adapta `crowd3d.ts` a los huesos nuevos (cejas y hacha) y se compara con la versión anterior.
- **Online**: `RULES` sube a 4.
- **Medido**: CPU contra CPU, del 41 al 57 % de victorias por luchador; repetir un solo botón gana como mucho un 14 % contra DIFÍCIL (solo agarrar).
- **Límite**: sin probar en un teléfono físico.

### Bloque 4 tras la revisión de expertos, 28/12 (que se enseñe)

Sin publicar.

- **Repetición del K.O. por enlace** (`replay.ts`): viaja la última ronda escrita como botones, unos 500 a 1.100 caracteres, sin servidor ni vídeo. Quien la abre ve el final y pelea contra el ganador. Un enlace de otra versión del juego lo dice y no se abre.
- **COMPARTIR** (`card.ts`, `useClashShare.ts`): tras ganar, entre amigos y en el final del ARCADE sale una imagen de 1080×1920 con el campeón en 3D y el enlace. En el ordenador guarda la imagen y copia el enlace.
- **VER EL K.O.** al acabar cualquier pelea que no sea online.
- **PANTALLA GRANDE** (`night.ts`, `ClashNight.tsx`, `&pantalla=grande` o CON UN AMIGO): dos mandos, rondas de 45 segundos, el que gana se queda con su racha. Sin nadie, dos CPU pelean en silencio con un QR al juego.
- **Mandos físicos** (`pads.ts`) también en los modos normales; los menús siguen siendo táctiles o de ratón.
- **Voces**: guion para grabar en `docs/TEKNO_KO_VOCES.md`. Faltan los audios y el permiso de cada persona; el juego aún no los reproduce.
- **Fuera**: vídeo MP4 (Mediabunny) y PostHog. El enlace ya enseña la pelea; las estadísticas exigen revisar antes la privacidad.
- **Límite**: sin probar en un teléfono, una tele ni un mando físicos.

### CHICHA-BASS esculpido, 28/12 (prueba con un luchador)

Sin publicar. El propietario pidió un aspecto de primera; se rehace uno antes de decidir los otros once.

- **Cuerpo de una pieza** con manos de cinco dedos (puño y abierta), pliegues con línea dibujada y ropa según su dibujo aprobado. Se esculpe por código en `scripts/tekno-sculpt` (`bake.mjs`) y viaja hecho en `public/arcade/tekno-ko/cuerpos`.
- **Ocho caras** pintadas (`faces.mjs`): tranquilo, parpadeo, esfuerzo, grito, dolor, ganar, mareado y cubriéndose. No sonríe ni al ganar.
- **Codos, hombros, rodillas y caderas** reparten el giro (`sculpt3d.ts`), así no se pellizcan. Las posturas y las reglas de pelea son las mismas, salvo que sube las manos en guardia.
- Aprobado el 29/12: «Si, haz el resto».

### Los doce esculpidos, público y escenarios, 29/12

Sin publicar. No cambian las reglas de pelea ni `RULES`.

- **Los otros once** con el mismo método: piezas comunes en `wardrobe.mjs` y `facekit.mjs`, un archivo por luchador, capa, melena y hacha con hueso propio.
- **Peso**: los cuerpos van comprimidos, de 450 a 592 KB cada uno (7 MB los doce con sus caras). En una pelea solo se cargan dos; la descarga para jugar sin conexión crece unos 7,5 MB. Si un cuerpo no llega, pelea el muñeco anterior.
- **Público**: ocho personas inventadas y el DJ, esculpidos igual y fotografiados en poses de baile (`gente.mjs`, `crowd.mjs`). En la escena son láminas en una sola llamada de dibujo.
- **Escenarios**: contorno de tinta, sombras violetas, ladrillo, baldosas, valla, carteles, estanterías, plantas y alfombra dibujados por código.
- **Carteles de los modos** se sacan de la escena real con `posters.mjs`. Repetirlo si cambian los muñecos o los sitios.
- **Pendiente**: visto bueno del parecido de los doce y fluidez en un teléfono físico.
- **Tras probarlo el propietario (30/12, «funciona de puta madre»)**, cuatro cambios pedidos, sin publicar:
  - Al entrar ya no sale el menú de pausa: cuenta 3, 2, 1. Antes, el cambio a pantalla completa o el giro del móvil contaban como salir. Girarlo a mitad de combate también repite la cuenta.
  - JOYSTICK nuevo y puesto de serie: sale donde cae el pulgar, le sigue, mezcla direcciones y corre si se empuja a tope hacia delante. FLECHAS sigue en AJUSTES.
  - NORMAL baja de 1 a 0,6 en la escala de la máquina y la escalera del ARCADE acaba en 0,9 en vez de 1,4; cada derrota seguida afloja un poco más. Un jugador simulado que pulsa casi al azar pasa de ganar el 36 % a cerca del 70 % en NORMAL. Sin medir con personas.
  - Portada nueva (`portada/portada.mjs`): dos guantes de boxeo realistas chocando ante un vinilo roto. Rechazadas antes: los muñecos 3D («cutrísima») y los retratos dibujados («no me gusta el estilo anime»).

## ¿Y LAS LLAVES? (nombre interno BUTANO) — plataformas de escaleras y saltos, 24/12

Prueba jugable de tres pantallas (LA FACHADA, EL PATIO, LA AZOTEA) con WiTzMi de protagonista, personaje nuevo dibujado a partir de las fotos del propietario. Desde el 25/12 el arte es de píxel propio, estilo recreativa de los 80. Código en `src/arcade/butano/`, abierta desde la biblioteca, `/test` y `?seccion=arcade&juego=witzmi`. El 25/12 el propietario elige el nombre «¿Y LAS LLAVES?»; también aprueba la portada nueva (`portada-y-las-llaves-v1.webp`). Detalle, pruebas y pendientes en el registro (BU01).

Desde el 27/12 (BU02, pendiente de aprobar) tiene modo CARRERA: 12 niveles que suben de dificultad por el barrio, el estudio, el club y la azotea, con el colectivo de reparto.

## Groove — VINYL CUT en 3D (G34), 24/12

Modo principal nuevo en `src/arcade/groovenight/` (motor puro con semilla, escena, audio y pantalla). El anterior queda como ARCADE RETRO. Pendiente de aprobar en móvil real.

## Merendola Blindada (ME01) — tanques de juguete en 3D, 27/12

Nació como página suelta y el propietario pidió llevarlo a la app con torneo en directo. Publicación pedida por el propietario el 27/12 tras probar el directo con dos móviles reales. El juego entero está en `public/arcade/merendola/` (three.js r128 propio, sin compilar, se abre en un marco del mismo origen) y `src/arcade/merendola/` le presta la conexión. Se abre desde la biblioteca, `/test` y `?seccion=arcade&juego=merendola`. Es el primer juego de ARCADANZ con partidas entre móviles: salas por código, duelo de 2 y torneo de 4. Detalle, pruebas y pendientes en el registro (ME01).

## ME01 · Merendola Blindada: los seis puntos (27/12/2026)

- **Petición:** «Ha todos los puntos», sobre las seis propuestas: equipos en directo, cabezón en el tanque, reto del día, más escenarios, música y voces, y portada.
- **En directo:** sala de 2 (duelo) o de 4 (equipos, fútbol, salsas o torneo), con parejas a elegir y huecos para la máquina. Quien crea la sala lleva el reloj, el balón y el resultado. Consumo estimado con 4 móviles: unos 80 mensajes por segundo de los 100 del plan gratuito de Supabase, así que cabe **una** partida de 4 a la vez. No usa tablas.
- **Cabezones:** el creador enseña los de DANZPORTER guardados en ese móvil (`listHeads`). No se suben ni viajan en directo.
- **Reto del día:** sale de la fecha de Madrid; misma misión, piloto y tanque para todos. La marca y la racha viven en el móvil y se comparten como texto; no hay clasificación.
- **Escenarios:** estudio (bombos), club (láser) y furgoneta (curvas y frenazos), en `locales.js`. Seis misiones de historia pasan a ellos.
- **Música y voz:** una base sintetizada por escenario, sin archivos ni música protegida. La frase de derribar se graba con el micrófono, tres segundos como mucho, y se queda en el móvil.
- **Permiso cambiado:** `vercel.json` pasa de `microphone=()` a `microphone=(self)` para poder grabar. Afecta a toda la app; el navegador sigue pidiendo permiso.
- **Atrás del móvil:** usa `useBackStep`: pausa, menú, biblioteca.
- **Portada:** `portada-v2.webp`, hecha con el propio juego. Pendiente de aprobación.
- **Pruebas:** build, `npm test` (708) y Playwright `merendola` y `arcade-library` en móvil (10). Equipos, fútbol, salsas, torneo, abandonos y cortes con móviles simulados.
- **Sin probar:** conexión real de Supabase, teléfonos físicos, FPS, sonido y micrófono reales, y perfiles de tableta y ordenador.

## ME01 · Merendola Blindada: caras de la crew y estética DANZ (27/12/2026)

- **Petición:** «Este juego va en la app de danzapp. Tiene que tener su estética y poner las caras de los chicos ahí».
- **Caras:** los 12 pilotos llevan su cara dibujada de TEKNO K.O. como pegatina sobre el muñeco, también con el disfraz puesto. Salen en el tanque, la lista de pilotos, los episodios, las salas, los avisos y el resultado. Son recortes de `public/arcade/tekno-ko/*.webp` guardados en `public/arcade/merendola/caras/`; no se usan fotos.
- **Estética:** fondo oscuro, crema, verde ácido, botón inclinado con sombra rosa y tipografía Anton, como el menú de ARCADANZ. El mundo en 3D de juguete no cambia.
- **Portada:** `portada-v3.webp`, con los 12. Sustituye a la v2. Pendiente de aprobación.
- **Sin tocar:** reglas, misiones, historia, guardado y códigos.
- **Pruebas:** build, `npm test` (728), Playwright `merendola` y `arcade-library` en móvil (11) y capturas de los 12 con y sin disfraz.
- **Límite:** falta verlo en un teléfono físico.

## ME01 · Merendola Blindada: cabezas modeladas en 3D (27/12/2026)

- **Pedido del propietario:** las pegatinas no le sirven, se ven igual por los dos lados. Quiere caras hechas de verdad, distintas entre sí y nada cutres.
- **Hecho:** los 12 pilotos tienen cabeza propia modelada en 3D, con frente, perfil y nuca diferentes, y su propio cuerpo y ropa. Los 12 disfraces se han rehecho al mismo nivel. Sustituye a las pegatinas del punto anterior.
- **Retratos y portada:** `caras/` son ahora retratos sacados de esos modelos y la portada es `portada-v7.webp`. El propietario aprobó las cabezas del juego y rechazó las portadas v4 a v6. Generó él la ilustración militar y pidió a la crew en pequeño, dentro de un emblema: la v7 usa su tanque pintado y once medallas con las caras. Aprobada por el propietario el 27/12; falta la cara de un integrante. Ese día probó el directo con dos móviles reales y le funcionó bien.
- **Peso:** `gente/` (antes `cabezas.js`) añade unos 1,2 MB comprimidos y `gente/` (antes `trajes.js`) otros 0,8 MB, que se cargan después de abrir el juego.
- **Pruebas:** build, `npm test` (728) y Playwright `merendola` y `arcade-library` en móvil (11). **Falta** verlo en teléfonos reales, sobre todo la fluidez.

## OPERACIÓN BAFLE — correr y disparar estilo recreativa (OB01), 27/12

Prueba jugable de cuatro misiones (calle, metro, garaje y azotea), en 3D o en píxel, con ocho armas, bate, furgo y un jefe por misión. Código en `src/arcade/bafle/`. Publicado el 27/12 por orden del propietario en la biblioteca y en la recreativa de HOTEL DANZ. Segunda tanda (NOCHE ENTERA, sellos, discos) publicada el 29/12. Abierto en Samsung S23 e iPhone 15 reales el 29/12: dos fallos corregidos y medición anónima preparada, en rama sin publicar. Falta probar palanca, fluidez y sonido en un móvil real. Ver `docs/OPERACION_BAFLE.md`.

28/12 (OB15): revisión de diez expertos simulados por separado aplicada en rama, sin publicar. 

28/12 (OB16): NOCHE ENTERA, sellos, discos de oro, sucesos de garaje y metro, animaciones CC0 y ajustes (zurdos, con calma, vibración, mando) hechos en la misma rama, sin publicar. Faltan los temas y voces del colectivo.

30/12 (OB18): comité de expertos simulados y sus tres tandas (gráficos, cómo se juega, sonido y retos) publicadas el 30/12 (PR 210). En rama, sin publicar: vecinos que aprietan. Suma un reto diario y retar a alguien por enlace.

## Rey del Caño, 27/12

Fútbol callejero cuatro contra cuatro en 3D: historia con los doce, equipo propio, carrera, copa, reto diario y liga por jornadas con partidos en directo. Publicación pedida por el propietario el 27/12. Se abre desde la biblioteca, `/test` y `?seccion=arcade&juego=rey-del-cano`. Pendiente: probarlo en dos móviles reales, aprobar la portada, torneo mensual con equipos de fuera y dos jugadores en la misma pantalla.

## Futbolín Backstage (FB01), 29/12

Futbolín en 3D por parejas, petición del propietario: ocho mesas con diseño propio, La gira, Modo Marrón, doce desafíos, camiseta y mesa personalizables, dos en un móvil y online de hasta cuatro. Portada con manos y la flor, sin caras. En rama y **sin publicar**; fluidez, tacto y online pendientes de probar en móviles reales. Se abre desde la biblioteca, `/test` y `?seccion=arcade&juego=futbolin-backstage`. Detalle en el registro (FB01).

## HOTEL DANZ — sala común estilo hotel de píxeles (HD01), 27/12

Prueba jugable aparte del Idle Studio y de EL EDIFICIO: un hotel de 14 salas y un barrio de cinco sitios en directo con chat, nueve juegos de grupo, cine, feria, playa, recreativas, trabajos y habitación propia para decorar. Todas las salas están llenas de objetos y todos hacen algo al tocarlos (HD05 y HD06). Código en `src/arcade/hotel/`. Pendiente de probar entre dos móviles y de aprobación. Ver `docs/HOTEL_DANZ.md`.

HD07 (27/12): directo solo con cuenta, moderación y partida en la cuenta. Migración aplicada. HD08 (27/12): publicación pedida por el propietario, con entrada en la biblioteca y portada provisional; **directo entre móviles reales pendiente de probar**. HD10 (28/12): revisión con once especialistas simulados; fallos claros arreglados en rama. Detalle en `docs/HOTEL_DANZ.md`. HD10 y HD11 (28/12): revisión con especialistas simulados y sus mejoras (jugar juntos, chat, noche, economía, primera visita), publicadas el 30/12 (PR 202). HD12 (30/12): fallos del examen completo, en rama y sin publicar.

HD14 (31/12): bloque 2 del examen, «que suene a DANZ»: quince músicas largas, fondo por sala, avisos de oído en los juegos, pasos y murmullos. Publicado (PR 237).

HD15 (31/12): bloque 3 del examen, «un motivo para volver, también a solas»: marcas personales, reto de hoy con sellos, bots con carácter, primer día guiado y álbum. Publicado el 31/12 (PR 242).

HD16 (31/12): bloque 4 del examen, «que se vea de 10»: sombras, letra propia, Estadio, Gallinero y Gimnasio rehechos, gestos, bailes, ropa y mejoras de Club, karts y Colores. Publicado el 31/12 (PR 244).

HD17 (31/12): bloque 5 del examen, «cuidar a la gente»: normas y ayuda, bloqueo completo, avisos, motivos de sanción y horario del chat. Publicado el 31/12 (PR 247).

## Letra pequeña (LP01) — tiendas, trolas y trampas en 3D, 27/12

Nació como página suelta y el propietario pidió llevarlo a la app. Publicación pedida por él el 27/12; **salas y fluidez pendientes de probar en móviles reales**. El juego entero está en `public/arcade/letra-pequena/` (three.js r128 propio, sin compilar, en un marco del mismo origen) y `src/arcade/letra/` le presta la conexión, la salida y el atrás. Se abre desde la biblioteca, `/test` y `?seccion=arcade&juego=letra-pequena`. De una a cuatro personas: contra la máquina, pasándose un móvil o en directo con código de sala. Los personajes son los doce del colectivo, modelados en 3D (`colectivo.js`, `gente/`), más ocho vecinos. Detalle, pruebas y pendientes en el registro (LP01).

## IDLE STUDIO · EL EDIFICIO (IS-EDIF), 26/12

Idle Studio rehecho desde cero en `src/arcade/edificio/`: un edificio 3D que crece planta a planta. Partida propia; se abre desde `/test` y `?seccion=arcade&juego=idle-edificio`. No entra en la biblioteca: el propietario eligió EL LOCAL. Detalle en `docs/DANZ_IDLE_STUDIO.md`.

## IDLE STUDIO · EL LOCAL (IS-LOCAL), 27/12

Versión tipo juego de hotel en `src/arcade/hotel/`: una planta, tu personaje, puestos y personas que se mejoran; parado no se gana nada. Se abre desde `/test` y `?seccion=arcade&juego=idle-local`. Mecánica aprobada por el propietario el 27/12; ese día se le dio estética propia (cartel a tres tintas) y mucho más contenido: 12 salas, sucesos, encargos, discos, decoración, premios y gira. Después aprobó cinco mejoras, ya hechas: un gesto por sala, equipo con habilidades, noches especiales, ropa y pintura a tu gusto, y seis ciudades con regla propia. El propietario decidió el 27/12 que EL LOCAL sustituye al Idle Studio de píxel en la biblioteca; el antiguo sigue en `?seccion=arcade&juego=idle-studio` con sus partidas. Falta su orden de publicar. La sala común estilo Habbo va aparte. Detalle en `docs/DANZ_IDLE_STUDIO.md`.

## Online y clasificaciones (OC), 28/12/2026

- Una sola clasificación para todos los juegos (`src/arcade/ranking/`, tablas `danz_private.arcade_*`): alias elegido, semana desde el lunes y siempre, sin DANZPOINTS. Los juegos con competición propia (Jack Clásico y Laberinto, Collecta, Rey del Caño y SEIS con premio) conservan la suya.
- Fuera a propósito: MIKE&MONEY, porque sus mejoras permanentes harían injusta la tabla, y EL LOCAL, porque no tiene partida que comparar.
- TEKNO K.O. online (`src/arcade/clash/rollback.ts` y `room.ts`): los dos móviles calculan el mismo combate y solo se mandan los botones, por el canal en directo que ya usaba LETRA PEQUEÑA.
- SEIS online: el servidor reparte y valida cada jugada; hace falta cuenta.
- Cola de entrada (`src/arcade/turno.ts`, `danz_live_turn`): el plan gratuito da 100 mensajes por segundo; se reparten como mucho 96. Quien juega conserva el sitio aunque lleguen otros; un móvil que desaparece lo suelta a los 50 segundos. Migración aplicada el 28/12.
- Salas en Cloudflare (`cloudflare/salas`, `src/arcade/directo.ts`): TEKNO K.O., Merendola, Letra pequeña y Rey del Caño. El hotel, SEIS y las cuentas siguen en Supabase. Plan gratuito: 100.000 peticiones al día (20 mensajes entrantes = 1) y 13.000 GB-s (unas 28 horas de sala). El portero abre hasta 20 salas a la vez y deja de abrir al 70 % del día, para que las que están en marcha acaben; las siguientes van por Supabase con cola. `GET /estado` dice el gasto. Prueba en local: `wrangler dev` en esa carpeta y `DANZ_DIRECTO_URL=ws://127.0.0.1:8799 npx playwright test --grep "two phones"`.

## TEKNO K.O. · Hacia el 10, bloque 1 (30/12/2026)

- **Fallos:** alejarse y repetir el ESPECIAL ya no gana a DIFÍCIL (la CPU mide hasta dónde llega cada golpe y lo bloquea); un tercero con otra versión no corta un duelo; apoyar el pulgar en la palanca no hace saltar; si la sala no carga, reintenta, prueba el decorado dibujado y, si tampoco, ofrece REINTENTAR.
- **Momentos grandes:** el K.O. tiene fondo a dos tintas, estrella propia y cámara al ganador; las caídas suenan, levantan polvo y vibran; en los DROP nada tapa las caras y la cámara enseña a los dos también en la pared; el resultado lleva al ganador a gran tamaño con su color.
- Implementado y probado en el PR 203, **sin publicar**. Sin probar en un teléfono físico. Quedan los bloques 2 a 5 del informe de expertos.

## TEKNO K.O. · Hacia el 10, bloque 2 (30/12/2026)

- **Música viva** (`src/arcade/clash/music.ts`, partitura propia y sintetizada a 120 BPM): crece con la vida, el HYPE y el asalto decisivo; un DROP la corta y, si acierta, arranca el drop del tema. Cada sala tiene la suya y hay música en el menú, al ganar y al perder.
- **Público** sintetizado: murmura, crece, calla en el K.O. y estalla. Se para al salir de la app.
- **A COMPÁS:** el golpe a ritmo suena más fuerte y con una nota que sube con cada acierto seguido.
- Medido, no escuchado: faltan el altavoz de un teléfono y los temas del colectivo. En el PR 203, **sin publicar**.

## TEKNO K.O. · Hacia el 10, bloque 3 (30/12/2026)

- **Reacciones** (`rig3d.ts`, `hurtOf`): cabeza, tripa, pierna, giro, descarga, lanzado, doblado y volteado, según el golpe que llega.
- **Agarres:** se levanta al rival con las manos y sale dando una vuelta entera. **Caídas** por partes: espalda, piernas y brazos, con dos rebotes.
- **Pies** (`Steps`): el pie apoyado no se mueve del sitio; se da un paso cuando el cuerpo se aleja.
- **DROP:** entrada y remate propios de cada uno de los doce; el disco de oro ya no tapa a nadie.
- Solo cambia lo que se ve: las reglas del combate son las mismas. En el PR 203, **sin publicar** y sin probar en un teléfono.

## TEKNO K.O. · Hacia el 10, bloque 4 (30/12/2026)

- **Carné del club** (`club.ts`, `ClashClub.tsx`): victorias, derrotas y rivales de cada luchador, guardado en el móvil (`danz-clash-club-v1`).
- **Cinco pruebas por luchador:** dan dos colores, una frase, una pose y el ORO. Los colores y las poses se ven solo en 3D y en el propio móvil.
- **REMATE A COMPÁS** (`engine.ts`): tras un golpe fuerte o un barrido que acierta, un solo GOLPE con el siguiente bombo levanta al rival. Machacando no sale. `RULES` pasa a 5: no se cruzan versiones online y las repeticiones viejas caducan.
- **Primera clase** en la primera pelea de ARCADE, EL DE HOY o CONTRA LA IA; no gasta el intento del día. APRENDE tiene una lección más.
- **Quién es cada uno** al elegirlo, con el nombre entero.
- Textos de las fichas y frases nuevas: de Claude, pendientes del visto bueno. En el PR 203, **sin publicar** y sin probar en un teléfono.

## TEKNO K.O. · Hacia el 10, bloque 5 (30/12/2026)

- **Cuerpos más ligeros** (`scripts/tekno-sculpt/slim.mjs`): unos 36.000 a 50.000 triángulos de cerca, y 14.000 a 19.000 para el contorno, la sombra, el reflejo y las estelas (antes, 72.000 a 106.000 en todo). Cada archivo pasa de 460-605 KB a 290-400 KB. Comparados uno a uno con los anteriores.
- **Tope de 60 imágenes por segundo** (`cap.ts`): una pantalla de 120 Hz pinta una de cada dos; a 90 Hz las pinta todas.
- **Carga por adelantado**: desde la portada se descargan la pista y los dos luchadores (no con el ahorro de datos puesto), y durante el resultado, el rival siguiente. Si falta algo, la presentación enseña una barra.
- **Volver a un duelo a distancia** (`room.ts`, `rollback.ts`): si un móvil recarga o se corta, el otro lo espera 45 segundos (antes 12). Quien vuelve recibe los botones de los dos y rehace el mismo combate. El sitio se guarda solo en el móvil (`danz-clash-seat-v1`) y se borra al acabar o salir.
- En el PR 203, **sin publicar**. Falta medir la fluidez en un teléfono real.

## TEKNO K.O. · Última vuelta de expertos (30/12/2026)

- Seis consultas simuladas y por separado: media 7,5. Material en Project files, `tekno-ko/expertos-30-12-tarde`.
- **Duelos:** si dos abren el mismo enlace, el segundo ve que la sala está llena y entra cuando queda sitio; si recargan los dos a la vez, se avisa al momento; una segunda pestaña no le quita el sitio a la primera. `RULES` pasa a 6.
- **Combate:** la IA aprende a leer los agarres repetidos (`grabs` en `ai.ts`) y está más igualada en FÁCIL, NORMAL y DIFÍCIL. MEDIA VIDA vale para los dos.
- **Imagen:** el cuerpo lanzado da una sola vuelta; el hacha de TOMYHAWK no tapa caras al agarrar; estrella de K.O. más corta; sala a oscuras en el último golpe del DROP.
- **Sonido:** todo más alto, golpe fuerte con más peso, golpes al aire que se oyen, subida entre asaltos y música de derrota audible. Medido, no escuchado.
- **Pantallas:** elegir luchador con el móvil tumbado, resultado del día que ya no se corta, HYPE con su nombre siempre visible.
- Pantallas de 100 Hz: las pinta todas (antes se tomaban por un móvil lento).

## TEKNO K.O. · Golpes, agarres y K.O. (31/12/2026)

Encargo del propietario (tarjeta «¿Por qué bloque de TEKNO K.O. empiezo?»: «Golpes, agarres y K.O.»). **Publicado** por orden suya el 31/12 (PR 239). Solo cambia lo que se ve, se oye y se nota en la mano: las reglas del combate son las mismas (`RULES` sigue en 6).

- **Cuatro agarres** (`GRAB` y `GRABS` en `rig3d.ts`): por la cadera (JUANFRANELA, JOKANNON, ALPIXEL), empujón (CHICHA-BASS, M$M, MONOLITO), zancadilla (LUISMÍSIL, RON007, TOMYHAWK) y por encima de la cabeza (COSA NOSTRA, LEÓNIDAS, BAULDOZER). El reparto es de Claude. Quien lanza aguanta el gesto hasta que el otro cae, y un K.O. por agarre queda en las manos, no flotando.
- **Objetos:** el hacha hace un arco y se cuelga a la espalda al agarrar; BAULDOZER pega con su propia maleta (antes salía otra); la linterna va dentro del puño y con la lente clara; palillo y cerilla de perfil. Cuatro cuerpos recocidos.
- **DROP:** el cartel dura 0,55 s, va arriba y a un lado, y se ha ido antes del primer golpe. El último golpe separa al rival en vez de dejarlo sentado encima.
- **Impactos** (`weightOf` en `show.ts`): tres formas según el golpe, estrella que se vacía para dejar ver el contacto y segunda tanda de chispas y polvo al soltar. Bloquear un golpe fuerte sacude y suena más; la guardia a punto de romperse se ve naranja.
- **K.O.:** sin destello blanco, estela del color de quien gana, polvo al caer y cámara lenta entre pasos (antes, a tirones).
- **Fin por tiempo:** TIEMPO, silbato y el que pierde bajando los brazos; ni K.O. ni cámara lenta.
- **Vibración:** según la fuerza, distinta al ganar y al perder, y aviso del DROP rival.
- **Versión del combate** (`fightOnly` en `room.ts`): cambiar nombres, frases o colores ya no caduca las repeticiones. Este cambio las caduca una última vez, y un duelo online pide que los dos tengan la versión nueva.
- **Sin probar** en un teléfono real; sonido sin escuchar. **Revertir:** revertir el PR.

## TEKNO K.O. · Pelea sin trucos y al ritmo (31/12/2026)

Encargo del propietario (tarjeta «¿Con qué bloque de TEKNO K.O. sigo ahora?»: «Pelea sin trucos y al ritmo»). Lo probó («Me gusta muchísimo») y pidió publicarlo el mismo día. Cambian las reglas del combate: `RULES` pasa a 7, así que caducan las repeticiones anteriores y un duelo online pide que los dos tengan la versión nueva.

- **El fallo:** contra DIFÍCIL ganaba repetir a ciegas dos o tres golpes (hasta el 64 % de 132 combates). La máquina solo reconocía un golpe repetido seguido, y la prueba solo probaba un botón.
- **La máquina se aprende tu serie** (`loopOf` y `nextOf` en `ai.ts`): recuerda los ocho últimos ataques, se cubre a la altura del que viene y responde en el hueco real. No contesta si lo bloqueado puede acabar en especial y, si no llega nada, abre ella. FÁCIL no lo hace, NORMAL casi nada.
- **Cansancio** (`PAST` en `engine.ts`): un especial cansa a la tercera dentro de los seis últimos ataques, aunque haya otros en medio. Los golpes sencillos no, para no castigar a quien empieza.
- **Ritmo:** desde el segundo golpe seguido con el bombo, 12 % más de daño (antes solo HYPE), con «RITMO ×N» en el marcador. La máquina hace el REMATE A COMPÁS según su nivel. Lección «AL RITMO» en la primera clase y en APRENDE; a los 14 golpes sin acertar deja seguir.
- **RETRASO** en AJUSTES (`setLag` en `audio.ts`): adelanta la música 90 o 180 ms para cascos sin cable. No toca el motor ni el online.
- **DURO** (1,3) entre NORMAL y DIFÍCIL. El último combate del ARCADE ya se llama DURO; su nivel no cambia (0,9). La quinta prueba del carné vale en DURO y en DIFÍCIL.
- **Un golpe propio por luchador** (`common` y cada ficha en `fighters.ts`), con nombres y números de Claude. Usan las posturas que ya había. «Ensalada de yemas» de MONOLITO entra entera y su fuerte baja de 119 a 108.
- **Medido** con robots: las series probadas ganan como mucho un 20 % a DIFÍCIL. Quien empieza gana casi lo mismo que antes en FÁCIL y NORMAL. Los doce quedan entre el 40 y el 60 % en NORMAL, nivel 1 y DIFÍCIL.
- **FÁCIL con respiro** («en fácil la IA mete demasiado»): la máquina descansa tras cada golpe (`REST` en `ai.ts`), menos según sube el nivel y nada desde 0,5. De 6,8 a 2,8 ataques cada diez segundos; un robot que pulsa despacio pasa de no ganar nunca a ganar el 81 %. Alivia también los primeros combates del ARCADE. Prueba: `clash-easy.test.ts`.
- **Pruebas nuevas:** `clash-loops.test.ts` (19 series, 132 combates cada una, tope 25 %) y `clash-balance.test.ts` (añade NORMAL).
- **Sin probar** con personas ni con cascos reales. **Revertir:** revertir el PR y dejar `RULES` en 8, no en 6.

## DANZPORTER v14 — examen del equipo completo (89 especialistas simulados), 31/12/2026 (PR 240, publicado el 31/12)

Informe: nota 6,2, techo 8,5. El usuario pidió hacer los seis bloques («Todos»).

- **Bloque 1, arreglos:** vueltas reales en resultados y en la ayuda; la copa se abre quedando 1.º o 2.º; COPAS y CAJAS DANZ en todos los textos; textos neutros; pausa con REINICIAR y SALIR a la vista; accesos CIRCUITO y GARAJE en la portada (fila opcional `shortcuts` de ArcadeLobby, solo la usa DANZPORTER); reto del día fijado al salir; flecha del jugador en el minimapa; cuenta atrás más arriba; tutorial fuera del minimapa; KM/H a 12 px; caja en RING TECHNO.
- **Bloque 2, remontar:** con LA CREW sales cuarto; `trafficLane` hace que los karts pasen por el lado libre; rozarse no daña (solo embestidas de 80+); CREW RACE a .85, copas de .90 a 1.23 sobre .84; motor del taller +3,5 % por nivel. Simulado, no jugado por personas.
- **Bloque 3, en la mano:** giro algo más suave a alta velocidad; AYUDA AL VOLANTE (por defecto en móvil); RELAJADA sin calado y con muros que dañan menos; cámara de persecución más alta; con gas automático desaparece GAS; chispas 1, 2 y 4 por rueda.
- **Bloque 4, sonido:** golpes con ruido y clic audible en altavoz de móvil; sonido de salida perfecta y de calado; motor con filtro que abre; motor del rival cercano; sección B y redobles en la música; volumen de música, efectos y claxon. Medido en código, no escuchado.
- **Bloque 5, después:** MISIONES DE LA SEMANA (tres, pagan fichas); tienda con precios por pieza; RIVALES LEYENDA tras la COPA DE LA NOCHE; varias frases por rival; COMPARTIR RESULTADO (PNG hecho en el móvil).
- **Bloque 6, por dentro:** `compileAsync` en la carga; recuento anónimo de partidas como OPERACIÓN BAFLE (CONTAR PARTIDAS en AJUSTES); mando en los menús.
- **Sin hacer:** menos llamadas de dibujo (caché de materiales), música en menús y podio, abrir esquinas de SPEEDWAY y TERRAZA, y la prueba de presupuesto de dibujo en e2e (aquí el 3D cae al 2D y no se puede medir). Depende del colectivo: permiso de las caras, voces y prueba con 5 personas. Sin probar en móvil físico.

## DANZPORTER v15 — lo que quedó fuera de la v14, 31/12/2026 (PR nueva, sin mergear)

- **Música fuera de la pista:** SALA DE ESPERA (88 BPM, la más tranquila) suena en los menús desde el primer toque, porque el navegador no deja sonar nada antes; PODIO (mayor, 112 BPM) suena sobre los resultados hasta la siguiente cuenta atrás. Respeta SONIDO, MÚSICA y el volumen de AJUSTES, y calla al salir de la app.
- **Derrape que compensa en SPEEDWAY y TERRAZA:** los turbos de salida de curva estaban por fuera y llevaban al kart que derrapa contra el muro. Ahora van al centro. Simulado con el motor real: derrapar pasa de perder 2,6 % y 7,9 % por carrera a ganar 4,0 % y 6,7 %. Nuevo test que exige que derrapar gane al menos un 2 % en los siete circuitos. Los récords antiguos de esos dos circuitos pueden caer más fácil.
- **Carga gráfica medida bien:** `data-draw-calls` ahora suma todas las pasadas de la imagen (antes leía 1 con el brillo activo). Medido en Chromium sin tarjeta gráfica, calidad ALTA: unos 360 dibujos por imagen de media y 500 de pico, casi la mitad en los cuatro karts (unos 50 piezas cada uno). Probado compartir materiales iguales, quitar el contorno de los karts lejanos y las sombras de los neones: la diferencia quedó dentro del ruido y se ha quitado. Bajarlo de verdad pide rehacer el modelo del kart con menos piezas.
- **Sin probar:** cómo suena la música nueva (solo leída y con tests), móvil real y FPS.

## TEKNO K.O. · Club vivo y los doce más suyos (31/12/2026)

Encargo del propietario (tarjeta «¿Con qué bloque de TEKNO K.O. sigo ahora?»: «Club vivo y los doce», con enlace antes de publicar). **Publicado** por orden suya el 31/12 (PR 252). Solo cambia lo que se ve: el motor y `RULES` (7) son los mismos y una prueba lo comprueba.

- **Un ánimo para toda la sala** (`buzz.ts`): escucha la pelea y dice cuánta tensión hay, si acaba de haber un golpazo, un DROP o un K.O., y de quién es el momento. No toca el combate. Al acabar, la música y la sala siguen.
- **Público:** se lleva la mano a la boca con los golpazos, salta más cuando queda poca vida y celebra el K.O. en una ola que sale de quien gana. El DJ también.
- **Luces y pantallas:** focos tranquilos que se aceleran con la tensión; en el DROP, un instante a oscuras y todos al atacante; tras el K.O., el suelo y los focos en el color de quien gana. La pantalla, los monitores del estudio y el cartel de la puerta escriben su nombre.
- **En los tres locales** (`club3d.ts`): dos cañones de luz, confeti y primera fila a contraluz, solo cuando nadie pelea.
- **Neones:** el velo que separa a los luchadores del fondo es fino por arriba. Techo, bola de espejos, tejado y cielo para el móvil en vertical.
- **Luz del local en los cuerpos** y negros con color (`SUIT` en `sculpt3d.ts`): JUANFRANELA azul, RON007 ciruela, MONOLITO petróleo. Los colores son de Claude; los tintes del carné siguen por encima.
- **Doce caras por luchador** (antes ocho): las de pelea, más grandes, y nuevas de cansancio, seguridad, susto y fuera de combate. Archivo nuevo (`-caras-12.webp`) para que una versión vieja guardada no se mezcle.
- **Entrada, victoria y derrota propias** (`acts3d.ts`): entran durante la cuenta atrás; ganan con gesto, remate y baile al compás, de pie; quien pierde por tiempo tiene su postura. Los gestos los eligió Claude. La pose ganada en el carné se respeta.
- **Medido sin tarjeta gráfica:** peleando cuesta lo mismo que antes (entre un 8 % menos y un 4 % más); solo la celebración de LA NOCHE cuesta más (26 %).
- **Con «reducir movimiento»:** luces fijas, sin confeti ni ola.
- **Sin probar** en un teléfono real. **Revertir:** revertir el PR.

## TEKNO K.O. · Menús, letras y mandos (31/12/2026, sin publicar)

Encargo del propietario (tarjeta «¿Con qué bloque de TEKNO K.O. sigo ahora?»: «Menús, letras y mandos», con enlace antes de publicar). El motor y `RULES` (7) son los mismos.

- **Un solo estilo** (`clashMenu.css`): Lilita One en títulos y botones, como la portada; Anton en nombres, marcador y K.O.; una paleta corta (crema, dos lilas, amarillo, rosa, celeste y menta). Lo elegido va siempre en amarillo. Nada por debajo de 14 px, y una prueba lo vigila.
- **Elegir pelea en una pantalla:** los dos luchadores arriba y a tamaño grande, las doce caras, la dificultad encima de JUGAR y JUGAR siempre a la vista, de 360×640 a ordenador.
- **Fuera lo repetido:** aspecto, control y sonido viven solo en Ajustes; el récord sale al ganar; el jefe final se llama JEFE y no «CPU»; el resultado se dice una vez.
- **Carteles de los modos** nuevos, con los trajes de ahora.
- **PAUSA responde siempre**, también con el otro pulgar en el joystick. Escape y el botón de atrás van paso a paso.
- **Mando en todas las pantallas** (`menuPad.ts`, `spots.ts`): cruceta para moverse, A aceptar, B volver, START pausa. Si se desconecta, la pelea se pausa. Un mando que se duerme conserva su jugador.
- **Teclas a la vista en ordenador** y botones del mando si se juega con mando.
- **Los golpes se dibujan** (flecha, botón y tecla) en vez de explicarse con frases.
- **Una ayuda para el pulgar:** adelante o abajo cuentan 4 pasos más después de soltarlos (unas 7 centésimas), solo en táctil y antes del motor, así que no cambia repeticiones ni duelos.
- **Ajustes nuevos:** marcador grande (para la tele) y destellos suaves (sin fogonazos, sacudidas ni parpadeos).
- **Elegido por Claude:** las dos letras, el amarillo como color de lo elegido, los carteles y los nombres de los ajustes.
- **Sin probar** en un teléfono, un mando ni una tele reales. **Revertir:** revertir el PR.

## TEKNO K.O. · Sonido que se recuerde (31/12/2026, sin publicar)

Encargo del propietario («Sigue», tras ofrecerle el sonido). Eligió publicarlo junto con los menús («Esperar y juntarlo con el sonido»). El motor y `RULES` (7) son los mismos.

- **Una melodía por local** (`music.ts`): ocho notas, con pregunta y respuesta, que vuelven cada ocho compases y siguen el acorde. Antes tardaba cuatro minutos en repetirse. Suena también en el menú, al ganar (alegre), al perder (lenta) y en el DROP.
- **Doce arranques de DROP** (`signatures.ts`): tijeras, scratch, impresora, cuenta atrás, caja registradora, coctelera, claqueta, disco de oro, taladro, hacha, cámara y portazo.
- **Los golpes suenan a lo que son:** metal, tela y chispa tienen cola propia. Saltar suena, los golpes al aire varían y cada uno se oye del lado donde pasa.
- **DROP fallado:** el disco se frena, el público hace «uuuh» y la música vuelve en el tiempo siguiente. Antes eran tres segundos casi sin música.
- **AL BEAT** usa las notas del acorde, y cada jugador tiene su propia escalera.
- **Público y sala:** palmas en el CORTE, «uuuh» al romper la guardia, bocina en TIEMPO y un fondo suave distinto en cada local.
- **Menús:** suenan mover, aceptar, volver, elegir luchador (con su material), empezar y ganar un premio. La cuenta 3, 2, 1 tiene tonos propios.
- **Volumen** [medido, IA contra IA, 60 s]: de −20,8 a −17,5 LUFS; en la banda de un móvil, de −23,2 a −19,4. Ninguna muestra llega al tope (antes, tres).
- **Ajustes:** MÚSICA y EFECTOS por separado (NO, BAJO, NORMAL).
- **Sitio para las voces** (`voices.ts`): una a la vez, la más importante primero, y la música baja mientras hablan. Sin grabaciones no descarga nada.
- **iPhone:** al volver de una llamada se reanuda también desde el estado «interrupted». Sin comprobar en un iPhone.
- **Elegido por Claude:** las tres melodías y los doce arranques. **Medido, no escuchado:** hace falta el oído del propietario. **Revertir:** revertir el PR.

## TEKNO K.O. · Salas, enlaces y motivos para volver (31/12/2026, sin publicar)

Encargo del propietario: «Lo que no [dependa de los chicos] hazlo y dejamos cerrado el juego». El motor y `RULES` (7) son los mismos. Sin cambios de servidor ni de base de datos.

- **Salas:** el sitio se guarda 10 minutos al recargar y 45 segundos en plena pelea; revancha y ESPERARLE AQUÍ; se dice si se ha ido, si se ha cortado o si el corte es tuyo; tres barras de señal; irse con una ronda acabada cuenta como derrota.
- **Carga:** la pelea empieza sin esperar al público; una actualización no vuelve a bajar lo que ya estaba y aguanta un fallo suelto; los enlaces del juego abren sin conexión.
- **Compartir:** dirección corta `/tekno` con vista previa propia, imagen con dirección y QR, y SUPERA ESTE K.O.: el enlace lleva la última ronda y su marca (hasta 1600 puntos), calculada al reproducirla, no escrita en el enlace.
- **Motivos:** LISTA DEL CLUB (60 estrellas y 12 ARCADE, en el móvil de cada uno), cuatro marcos por racha, el reto de mañana a la vista, «te faltó 1» en el resultado y tres lecciones propias por luchador. `tests/clash-classes.test.ts` pasa las 36.
- Los nombres de rangos, marcos y lecciones son propuesta.
- Sin probar: dos teléfonos reales con datos móviles, y el cierre de salas olvidadas en el servidor (solo cierra el cliente, a los 10 minutos). Fuera: una lista compartida entre todos, que necesita base de datos.
