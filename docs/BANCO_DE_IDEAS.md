# Banco de ideas DANZ

Aquí se guardan las ideas que **no están en desarrollo**: las que se apartaron,
las que salieron bien pero no se usaron y las que esperan su momento. Así no se
pierden aunque se quiten de la app.

Reglas:

- Una idea de aquí **no** está implementada ni publicada. Para recuperarla, pasa
  primero al registro vigente (`REVISION_Y_PENDIENTES_DANZ_2026-11-15.md`) con
  identificador, estado y siguiente acción.
- Anotar de dónde viene, por qué se apartó y dónde está el código o el arte, si
  existe. No borrar entradas: si una idea vuelve al proyecto, marcarla «recuperada».
- Las decisiones del propietario prevalecen sobre este documento.

## Juegos apartados

### MANAGER HEIST — extracción con bluff

- **Estado:** retirado por el propietario el 08/12/2026 de la app y de la build de
  prueba. Nunca se publicó en `main`.
- **Qué era:** after corto de extracción. Entras, coges botín (vinilos), haces
  pactos con la crew, mientes al mánager y sales antes de que baje la música.
  Agentes con radio de visión, salas tintadas, botín con brillo, récord local.
- **Lo bueno que tenía:** el bluff/pacto como mecánica social, el humor de
  «after que se alarga», el arte H-ART renderizado en Blender (jugador, técnico,
  crew, mánager, portero, resaca) y un rendimiento medido en Chromium de 60 fps.
- **Dónde está:** rama `feature/heist-integrado` (PR 140 cerrado sin fusionar) y
  ramas anteriores `feature/manager-heist`, `feature/heist-mh1-visual` y `feature/heist-hart`. El código se recupera desde esas ramas.
- **Posible reutilización:** la mecánica de pactos para un modo de DANZ DUELOS, o
  el portero/mánager como personajes de una mesa de pinball.

### TWO HANDS JOKANO — primer prototipo de pinball

- **Estado:** sustituido el 10/12/2026 por DANZ PINBALL (mesas por sala), según la decisión del propietario del 08/12.
- **Qué era:** mesa única de «afterparty postapocalíptico», con el club destrozado y la cabina sonando. Tenía la rabia de Jokano (×2–×6), dianas J-K-O, Mini/Super Jackpot y un banco de 4 dianas, sobre Phaser + Matter.
- **Por qué se apartó:** gráficos iniciales, y Matter dejaba que la bola atravesara los flippers con golpes rápidos.
- **Dónde está:** commit `a4fa488` (rama `feature/pinball-jokano`) y el documento de diseño de Grok.
- **Posible reutilización:** la rabia de Jokano como modo especial de una mesa futura, o JOKANNON (TEKNO K.O.) como pieza de una sala.

### GROOVE NINJA — Scratch con plato giratorio y cabina de neón

- **Qué era:** Scratch Session se jugaba sujetando un plato y arrastrándolo a izquierda o derecha (corto o largo) cuando un aro se cerraba sobre el disco. Vinyl Cut y Scratch usaban una cabina DJ con pantalla LED y, en una vuelta intermedia, un túnel de aros de neón.
- **Por qué se apartó o espera:** el 13/12/2026 el propietario explicó que girar el plato en el móvil es muy difícil de coordinar y que los neones no dejan ver nada. Scratch pasa a ser un tapete de baile de flechas deslizando en cuatro direcciones, y Groove adopta un estilo de juego de cortes (fondo de madera de dojo iluminado, manchas de jugo).
- **Dónde está:** historial de la rama `claude/project-thread-ps90fd` (PR 153), commits anteriores a «Scratch as a dance pad»: `ScratchDeck` en `src/arcade/GrooveNinja.tsx`, `scratchGroove` en `src/arcade/groove.ts`, `scripts/blender/groove/booth.py` y `cut_stage.py`.
- **Posible reutilización:** el plato con aro puede servir para una demo de DJ en tableta o con ratón; la cabina LED de `booth.py` sigue generando el escenario de Destrucción (`CHAOS=1`).

### GROOVE NINJA — Destrucción con escenario de neón morado
- **Estado:** apartada (15/12/2026)
- **Qué era:** el escenario de Destrucción con pantalla LED morada y rosa, tiras de neón, acentos cian y rosa, y armas cian (Bláster), morada (Cañón de graves) y rosa (Rayo continuo).
- **Por qué se apartó:** el propietario eligió quitar el neón de Groove; Destrucción pasa a tonos cálidos de madera, ámbar y cobre como Vinyl Cut.
- **Dónde está:** `public/arcade/groove/destruction-stage.webp` se conserva en el repositorio (ya no se precachea); las armas y colores originales están en el historial de la PR 153, antes del commit «Destrucción: estilo cálido sin neón».
- **Posible reutilización:** un evento o tema nocturno puntual, si algún día se quiere.

