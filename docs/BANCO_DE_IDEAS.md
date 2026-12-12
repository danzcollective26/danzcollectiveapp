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

## Ideas buenas pendientes de su momento

| Idea | Origen | Estado |
| --- | --- | --- |
| Duelos extra: shuffleboard «desliza la copa», basket, hundir la flota, 4 en raya | Propuesta DU01, 08/12 | Después del primer pack de DANZ DUELOS |
| Dardos «La diana del garito» | Propuesta DU01, 08/12 | Cuarto en el orden de duelos |
| Poses dibujadas por luchador (animación real) en TEKNO K.O. | 08/12 | Limitado por la cuota gratuita de imágenes |
| QR artísticos | Decisión del propietario | Aplazados hasta que se pidan (ver AGENTS.md) |
| DANZ Idle Studio | Concepto previo | Independiente; sin prioridad actual |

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

## Pinball de main (motor propio 2D, mesa 1 EL ANTRO) — sustituido 12/12/2026
- Qué era: la versión de `main` del pinball (commit fb92646, «DANZ PINBALL mesa 1 EL ANTRO con motor propio, marcador LED y misiones»): `engine.ts`, `rules.ts`, `render.ts`, `dmd.ts`, con física propia en Canvas 2D y marcador DMD de 128×32.
- Por qué se apartó: la rama `claude/project-thread-8ntuxl` (TwoHandsJokano) es la que el propietario ha ido probando y aprobando en el móvil: mesas por sala, vista 3D, niveles, rampa elevada. Al traer `main` a esa rama se quedó su versión.
- Dónde está: historial de `main` hasta f4ea2f8 (`git show f4ea2f8:src/arcade/pinball/engine.ts`). La portada aprobada `public/arcade/twohandsjokano-cover.webp` se conserva y se usa.
