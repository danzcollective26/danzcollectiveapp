# Pruebas en móvil pendientes — lista agrupada

Creada el 30/11/2026 por decisión del propietario: mientras no tenga tiempo, la
IA prueba todo lo que puede (pruebas internas, compilación, Playwright a tamaño
móvil, partidas automáticas, capturas) y **solo** deja aquí lo que necesita un
teléfono físico. Se hace todo en una sesión, cuando el propietario pueda.

Reglas de la lista:

- Una línea = una comprobación física concreta, con el resultado esperado.
- Lo ya verificado por la IA se indica para no repetirlo.
- Nada se fusiona en `main` sin que el propietario marque el bloque como bueno.
- Al terminar una sesión, anotar ✅ / ❌ y un comentario corto; la IA corrige y
  vuelve a añadir solo lo que falle.

## Sesión 1 — lista actual (unos 20 minutos)

### 1. Groove · Scratch — PR #103 (CI 8/8 en verde)

Vista previa: https://danzcollectiveapp-git-feature-gro-145c5c-danzcollectiveapp-5608.vercel.app/test
→ Groove Ninja → SCRATCH SESSION.

Ya verificado por la IA: 294 pruebas internas, 84 de navegador de Groove y
biblioteca, partida completa automática en 375×812, 320×568 y 844×390 (16
frases, 0 vidas perdidas, 0 errores) y capturas revisadas.

- [ ] Arrastrar el disco con el dedo: el gesto se reconoce sin que la página se desplace.
- [ ] La pista de notas se lee a la distancia normal del móvil, también al sol o con poco brillo.
- [ ] El aviso PRONTO/TARDE ayuda a corregir (opinión).
- [ ] Desde el segundo 40 (CHIRP RUN, SÍNCOPA, FLARE CORTO): ¿divertido o demasiado difícil? (opinión).
- [ ] Con Funky Fiesta o WTHIMH sonando, el gesto «PERFECTO» coincide con lo que se oye.
- [ ] Movimiento fluido, sin tirones visibles, durante toda la sesión.

### 2. Decisiones visuales — tablero de propuestas

Tablero: https://claude.ai/artifact/Wudb3wegZYLiZi4bm4aYR3 (privado del propietario).

- [ ] Elegir códigos (J, G, A, P, K) o dejar las recomendadas. No necesita el móvil.

## Atasco de PR abiertos (para decidir, no para probar todavía)

A 30/11/2026 hay 30 PR abiertos, la mayoría borradores. La IA no pedirá probarlos
uno a uno; propone agruparlos así y solo traer a esta lista los grupos ya
integrados y en verde:

| Grupo | PR | Estado CI | Propuesta |
| --- | --- | --- | --- |
| Groove | #103, #47, #69, #88 | #103 y #88 en verde; #47 y #69 con fallos | #47 se solapa con #103 (notas anticipadas): cerrar #47 si se aprueba #103. Integrar #88/#69 en una sola rama probada. |
| DANZPORTER | #89, #90, #92, #93, #94, #95, #96, #70, #80 | Los del 27/11 en verde; #70 y #80 con fallos | Una sola rama de integración (opción K3 del tablero) antes de pedir prueba. |
| Collecta / Jack / Yeppo / fotos (correcciones táctiles del 23/11) | #77–#84, #68, #71 | Fallos en CI | La IA puede repararlas y unirlas en una sola rama QA (#83 ya intenta hacerlo). |
| Juegos nuevos | #102 SEIS, #101 NOMENOCONESO, #86, #85, #57, #52 | #102 y #101 en verde; el resto con fallos o antiguos | Pendiente de prioridad del propietario: no se tocan sin indicación. |
| Intros y presentación | #99, #51, #55 | #99 en verde | Revisar junto con las propuestas visuales. |
| Mantenimiento y documentación | #73, #74, #97, #64 | Mixto | Revisión de la IA; sin prueba física. |

## Historial de sesiones

| Fecha | Bloques probados | Resultado | Seguimiento |
| --- | --- | --- | --- |
| — | — | — | — |