### GROOVE NINJA — Chispas de Effekseer en Vinyl Cut 3D
- **Estado:** apartada (28/12/2026)
- **Qué era:** el efecto ToonHit de Effekseer en los cortes de oro y maxi, la maleta y los jefes.
- **Por qué se apartó:** probado en capturas, tapaba el disco partido durante el golpe y no casa con el dibujo de línea negra. El propietario pidió usarlo solo donde aporte.
- **Dónde está:** el reproductor es `src/arcade/effekseer.ts`, en uso en OPERACIÓN BAFLE. La integración en Groove no se subió.
- **Posible reutilización:** un efecto propio, con línea negra, hecho en el editor de Effekseer.

## Ideas buenas pendientes de su momento

| Idea | Origen | Estado |
| --- | --- | --- |
| Duelos extra: shuffleboard «desliza la copa», basket, hundir la flota, 4 en raya | Propuesta DU01, 08/12 | Después del primer pack de DANZ DUELOS |
| Dardos «La diana del garito» | Propuesta DU01, 08/12 | Cuarto en el orden de duelos |
| Más poses dibujadas por luchador en TEKNO K.O. (golpe recibido, caída, victoria) | 08/12 | Seis por luchador ya en uso (PR 147); el resto se consigue deformando el dibujo |
| Cuarto botón BARRIDO en TEKNO K.O. | PR 147 | Apartado el 24/12: tres botones caben mejor en el móvil y abajo + GOLPE ya barre |
| Modo ARCADE de TEKNO K.O.: 11 rivales seguidos con jefe final | 24/12 | Hecho en la PR 172, publicado |
| TEKNO K.O.: luchadores modelados en 3D en lugar de dibujados | 24/12 | Hecho el 25/12 en la PR 172, publicado |
| TEKNO K.O.: final propio por luchador al completar el ARCADE | 24/12 | Hecho el 25/12 en la PR 172, publicado |
| TEKNO K.O.: reto del día (rival y regla iguales para todos) | 24/12 | Hecho el 25/12 en la PR 172, publicado |
| TEKNO K.O.: repetición del K.O. para compartir | 24/12 | Hecha por enlace en la PR 203, sin publicar; el vídeo MP4 queda como propuesta |
| TEKNO K.O.: pantalla grande para noches de club, con dos mandos | 28/12 | Hecha en la PR 203, sin publicar |
| TEKNO K.O.: voces grabadas por cada persona del estudio | 24/12 | Guion en `docs/TEKNO_KO_VOCES.md`; hace falta que cada uno grabe |
| TEKNO K.O.: una regla propia por luchador y seis rivalidades con frases | 28/12 | Hecho en la PR 203, sin publicar; las frases esperan el visto bueno de cada persona |
| TEKNO K.O.: duelo a distancia | 24/12 | Hecho en la PR 194, publicado el 28/12 |
| QR artísticos | Decisión del propietario | Aplazados hasta que se pidan (ver AGENTS.md) |
| DANZ Idle Studio | Concepto previo | Independiente; sin prioridad actual |

### BUTANO en dibujo liso — primera versión gráfica

- **Estado:** apartada el 25/12/2026, a petición del propietario, por el estilo de recreativa en píxel.
- **Qué era:** el mismo juego con dibujo vectorial de línea gruesa y colores planos: protagonista articulado, butanero, vecina, decorados de otoño y portada de pegatina.
- **Por qué se apartó:** se pidió una estética más cercana a las recreativas de los 80.
- **Dónde está:** commit `4be33e3` de `feature/butano-prueba-jugable` (`hero.ts`, `cast.ts`, `scenery.ts`, `render.ts` y `public/arcade/butano/portada-provisional.webp`).
- **Posible reutilización:** el busto para carteles o redes, o el personaje articulado para otro juego.

### Collecta a 4 jugadores y voz de presentador (19/12/2026)
- **Qué era:** dos de las 16 propuestas de Collecta 2.0: duelos de hasta 4 (humanos o bots) y una voz que anuncie «¡Última ronda!» o «¡Revancha!».
- **Por qué se apartó:** en el móvil cada jugador usa un extremo de la pantalla; cuatro mandos no caben sin tablet o mandos físicos, y el motor de Arena está escrito para dos. La voz del navegador suena distinta en cada móvil; de momento se usan rótulos en pantalla.
- **Estado (20/12/2026):** hecho a medias. El motor admite 2 a 4 y la crew ocupa los puestos 3 y 4 (Reglas → «Jugadores en pista»). Falta: 4 humanos en tablet (un mando por esquina) y la voz de presentador.

### Pista 2D de Collecta (24/12/2026)
- **Qué era:** el dibujo anterior de Arena y Persecución, en 2D con Phaser.
- **Por qué se apartó:** en vertical se veía pequeño y plano; lo sustituye la versión 3D.
- **Estado:** recuperada como opción «ARCADE RETRO» en Ajustes → LOOK (24/12/2026) y respaldo para móviles sin WebGL (`arena/renderer.ts` y `chase/renderer.ts`).

## Cómo añadir una idea

Copiar este bloque:

```
### NOMBRE
- **Estado:** apartada / pendiente / recuperada (fecha)
- **Qué era:**
- **Por qué se apartó o espera:**
- **Dónde está:** rama, PR, archivos o solo idea
- **Posible reutilización:**
```
- **Tablero de madera en abanico (`dojo-board.webp`)** · 19/12/2026 · Retirado de Groove Ninja porque las tablas abiertas en perspectiva y el foco central hacían que el tablero se viera abombado. Sigue en `public/arcade/groove/`, fuera del precache.

## Idle Studio: piezas del prototipo que no pasan a la nave isométrica (12/12/2026)

| Idea | Qué era | Por qué se aparta | Dónde está |
| --- | --- | --- | --- |
| Catálogo «Piezas 1–60» | Tienda de sillas y mesas que aceleraban el trabajo | La nave nueva trae los muebles por nivel. Las compras ya guardadas siguen acelerando igual (`speedFactor`) | `habbo-room.ts`, `DanzIdleStudioPrototipo.tsx` |
| Colores de suelo y pared por sala, tazas | Personalizar cada sala | Pendiente de decidir si vuelve como decoración | `habbo-room.ts` |
| Fichas por puesto (`*-look.ts`) | Láminas con lo que salía en cada nivel | Sustituidas por los muebles que aparecen en la nave | `src/arcade/idle/*-look.ts`, `public/idle/habbo` |

## Pinball de main (motor propio 2D, mesa 1 EL ANTRO) — sustituido 12/12/2026
- Qué era: la versión de `main` del pinball (commit fb92646, «DANZ PINBALL mesa 1 EL ANTRO con motor propio, marcador LED y misiones»): `engine.ts`, `rules.ts`, `render.ts`, `dmd.ts`, con física propia en Canvas 2D y marcador DMD de 128×32.
- Por qué se apartó: la rama `claude/project-thread-8ntuxl` (TwoHandsJokano) es la que el propietario ha ido probando y aprobando en el móvil: mesas por sala, vista 3D, niveles, rampa elevada. Al traer `main` a esa rama se quedó su versión.
- Dónde está: historial de `main` hasta f4ea2f8 (`git show f4ea2f8:src/arcade/pinball/engine.ts`). La portada aprobada `public/arcade/twohandsjokano-cover.webp` se conserva y se usa.

### RETO DE YEPPO — frases con reto en Arcade

- **Estado:** apartado el 27/12/2026; lo sustituye «Retos de hoy» en Arcade (AR-HOY).
- **Qué era:** un botón que enseñaba una frase de Yeppo con un reto para cada juego («Gana una mesa en difícil sin callarte el grito»), distinta cada día.
- **Por qué se apartó:** el juego no comprobaba si lo cumplías, y convivía con seis retos diarios reales que estaban escondidos dentro de cada juego.
- **Dónde está:** `YEPPO_DARES` en `src/arcade/ArcadeChooser.tsx`, commit `5d97150`.
- **Posible reutilización:** las frases como misiones que el juego sí compruebe.

### Más online y clasificaciones

- **Estado:** ideas de Claude del 28/12/2026, sin decidir.
- Clasificación de MIKE&MONEY con una partida igual para todos, sin mejoras permanentes.
- Collecta Arena entre móviles con el mismo sistema de TEKNO K.O.
- Marcas comprobadas por el servidor repitiendo la partida, como en Jack Clásico, si algún día dan DANZPOINTS.

## HOTEL DANZ, ideas de la revisión sin hacer (28/12/2026)

- Chicharro sonríe una vez al año. Amanda y Sol contestan cuando les hablas. Hacen falta frases aprobadas.
- Insignias junto al mote. Orden de quien lleva la partida decidido por el servidor.

## LA MALETA, ideas del comité sin hacer (30/12/2026)

- Alpi hace la foto de las seis: necesita el visto bueno del propietario.
- Saber en qué nivel se queda la gente (medir el uso) y que el servidor compruebe las marcas: decisiones aparte, no solo de este juego.
- Más bolos y más niveles.

### SEIS · lo que queda de la fase 4 del examen del 30/12 (guardado, sin hacer)

- **Clasificación del reto del día comprobada en el servidor:** mandar las jugadas del primer intento, rejugarlas con la semilla del día y ordenar por turnos. El motor del servidor ya es igual que el del móvil (fase 3).
- **Temporadas:** rangos por temporada con tapetes y dorsos nuevos; logros guardados en la cuenta, no solo en el navegador. Necesita dibujos del colectivo.
- **Modo torneo para fiestas:** mesa de evento al mejor de 3 con cuadro para quien organiza.
- **Vista previa del enlace propia de SEIS (og:image):** hoy la app tiene una sola vista previa; una por juego necesita servir páginas distintas según el enlace.
- **Contadores anónimos:** saber si se acaba la primera partida, si se invita y dónde se abandona. Decidir antes con qué herramienta y qué texto de privacidad.

## JACK, ideas del examen sin hacer (30/12/2026)

- Que el servidor compruebe las marcas de LA FUGA repitiendo la partida: hay que guardar los giros y llevar el motor al servidor.
- Voces y temas propios del colectivo en las salas: pendiente de la reunión.
