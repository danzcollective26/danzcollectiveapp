# DANZ Collective — revisión general y registro de pendientes

**Actualización:** 16 de noviembre de 2026, Europe/Madrid.
**Propósito:** mantener en un lugar las peticiones del propietario, las entregas
comprobadas, lo pendiente y lo aplazado. Este es el registro general vigente;
las especificaciones antiguas siguen siendo referencias históricas.

## 1. Primero: trabajo de Arena con Gemini

- [Memoria completa de Arena DANZ](https://chatgpt.com/library?file_id=libfile_453f366222a081918786ed22444eea9d&account_id=personal).
- [Kit de Arena con código, recursos y pruebas](https://chatgpt.com/library?file_id=libfile_00b6adffda688191b9f5cb66a86485ce&account_id=personal).
- Subir el ZIP a Gemini y usar el mensaje de inicio incluido en la memoria.
- Cuando vuelva el resultado, revisar el ZIP y adaptar únicamente Arena en una
  rama; conservar los cambios posteriores de Jack, Groove, cuenta, radio y app.
- El kit es la instantánea de Arena de `14cc38d` (PR 27), no una copia completa
  de la app ni una entrega de Gemini ya integrada.

## 2. Cómo leer los estados

| Estado | Significado |
| --- | --- |
| Publicado | Hay entrega incorporada a la app; se indica evidencia. No equivale a prueba física de todos los dispositivos. |
| Parcial | Existe una base, pero faltan requisitos concretos enumerados. |
| Pendiente | Trabajo acordado o conservado en la hoja de ruta sin implementación completa. |
| Por comprobar | Hay código o constancia histórica; falta confirmar el funcionamiento actual concreto. |
| Aplazado | Decisión explícita de no dedicarle trabajo ahora. |
| Externo | El propietario puede desarrollarlo en otra IA; la integración aquí sigue pendiente. |

P0 = incidencia o fiabilidad prioritaria; P1 = siguiente desarrollo; P2 = fase
posterior. Una prioridad orienta el orden, no promete una fecha.

## 3. Prioridad inmediata y siguiente trabajo

Solicitud posterior del 16/11: **feature/premium-feel**, con commits separados
y PR. PF01: transiciones/haptics/esqueletos; PF02: carga progresiva, miniaturas
y favoritas; PF03: Yeppo menos intrusivo y celebración de sellos confirmados.
Implementación y validación en revisión, sin presentarla como publicada en main.
Detalle: `PREMIUM_FEEL_2026-11-16.md`. Scratch continúa conservado en PR 47,
con CI 239 correcto, separado de esta rama.

| ID | Petición | Estado comprobado | Siguiente acción / cierre |
| --- | --- | --- | --- |
| R01 | Entregar primero la memoria y kit para Gemini | Entregado; archivos existentes comprobados | Enlaces reenviados al inicio de la respuesta; esperar el ZIP de retorno para integrarlo. |
| R02 | Revisar intensivamente lo hablado para no perder tareas | Revisión completada; seguimiento permanente | Conversaciones, traspasos, código y publicaciones contrastados; mantener este registro y sus estados. |
| S01 | Quitar los recuadros extraños alrededor de Snake y rostros | Publicado y verificado, PR 29 | Retirados borde/fondo de cabeza, aro y animación heredada de sombra rectangular; comprobados recogida, giro y móvil. |
| G01 | Continuar mejoras de Jack y Groove | Parcial; primera entrega publicada | Cerrar S01; conservar optimización y especiales. Completar pendientes específicos G02–G07, sin afirmar que todo está terminado. |
| A01 | Arena con estética propia y duelo 1vs1 | Beta local publicada; mejora gráfica externa preparada | Gemini continúa el módulo; revisar arte, mapas y controles antes de integrarlo. |
| J09 | Persecución, dentro de DANZ Collecta | Beta local implementada y validada en CI 180; publicado y verificado, PR 30 | Captura/cambio de roles, obstáculos, sprint y dos mandos enfrentados. Mantener el arte de personajes beta separado del acabado definitivo. |
| J10 | DANZPORTER (antes DANZ Kart Mini) | Carrera local, conducción y cámaras publicadas, PR 35–41 | Tres modos, dos circuitos, piezas, daños, boxes, vista Rally y primera persona. CI 225: 246 internas, 552 de navegador y 16 offline correctas. GPU y móvil físico en T01; online y contenidos adicionales separados. |
| PF01 | Sensación de app instalada, galería y Yeppo | Implementado en rama, no publicado | Ver sección 23. Falta prueba en teléfono físico. No cierra M02, M03, M08 ni M10. |

## 4. Lo ya publicado que debe conservarse

| Área | Base comprobada | Evidencia principal |
| --- | --- | --- |
| Compartir la app | PWA en `https://danzcollectiveapp.vercel.app`; prueba en `/test` | Proyecto Vercel `danzcollectiveapp`, producción READY al iniciar esta revisión. |
| Biblioteca ARCADANZ | Jack, Groove y Collecta; Arena y Persecución se eligen dentro de Collecta | PR 26 y PR 30; apertura inmersiva, retorno a modos y biblioteca, `/test` y enlaces directos. |
| Portadas | Jack y Groove conservan las exactas aprobadas; Collecta incorpora «Día de cobro» | PR 26 y PR 30; imágenes completas y copias móviles optimizadas. No regenerarlas ni intercambiar protagonistas. |
| Snake / Jack | Clásico, 19×19, 12 recorridos, giro inmediato, cola de giros, mando opcional, pausa y flor; 10 hojas de 3 expresiones | `src/snake.ts`, `src/arcade/SnakeCells.tsx`, `src/content/collective.json`, pruebas de Snake. |
| Competición de Snake | Tickets, repetición de movimientos validada en servidor y ranking; correo e Instagram verificados | `useSnakeCompetition.ts`, migraciones y `ARCADANZ_COMPETICION_2026-11-12.md`. El replay no impide por sí solo todos los bots. |
| Groove | Vinyl Cut, Scratch Session y modo experimental Destrucción; Combo Disc ×2 y Split Disc añadidos | PR 28; motores separados. Puntuación local de Groove, sin premios competitivos integrados. |
| Yeppo | Guía local, buzón privado, preferencias, tres paseos, contacto con tarjetas y cierre fijo de 44 px | PR 24–26; `src/yeppo/`. No es IA generativa ni personaje 3D. |
| Instagram oficial | Enlace de vinculación corregido a **@danz.collective** | PR 28; perfiles individuales de artistas conservados. |
| Arena | Duelo local 1vs1, discos, cajas, cadenas, mejoras y rondas; acceso biblioteca y `/test` | PR 27. No tiene todavía salas online ni rival IA. |
| Galería | Borradores persistentes, publicación por tandas, álbum de publicadas, visor y descarga del original | `src/admin/GalleryAdmin.tsx`, `src/cloud/PrivateGallery.tsx`; incidencias Android resueltas según confirmación del propietario. |
| Radio | Interfaz general activable, minimizable, lista y aviso de tema; seis temas configurados | `src/music/`; la disponibilidad real de cada audio requiere comprobación aparte. |
| DANZFLOR | Catálogo de lectura con variantes/tallas y enlaces externos; respaldo local e imágenes sin marcos | `src/shop/`, `docs/DANZFLOR_CATALOGO.md`. Sigue opción C. |
| Administración | Base autenticada con MFA, eventos/códigos, lotes y buzones | `src/admin/`; no equivale a delegación completa o bandeja única de moderación. |

**Punto de referencia comprobado:** `main` estaba en
`2a8b6fdf33de2019bbeb4ce749cf09d9e9bf92eb` (PR 28). Esa entrega registró
191 pruebas internas, 462 escenarios de navegador y 12 offline. Son resultados
de esa versión, no pruebas nuevas de esta revisión.

## 5. Las diez mejoras aceptadas, con lo que falta

| ID | Mejora | Estado real y siguiente paso |
| --- | --- | --- |
| M01 | Acceso Google/Apple/correo y recuperación | Parcial. Google/correo existen; Apple y matriz Android/iPhone, navegadores integrados y recuperación requieren cierre. Comprobar alta nueva y 200 altas concentradas en ensayo; no confundirlo con el acceso de una cuenta existente. |
| M02 | Fotos rápidas en red móvil | Parcial. Hay carga diferida/paginación; las miniaturas independientes, tiempos/datos de álbum grande y una tanda real grande siguen pendientes. No reducir originales silenciosamente. |
| M03 | Buscador, filtros y favoritas | Pendiente de completar. Mantener filtros por evento/fecha y búsqueda sin ampliar permisos; favoritos y búsqueda unificada no constan completos. |
| M04 | Pases y pasaporte fiables | Parcial. Hay pase local y canje; recuperación por correo/entre navegadores y resiliencia avanzada siguen pendientes. El trabajo nuevo en QR se mantiene aparcado. |
| M05 | DANZPOINTS claros y auditables | Parcial. Saldo, reservas y evidencias existen; faltan reglas posteriores al piloto, catálogo de premios, existencias, canje y cola durable de resultados. |
| M06 | Arcade más visual, accesible y fluido | Parcial. PR 34 añade materiales a Jack, rig de Groove y suelo/personajes de Collecta. Base, portadas aprobadas y marcos compactos conservados. Medir en móviles físicos. |
| M07 | Armas diferentes y Groove menos repetitivo | Parcial. Tres armas de corte y ocho del modo Destrucción son ámbitos distintos. Revisar equilibrio, feedback y variedad; faltan música/BPM reales y competición. Trazo Club y efectos suaves locales incorporados en el bloque de PR 30. |
| M08 | Yeppo vivo y poco intrusivo | Parcial. Tres paseos y contacto real publicados; conservar identidad, opt-in y movimiento reducido. IA generativa/3D siguen siendo fases distintas. |
| M09 | Administración más ágil | Parcial. Hay administración y buzones; falta bandeja unificada con prioridades, moderación de fotos y seguimiento trazable. |
| M10 | PWA sólida | Parcial. Instalación y shell offline con pruebas; validar Android/iPhone físicos, recuperación, accesibilidad, observabilidad y procedimiento de rollback. |

## 6. Juegos: pendientes concretos

### Jack

| ID | Pendiente | Prioridad / dependencia |
| --- | --- | --- |
| S01 | Integración visual sin marcos, conservando el cable continuo y caras atenuadas | Completado y publicado en PR 29; CI y navegador conectado correctos. |
| S02 | Ampliar el reparto hacia unas 30 personas | P2; hay 10 hojas de 3 expresiones, no 30 personas. Material autorizado e identificación pendientes. |
| S03 | Tres vidas por nivel y desbloqueos persistentes de Laberinto | Pendiente histórico; diseñar versión de práctica sin alterar silenciosamente la competición validada. |
| S04 | Infinite y Power como modos independientes | Diferibles; el último laberinto infinito actual no equivale a todos los conceptos históricos. Classic sigue sin poderes. |
| S05 | Tutorial inicial breve e interactivo | Pendiente; no contar una frase de controles como tutorial jugable completo. |
| S06 | Resultado competitivo recuperable tras cerrar/recargar | Pendiente; el reintento en memoria no es una cola durable. |

### Groove Ninja

| ID | Pendiente | Estado / siguiente acción |
| --- | --- | --- |
| G02 | Oleadas según BPM aproximado del tema real | Publicado PR 46: reloj del audio, oleadas y Scratch a 127 BPM aproximados. CI 235: 267 internas, 582 navegador y 16 offline correctos. Acceso privado y revisión pública comprobados. |
| G03 | Funky Fiesta y WTHIMH para Groove | Publicado PR 46: ambos MP3 privados, sesión comprobada y enlaces de 120 s; acceso público rechazado. CI y revisión pública correctos; no hay archivos de audio en GitHub. |
| G04 | Scratch con desafío rítmico entretenido tipo Guitar Hero | Parcial; mejora implementada en rama `feature/groove-rhythm-g04-g07`, no publicada (30/11/2026). Pista de notas en movimiento hacia una línea fija con 3 pulsos de anticipación, aviso «DESPUÉS: …» y juicio PRONTO/TARDE por gesto; puntuación por frase sin cambios. 294 pruebas internas, 84 de navegador de Groove/biblioteca y capturas a 375×812, 320×568 y 844×390 correctas; 8 pruebas de `groove-music.spec.ts` fallan igual en `main` en este PC (reproducción de MP3). Falta prueba táctil en móvil físico, aprobación del propietario y beatmap ligado a la canción real. |
| G05 | Cortes dirigidos arriba/abajo y secuencias | Publicado y verificado PR 43 (2ac95f3c): cuatro sentidos reales, secuencias numeradas de dos/tres vinilos y +300 al completarlas. CI 230: 253 internas, 564 navegador y 16 offline correctas; capturas y apertura pública revisadas. T01 conserva pruebas físicas. |
| G06 | Estilos de corte desbloqueables localmente | Trazo Club a los 20 cortes y preferencias persistentes implementados y comprobados. No modifica alcance, puntuación, vidas ni duración. Publicado y verificado, PR 30. |
| G07 | Variación de cabina, armas y multicortes | Parcial. Cabina detallada, feedback, efectos suaves y cosméticos comprobados; música/BPM real y evaluación de diversión a lo largo de una sesión siguen pendientes. Scratch (rama `feature/groove-rhythm-g04-g07`, no publicada): tres frases nuevas solo en la fase final (CHIRP RUN, SÍNCOPA, FLARE CORTO; 4–6 gestos, entradas a contratiempo) y ciclo sin repeticiones seguidas. Falta valorar la diversión en una sesión real en móvil. |
| G08 | Ranking/competición online de Groove | Pendiente; no usar puntuación local como resultado verificado ni conceder DANZPOINTS desde el cliente. |

### Catálogo y trabajo externo

| ID | Juego / encargo | Estado |
| --- | --- | --- |
| A01 | Arena DANZ inspirado en Bomberman | Beta local publicada; memoria/kit entregados; pulido gráfico y siguientes mapas por integrar al recibir Gemini. |
| A02 | Arena online desde dos móviles | Pendiente: salas, autoridad, tick, latencia, reconexión y resultados validados. No implementar una simulación de online. |
| J09 | Persecución de DANZ Collecta | Beta local implementada: un minuto, capturas/cambio de papeles, obstáculos y sprint. CI de juego, multitoque, orientación y offline correctos; publicado y verificado, PR 30. |
| J10 | DANZ Kart Mini | Beta local publicada PR 34; acabado 3D publicado PR 35. Tres modos, dos circuitos. Validación WebGL/móvil en T01/T04; objetos, atajos y online posteriores. |
| DC02 | DANZ CLASH F0 (lucha 1 vs 1 del estudio) | Implementado en la rama `feature/danz-clash-f0` (PR borrador), no publicado ni aprobado. Motor determinista a 60 Hz con datos de fotograma, bloqueo alto/bajo, agarres, proyectil, armadura, invulnerabilidad, HYPE, AL BEAT (120 BPM, solo HYPE, sin daño extra) y DROP; CPU fácil/normal/difícil que solo ve el estado visible con retardo; entrenamiento con cajas de golpe; duelo local en un móvil (una mitad por jugador, flechas o joystick por jugador); metrónomo sintetizado, sin música protegida. Personajes provisionales (Chicharro y Roncero como siluetas con iniciales, sin parecido). Pruebas: 16 unitarias del motor, 3 e2e ×3 dispositivos, auditoría emulada Pixel 7 (`scripts/audit-clash-mobile.mjs`). Sin prueba en móvil físico. Siguiente: prueba del propietario en `/test` → F1 con fotos y permiso de cada persona (DC01). |
| TK01 | TEKNO K.O. (nuevo nombre de DANZ CLASH): plantilla de 12 personas reales del estudio | Definidos los 12 luchadores el 06/12 (puesto, estilo, aspecto, 2 especiales, defensa, DROP, frases y colores) en `docs/TEKNO_KO_PERSONAJES.md`. Permiso de todas las personas; sin cigarrillos; fotos fuera del repositorio. No implementado. | 07/12: los 12 diseños 3D aprobados; el esqueleto común está en `tekno-ko/scripts/tk_rig.py`. Juego renombrado en el código: textos visibles «TEKNO K.O.», nueva ruta `juego=tekno-ko` y la antigua `danz-clash` conservada; build, 348 pruebas unitarias y 9 Playwright correctos, sin probar en móvil. Portada: 3 retratos arcade de prueba; faltan 9 porque se agotó la cuota anónima de Hugging Face (el propietario pondrá su `HF_TOKEN`). Siguiente: retratos, fondo y montaje de la portada; después las animaciones y los sprites. |
| E01 | Idle Studio | Externo/concepto aprobado; sigue «Próximamente». Puestos de música, moda, vídeo/diseño e impresión 3D, niveles y mejoras. Recibir proyecto de la otra IA antes de duplicarlo. El vídeo del estudio ya fue recibido como referencia privada. |
| E02 | Plataformas desarrollado en Grok | Externo. Recibir ZIP completo; adaptación mínima, conservando arte, motor, niveles, física, controles, audio y progreso. |
| E03 | DANZ Rush Party | Concepto histórico pendiente: exploración cenital tipo GTA 2D + pruebas tipo Mario Party. No descartarlo ni confundirlo con Arena. |
| J01–J08 | Pinball, Break the Beat, Yeppo Invaders, Flor Blocks, Pong Collective, Backstage Maze, DANZ Dominó y Memoria de la Crew | Ideas conservadas; sin prototipo incorporado. Orden posterior a los tres juegos priorizados. Pong admite duelo local; Dominó/Memoria pueden ser por turnos. |

## 7. App, fotos, cuenta y comunidad

| ID | Trabajo por cerrar | Estado / condición de cierre |
| --- | --- | --- |
| F01 | Moderación y solicitudes de retirada | Pendiente completo: motivo, identidad del solicitante, prioridad normal/sensible, ocultación preventiva, revisión y notificación privada al administrador. Tablas/cuarentena no equivalen al flujo. |
| F02 | «Aquí salgo yo», etiquetas y privacidad | Pendiente: aprobación y controles independientes de Instagram, etiquetas, visibilidad y búsqueda. |
| F03 | Likes, comentarios e interacción de álbum | Pendiente como ampliación; moderación y permisos antes de publicación. |
| F04 | Subida grande y reanudación | Parcial: lotes/reintento por archivo; comprobar 600 JPG, interrupción y reselección. No prometer carga continua en segundo plano. |
| F05 | Recuperación de galerías locales | Pendiente de restauración completa probada. Git conserva código; no los Blob de IndexedDB ni toda la fototeca de Storage. |
| F06 | Guardado Android e Instagram Stories | Guardado/descarga confirmados por usuario. No reabrir el error de 0 bytes como actual. Verificar específicamente ruta de Stories, versión y Meta App ID antes de afirmar que la vía directa concreta está operativa. |
| F07 | iPhone | Pendiente de prueba física de instalación, guardado/compartir, sesión y offline. No hay equivalente nativo iOS incorporado. |
| C01 | Acceso y correo para asistentes | Parcial; confirmar configuración y entregabilidad actuales sin leer secretos ni enviar cientos de correos de prueba. |
| C02 | Apple | Pendiente de configuración de proveedor/titular y prueba de alta; no mostrarlo como activo si no lo está. |
| C03 | Pases recuperables y enviados por email | Parcial/pendiente. El pase anónimo local depende del navegador; falta la recuperación completa acordada. QR artísticos no son requisito de este cierre. |
| C04 | Privacidad y perfil editable | Parcial. Nombre/alias e Instagram existen; completar foto y controles independientes de búsqueda, etiquetas y visibilidad. |
| AD01 | Delegación administrativa por funciones | Parcial: comprobación de permisos existe; falta gestión completa de asignaciones desde UI y su auditoría. |
| AD02 | Recuperación MFA y operaciones críticas | MFA existe; falta procedimiento y UI de recuperación/retirada de factores verificados. |
| AD03 | Bandeja única | Buzones de Yeppo/ideas existen; unir incidencias, contenido sensible, prioridad, estados y seguimiento. |
| CO01 | Equipo sin duplicar DJs | Aplazado a material. Recuperar `work/equipo-pendiente-2026-11-12`; faltan nombres/perfiles de otros cinco integrantes. Reutilizar identidad de DJs entre secciones. |
| CO02 | Identidad visual definitiva | Material pendiente: tipografía/paleta oficiales. Mantener BN/acento flexible y logos aprobados; evitar marcos de colores en artistas. |
| CO03 | Enlace para el colectivo | Entregado: URL pública actual. Revisión mediante cuenta normal; no conceder administración para probar. |

## 8. Música y DANZFLOR

| ID | Requisito | Estado / siguiente acción |
| --- | --- | --- |
| MU01 | Hilo general con activar/desactivar y ventana discreta | Interfaz implementada. En esta revisión se inició Sashi Mixed en producción, con tiempo avanzando y sin error de audio; Just a Feeling cargó metadatos. Verificar individualmente los seis temas completos y qué temas faltan; no contar un título como reproducción acreditada. |
| MU02 | Temas asignados al hilo general | Sashi Mixed, Bacalaik, Rush Ön Me, Promiscuous, Caramelo y Just a Feeling figuran en `playlist.ts`. Funky Fiesta fue pedido también para el hilo general y no figura en esa lista: pendiente explícito. |
| MU03 | Música de Groove | Funky Fiesta y WTHIMH asignados al juego. Groove conserva acompañamiento sintetizado; conexión real pendiente (G02/G03). |
| MU04 | Información tema/DJ en directo y reconocimiento | Futuro. Metadatos autorizados de radio no equivalen a Shazam. |
| MU05 | Reconstrucción de canción por capas | Aplazada hasta recibir stems; un WAV completo no son pistas separadas. |
| SH01 | Catálogo DANZFLOR recortado y sincronizado | Base de lectura incorporada. Verificar PNG/alpha por recurso: CSS no elimina un fondo de la fotografía. |
| SH02 | Gestión Shopify y puntos por compra | Pendiente. Storefront de lectura no conecta pedidos/clientes ni resuelve el acceso del titular mediante passkey. Mantener registro manual de compras mientras tanto. |
| SH03 | Comprar dentro de la app | Preparación futura bajo opción C; no añadir checkout, pagos o suscripciones como parte de esta revisión. |
| SH04 | Lista de deseos, tallas y avisos de drops | Propuesta conservada N09; pendiente. |

## 9. Puntos, premios y fases posteriores

| ID | Petición | Estado / regla que debe conservarse |
| --- | --- | --- |
| P01 | Calibración de premios de Snake | Base actual: podio semanal Clásico 50/25/10; máximo 3 semanas premiadas seguidas y 20 al año. Máximo anual de primeros 1.000, equivalente al sello de asistencia piloto. No volver a la propuesta de 200 puntos. |
| P02 | Asistencia, compras y DANZERS | Piloto 13/11/2026: asistencia 1.000; ropa 5/euro, máximo 600/evento. Faltan reglas posteriores, clases/actividades/DJs/colaboradores; no extrapolar automáticamente. |
| P03 | Premios y canje | Pendiente: niveles, catálogo, existencias, caducidad y canje QR/código individual. Familias: entradas, ropa, barra, VIP, digital y colaboradores. Nuevos QR aplazados. |
| P04 | Verificación de Instagram | Implementada con revisión manual y correo DANZ confirmado; no es OAuth Meta. Puntos reservados hasta verificar. Evitar cuello de botella al escalar. |
| P05 | Moneda visible, ahorro y gasto | Moneda y monedero publicados PR 34 sobre saldo disponible/reservado existente. Vista anónima comprobada. Pendientes catálogo/precios/canje real (P03) e historial transaccional; sin operaciones o saldo ficticios. |
| N01 | Yeppo con IA generativa real | Propuesta/fase posterior. Hoy guía local; falta backend, permisos mínimos, límites y evaluación de una opción gratuita útil. No activar costes por defecto. |
| N02 | Mi DANZ | Propuesta: historial privado de fiestas, sellos, favoritas y logros. Pendiente. |
| N03 | Misiones colectivas | Propuesta. Los retos locales de Yeppo no son misiones validadas ni conceden premios. |
| N04 | DANZ Radar | Propuesta de agenda unificada y recordatorios de fiestas/DJs/colaboradores; no confundir un archivo calendario con agenda completa. |
| N05 | Muro de la fiesta | Propuesta, moderación y privacidad pendientes. |
| N06 | Recompensas sorpresa por evento | Propuesta; condicionada a reglas, existencias y canje seguro. |
| N07 | Mi equipo y retos amistosos | Propuesta posterior, consentimiento y resultados validados. |
| N08 | DANZ Radio Live | Propuesta posterior; MU04. |
| N09 | Wishlist y avisos de drops | Propuesta posterior; SH04. |
| N10 | Aftermovie interactivo | Propuesta posterior con materiales finales autorizados; relacionado con Moments. |
| EV01 | Notificaciones por categorías | Pendiente: galerías, eventos, descuentos y juegos, con preferencias independientes. |
| EV02 | Concursos, sorteos y torneos de evento | Pendiente de reglas y operación; no presentar el ranking semanal como todos estos formatos. |
| MO01 | DANZ Moments Studio | Aplazado tras el prototipo principal: detección de temas, sincronización multicámara, selección/revisión y edición híbrida. Originales, cámaras, borradores y editor solo para administración/colaboradores autorizados; asistentes solo finales publicados según permisos del evento. |
| T01 | Pruebas Android/iPhone reales | Pendientes FPS, batería, comodidad multitoque, orientación y audio. Emulación de tamaños no sustituye dispositivo físico. |
| T02 | Complementos/documentación | Context7 antes de juegos/Yeppo; consultar conexiones pertinentes, herramientas gratuitas primero. Una conexión autenticada no demuestra que todas sus funciones o diseños estén disponibles. |
| T03 | Auditoría y `/test` | Mantener ruta accesible, controles táctiles, reduced-motion, pausa y lista de mejoras aplicadas/propuestas en cada entrega importante. |
| T04 | Recuperar la ejecución de pruebas de navegador y offline | Cerrado el 16/11: CI 224 y 225 ejecutan y pasan sus cuatro jobs. CI 225: 246 pruebas internas, 184 escenarios en cada uno de escritorio/tableta/móvil y 16 offline, sin reintentos fallidos. Chromium local sigue sin poder crear socket; se usa CI y navegador conectado. La GPU y el teléfono físico pertenecen a T01. No se cambian costes ni protecciones. |

## 10. Lo expresamente aplazado

- **Nuevos QR artísticos:** conservar `future/qr-art-hugging-face`; no activarlos,
  investigar generación nueva ni desplazar Arcade por ellos hasta que el usuario
  los necesite. No confundir esta decisión con borrar los pases ya existentes.
- **Stems/canciones por capas:** esperar material apropiado.
- **Equipo:** esperar nombres/perfiles, conservando la rama existente.
- **Online y 3D:** fases separadas; evaluar Phaser/Kaplay para juegos nuevos y
  Three.js/React Three Fiber para un eventual Yeppo 3D. No migrar lo que funciona
  por cambiar de librería.
- **Compras dentro de DANZ:** sigue catálogo opción C, sin costes nuevos activados.

## 11. Contradicciones y huecos detectados en esta revisión

1. El documento de 30 ideas aún decía que faltaba integrar portadas: corregido;
   ya están en PR 26.
2. Ese documento llamaba Pilla-Pilla a tocar apariciones: corregido para respetar
   la petición posterior de persecución y cambio de papeles.
3. Documentación del 12/11 llama a Snake de seis laberintos o sin competición;
   el código actual tiene doce y competición. No usar esas frases como estado actual.
4. El informe antiguo decía que la radio no existía; ahora hay interfaz y seis
   pistas configuradas. Sigue pendiente comprobar los bytes de audio y temas ausentes.
5. El requisito de BPM real y cosméticos de Groove seguía pendiente después de
   Combo/Split. Queda visible con IDs propios.
6. Los tres nuevos juegos aprobados no sustituyen ni completan Idle Studio,
   plataformas de Grok o Rush Party históricos.
7. Hay un fallo visual nuevo tras una entrega con tests en verde. Se añade una
   comprobación específica de transparencia, bordes y animación; una cifra global
   de tests no demuestra por sí sola que el diseño guste o esté bien integrado.
8. Recuperar un error Android antiguo como pendiente ignoraría la confirmación
   del propietario. Se separa de las comprobaciones concretas aún no acreditadas.

## 12. Evidencia de la revisión inicial y mantenimiento

Fuentes revisadas: conversaciones disponibles hasta la petición actual;
traspasos del 9/11, informe para Grok del 12/11 (música y limitaciones), memoria
de Arena del 15/11; `AGENTS.md`, las dos hojas de ruta, documentación de fotos,
cuentas, tienda, competición, Idle y administración; componentes y pruebas actuales;
GitHub PR 26–28 y estado de Vercel.

La revisión no afirma haber leído chats no recuperados, inspeccionado credenciales,
validado proveedores externos con usuarios reales o medido un teléfono físico.
Las funciones sin evidencia suficiente se conservan como parciales/por comprobar.

Para continuar: leer este registro, seleccionar el primer pendiente ejecutable,
anotar nuevas peticiones, actualizar su estado con evidencia y conservar lo
aplazado. Los datos/materiales que falten bloquean únicamente su tarea.

### Cierre de esta entrega

- Memoria y kit de Gemini entregados y comprobados.
- Corrección S01 publicada en `2a5483f8169da78a54825488139279aa362513b5` (PR 29).
  Vercel confirmó producción READY (`dpl_5zXEq6h7PxdKeGjRJe7JHbR8owXU`) y el
  navegador conectado verificó el resultado en la URL pública de `/test`.
- CI 176 sobre el código `9bac7bad`: build, 191 pruebas internas, 465 de navegador
  (155 por tamaño) y 12 offline correctas: 668 comprobaciones. Build local y
  19 pruebas de reglas de Snake también correctos. No son mediciones físicas.
- Registro general creado y reglas de seguimiento añadidas a `AGENTS.md`.
- Radio: comprobado inicio de Sashi Mixed con tiempo avanzando y sin error de
  audio; Just a Feeling cargó metadatos. No se da por escuchados todos los temas.
- Auditoría: `AUDITORIA_SNAKE_Y_CONTINUIDAD_2026-11-15.md`.
- Próximo bloque de desarrollo: Yeppo Pilla-Pilla local, sin duplicar el trabajo
  de Arena que el propietario continúe en Gemini; Groove mantiene G02–G08 visibles.


## 13. Peticiones posteriores — Collecta, controles y Groove

Esta sección prevalece sobre las filas históricas cuando cambia la estructura
de juegos. La portada fue mostrada y el propietario pidió «Implémentala».

| ID | Petición / decisión | Estado actual | Prioridad / siguiente paso |
| --- | --- | --- | --- |
| DC01 | Una entrada DANZ Collecta con Arena y Persecución (antes Pilla-Pilla independiente) | Publicado y verificado, PR 30 | Cerrado: biblioteca, modos, retorno y enlaces directos comprobados. |
| DC02 | Portada «Día de cobro» con la cara y el humor de seguridad/facturas | Aprobada y publicada en biblioteca, modos y `/test`; móvil 600×800, 200.798 bytes | Cerrado: encuadre completo y entrega online/offline comprobados. |
| DC03 | Arena contra la máquina | Beta local publicada y revisada, PR 32 | Último turno: rival real con rutas, previsión de cadenas y escape. Regresión completa recuperada en CI 224/225; teclado con joystick comprobado en público. T01 conserva la prueba física. |
| DC04 | Lore y protagonista dentro de Collecta | Lore PR 31 y primer sprite humano ilustrado PR 34 publicados | Encargado y Yeppo con dos poses. Conservar portada exacta; fidelidad de retrato y arte definitivo siguen parciales. |
| A03 | Mandos de 1vs1 en extremos opuestos desde el punto de vista de cada persona | Publicado y verificado en Arena y Persecución | Cerrado en emulación y navegador; rotación, multitoque y pausa correctos. T01 conserva la prueba física. |
| J09 | Pilla-Pilla como Persecución de Collecta | Beta local publicada y verificada: 60 s, obstáculos, captura/cambio de roles y sprint | Cerrado: navegador/Canvas 2D, pausa, salida y offline comprobados. |
| G06 | Cosméticos locales de Groove sin ventaja competitiva | Trazo Club a los 20 cortes y preferencias persistentes publicados y verificados | Cerrado: desbloqueo jugando, persistencia y foco comprobados en CI. |
| G07 | Gráficos, opciones y funcionamiento de Groove con las herramientas nuevas | Cabina detallada y ajuste de efectos suaves publicados y verificados | Auditoría y regresiones de corte/armas/tiempo completas. G02/G03/G08 siguen pendientes. |

Verificación local actual: 205 pruebas internas correctas. El resultado previo de
668 comprobaciones pertenece a la entrega de Snake; no acredita este código.
Auditoría y evidencia de publicación: `AUDITORIA_COLLECTA_Y_GROOVE_2026-11-15.md`.


### Cierre de Collecta y Groove — PR 30

- Portada aprobada «Día de cobro» publicada. Una entrada Collecta reúne Arena
  y Persecución; sus mandos siguen el punto de vista de personas enfrentadas.
- Persecución local publicado y probado: 60 s, obstáculos, captura/cambio de
  papeles, sprint, pausa, salida y uso sin conexión. J09 deja de ser pendiente
  de prototipo; DC04 conserva el acabado de personajes/lore como trabajo distinto.
- Groove: cabina detallada, efectos suaves y Trazo Club persistente publicados;
  G06 completado para la versión local. Música/BPM y ranking mantienen su estado.
- CI 181, código `33ac292e`: 205 pruebas internas + 486 de navegador + 14 offline
  = **705 comprobaciones correctas sin reintentos**, además de build.
- Integración main: `ae4c838db05a27e1adae4ff07c0c896c09e37051`, PR 30.
  Vercel producción READY: `dpl_DXk5CgXTHEM4nNqFyXTbjyLgoZTY`.
- Navegador conectado: portada completa visible, partida de Persecución iniciada,
  P1 movido, pausa y retorno a modos correctos en la URL pública.
- Auditoría: `AUDITORIA_COLLECTA_Y_GROOVE_2026-11-15.md`. Los cambios de cierre
  posteriores solo actualizan documentación, sin cambiar el ejecutable validado.
- Siguiente tarea de Collecta: **DC03, Arena contra la máquina**. Online sigue
  pendiente. Se conservan todos los demás bloques, QR aplazados y entregas externas.


## 14. Lore de Collecta y joystick — nueva prioridad del propietario

El propietario solicita más personalidad alrededor del lore del último juego y
sus modos, y controles estilo joystick. Esto pasa a ser el bloque activo antes
de continuar DC03; el rival contra la máquina conserva su lugar en el registro.

| ID | Petición | Estado actual | Siguiente acción |
| --- | --- | --- | --- |
| DC05 | Personalizar Collecta y sus modos con el lore de seguridad/cobro | Publicado y revisado manualmente, PR 31 | Cierre de pista y Pasa el marrón: encargado/crew, factura y sello de trámite. Portada conservada y textos compactos comprobados. |
| A04 | Joystick táctil opcional y enfrentado para cada persona | Publicado PR 31; regresión de tres tamaños ejecutada y correcta en CI 224/225 | Dos joysticks, tercer dedo para disco/sprint, pausa, cancelación y rotación comprobados en navegador. Teléfono físico en T01. |
| DC04 | Protagonista humano dentro de las partidas | Parcial, con primer sprite humano ilustrado publicado PR 34 | Encargado original con dos poses; falta acabado definitivo/fidelidad de retrato. No se generan ni sustituyen las portadas aprobadas. |

Conservar las rutas actuales y la portada exacta aprobada. No cambia la física
de colisiones, las rondas, capturas, duración ni puntuación de los motores.
El joystick de Arena elige una dirección de casilla; el de Persecución usa
movimiento libre, diagonal y velocidad proporcional al desplazamiento.
Auditoría: `AUDITORIA_COLLECTA_LORE_JOYSTICK_2026-11-15.md`.


### Cierre de lore y joystick — PR 31

- Publicado en `3fea5cb0740a465c8c738ecdca7b3381a7739080`. Producción Vercel
  READY: `dpl_DB97o26nPtSGXPW6TaXTAgZD69ZD`. Navegador público: lore y elección
  de mandos visibles; Persecución iniciada, P1 movido (110 → 290), pausa y retorno
  correctos. La selección de ambos joysticks queda conservada.
- Build y **211 pruebas internas correctos**. Preview revisado con el juego real
  en Arena 320×568 y 390×844 y Persecución 844×390: movimiento de P1/P2 desde
  lados opuestos, mandos de 96×96, disco/sprint, pausa y vuelta al centro.
  Preferencias conservadas tras recargar. Página repetible: `/test-collecta-layouts.html`.
- **Verificación incompleta:** CI 184/185 termina antes de ejecutar pasos, sin
  logs de jobs. Chromium local no puede crear socket. Los escenarios nuevos
  de dos dedos + acción, cancelación/rotación y offline están escritos pero
  pendientes de ejecución. Las 705 comprobaciones de PR 30 son históricas.
- Auditoría: `AUDITORIA_COLLECTA_LORE_JOYSTICK_2026-11-15.md`. No se afirma
  medición de FPS, batería o dispositivo físico.
- Seguimiento: T04 para CI, T01 para móviles físicos, DC03 para IA rival y DC04
  para personajes humanos. Online, música/BPM, Kart, QR aplazados y retorno de
  Gemini mantienen sus estados.


## 15. Arena contra la máquina — Último turno (DC03, PR 32)

**Publicado y comprobado:** `df97f67643faeea6a04bb467a9d94f36bfb2a70f`.
Vercel producción READY: `dpl_4h9beU62i7z1gogKrgffd2KxiSRt`.

- Tercer modo de Collecta, con un mando P1 derecho, flechas/joystick y teclado.
  El rival de la crew usa la física real: proyecta discos y cadenas, busca
  refugios, rompe flightcases y persigue al encargado. No necesita servicios nuevos.
- Primero en ganar tres rondas, 60 segundos cada una. Mismo daño propio, límites
  de movimiento y capacidad; no se concede puntuación competitiva desde el cliente.
- Build y **219 pruebas internas correctos**. Ocho pruebas nuevas de rival:
  determinismo, pausa, peligro, cadenas, rechazo de discos sin escape, ocho
  semillas y cadencias de 16/33/50 ms y variables. Perfil del host: 200 decisiones,
  media 0,30 ms y p95 1,17 ms. No son medidas de móvil o FPS.
- Revisión manual del juego real en 320×568, 390×844 y 844×390: joystick 96×96
  sin girar, humano y rival se mueven, disco, teclado humano, pausa y siguiente
  ronda. En horizontal se amplió la pista hasta 381×312 con el mando lateral.
- La crew ganó una ronda sin entradas humanas. Volver a Collecta y abrir el 1vs1
  recupera los dos mandos; el modo individual no expone un mando P2.
- Producción: entrada desde Collecta, joystick mueve P1 de 1,1 a 4,1, crew de
  9,7 a 3,7, pausa y retorno/reinicio comprobados. `/test` conserva el acceso.
- **Automatización bloqueada:** CI 189 (`43751292360`) falla antes de ejecutar
  pasos; los cuatro jobs carecen de logs. Escenarios de navegador/offline nuevos
  escritos, pendientes de ejecución. T04 sigue abierto; no se afirma que hayan pasado.
- Auditoría: `AUDITORIA_COLLECTA_SOLO_2026-11-15.md`. La portada aprobada y
  los personajes beta se conservan. DC03 queda cerrado como beta local; DC04
  (sprites humanos), T01 (teléfonos físicos), T04, online, Groove/música/BPM,
  Kart y retorno de Gemini conservan sus estados. QR sigue aplazado.


## 16. Marcos de todos los juegos — A05

Petición: el marco exterior ocupa demasiado. Publicado en PR 33,
`e981c8dc567047ed137056744268d71ee4e17585`. Vercel producción READY:
`dpl_2o4AJoSkBXo6HoB4yaq5XEQ8jNqo`.

- Bordes de 1 px ajustados al tablero real; márgenes inmersivos de 4 px o
  el área segura del dispositivo. Se retiran sombras y rellenos decorativos
  en Jack, Groove (Vinyl, Scratch y Destrucción) y los tres modos de Collecta.
- Se mantienen las proporciones y coordenadas del motor. El fondo sobrante
  queda fuera del borde del tablero; no se estira ni recorta el juego.
- Destrucción también reduce el margen de página en móvil y adapta su título.
  Los controles de dirección conservan 44×44 y los duelos su perspectiva opuesta.
- Build y diff-check correctos. Revisión manual del juego real en 320×568,
  390×844 y 844×390. Persecución inicia, activa sprint y pausa correctamente.
  Producción: inicio/pausa de solo, título de Destrucción y `/test` revisados.
  Auditoría y tamaños: `AUDITORIA_MARCOS_ARCADE_2026-11-15.md`.
- CI 193 termina antes de ejecutar pasos: cuatro jobs sin steps ni logs.
  Automatización de navegador/offline pendiente en T04; no se afirma una prueba
  de teléfono físico, FPS o batería. No se añaden dependencias ni bucles de resize.
- A05 queda cerrado para esta presentación adaptable. El resto de pendientes,
  DC04, T01, T04, música/BPM, online, Kart y retorno de Gemini, conserva su estado.


## 17. Gráficos, DANZ Kart Mini y moneda visible — publicado PR 34

El propietario pide mejorar todos los gráficos y desarrollar ya Kart (M06/J10).
Como inciso, quiere DANZPOINTS como moneda visible, para ahorrar y gastar (P05).

- J10: primera beta local publicada en PR 34, `92564a94`. Crew Race contra tres
  rivales, Contrarreloj con mejor sesión local y duelo con mandos enfrentados;
  dos circuitos, tres vueltas, derrape cargado, impulso, freno y colisiones.
- M06: cable Jack con materiales/conector; cabinas Groove/Destrucción con rig
  y altavoces; suelo iluminado y sprites ilustrados de encargado/Yeppo en
  Collecta. Se conservan portadas exactas, motores existentes y marcos compactos.
- P05: moneda gráfica y monedero implementados sobre el saldo real existente;
  se separa disponible/reservado. Catálogo, precios, historial transaccional y
  canje real quedan pendientes en P03/P05. No inventar saldo ni compras de prueba.
- Build y 227 pruebas internas correctos, ocho nuevas de Kart. Producción READY
  `dpl_G8Bn74WQx1LjqLhbtDUQ2kXWtd5C`; revisión pública de Kart, Collecta, Jack,
  Groove y monedero. El monedero se revisa anónimo, sin iniciar una cuenta ajena.
  La corrección posterior `e84c48f3` ajusta la etiqueta DERRAPE al mando lateral.


## 18. Kart premium — ampliación solicitada el 16/11

Se implementa el acabado 3D de la carrera local tras la petición del
propietario. Three.js, recursos CC0 de asfalto, kart y escenario propios, cámaras,
sonido original, minimapa, ajustes de calidad y podio. Se conserva la física
probada y el modo 2D compatible. Ver `KART_PREMIUM_2026-11-16.md`.
Build y 229 pruebas internas pasan. Auditoría de geometría con render CPU: se
corrigen solapamientos de curvas, parrilla y garaje; agrupación de piezas por
material. WebGL desactivado en el navegador conectado: fallback 2D comprobado,
sin afirmar prueba de la GPU. Publicado en PR 35; T01/T04 abiertos.
La moneda visible P05 y el monedero de PR 34 se conservan; P03/canjes reales e
historial transaccional siguen pendientes. Online y QR mantienen sus estados.

### Cierre PR 35 — 16/11/2026

- Código publicado: `50eb18d7e4f7bae1eeeae0c2392944c3513d0faa`; producción
  READY `dpl_D78kxanrTCTboqnFrpBT2JgdKpL2`, alias público confirmado.
- Build y 229 pruebas internas correctos. CI 201 repite cuatro jobs fallidos sin
  steps ni logs; no se afirma automatización de navegador/offline ejecutada.
- Revisión pública: acceso directo a Kart, salida a pista, livery Petrol, duelo
  en Backstage, mandos enfrentados en 844×390, menú 320×568 con inicio accesible,
  monedero anónimo y actualización normal de la PWA. Preview también comprobó
  pausa sin avance y cambio de gráficos sin perder modo/circuito ni duplicar canvas.
- WebGL desactivado en este navegador: se prueba la vista compatible automática;
  el modelo y trazados 3D se revisan con render CPU separado. GPU, audio escuchado,
  FPS, batería y multitoque de Android/iPhone conservan T01/T04.
- Captura de producción: modo compatible 2D, no presentarla como captura de 3D.
  El render de `docs/audits/kart-premium-geometry-review.webp` es auditoría de
  geometría en Blender/Cycles, con materiales/iluminación aproximados.
- El alcance local incluye tres modos, dos circuitos, derrape/impulso, física,
  bot, mandos opuestos, preferencias, podio y récords. Objetos, atajos, fantasma,
  repetición y online siguen pendientes, sin reabrir la entrega local.
- P05 conserva moneda/monedero; catálogo, precios, canjes e historial siguen
  pendientes. No cambia la política de QR, música, fotos ni retorno de Gemini.

## 19. DANZPORTER — ampliación del propietario, 16/11

El nombre definitivo es **DANZPORTER**, aprobado después de proponer alternativas
con guiños a Taxi Driver, Transporter y el colectivo. El propietario aprueba la
portada generada con su nueva foto: conservar exactamente esa imagen.

| ID | Petición | Estado / siguiente paso |
| --- | --- | --- |
| K01 | Nombre y portada propios de DANZPORTER | Publicados PR 36, e0a3a359. Imagen aprobada integrada, build y preview revisados; producción READY. Rutas antiguas conservadas. |
| K02 | Acelerador/freno y más control | Publicado PR 37, dc5fe5e8: gas manual, freno hasta detenerse, inercia, giro suavizado, auto opcional y teclado. |
| K03 | Daños de los vehículos y boxes | Publicado PR 37, dc5fe5e8: daño por impacto de cierre, degradación, reparación en carril separado y grúa con penalización; visuales 3D/2D. |
| K04 | Personalizar karts y pilotos; piezas con características | Publicado PR 37, dc5fe5e8: tres chasis × seis ruedas, color libre, tres pilotos y estadísticas reales. Disponible para ambos jugadores. Sin gastar DANZPOINTS ni inventar compras. |
| K05 | Personalización del circuito | Publicado PR 37, dc5fe5e8: Muelle DANZ, Último servicio y Crew Paddock; materiales/luces/paleta en 3D y compatible. |
| A06 | Horizontal y mandos mayores donde tenga utilidad real | Publicado PR 37: Kart 112 px; Collecta horizontal 108 px/flechas 48 px/acción 56 px donde cabe; Groove controles 48–52 px y pausa al girar. Jack conserva su geometría cuadrada. |

Las peticiones previas de app, fotos, música, puntos, entregas externas y QR
aplazados mantienen sus estados. T01/T04 siguen pendientes con sus límites.

### Mecánicas de DANZPORTER — validación interna y conectada

Build y 240 pruebas internas pasan. Diez pruebas nuevas cubren pedales, daño,
resistencia, boxes, recuperación, pausas y récords por piezas; se amplía la prueba
de migración de preferencias. Simulación de las 18 combinaciones en dos circuitos:
36/36 carreras completas, tiempos 41,983–51,533 s, 5,483 s de CPU del host.
No son FPS de un móvil ni un resultado competitivo o humano.

La portada aprobada se conserva. PR 37, dc5fe5e8, está publicado; producción
READY dpl_DxeWwfqsggzAE9AxdKcTvWXF9w3r. Revisión preview del juego real en
390×844, 320×568 y 844×390: garaje persistente, piezas independientes en duelo,
gas/freno táctiles y teclado, daño por choque, pausa sin avance, calidad sin
perder estado ni duplicar canvas, entrada/salida de boxes y mandos enfrentados.
Collecta inicia con flechas de 48 px; Groove inicia/pausa con armas de 52 px.

Geometría 3D y boxes revisados por CPU, 498 objetos exportados, iluminación
aproximada. WebGL desactivado en el navegador conectado: no equivale a prueba
GPU, móvil físico, FPS, batería o audio escuchado (T01). CI 207 de PR 37 repite
cuatro jobs sin steps ni logs; navegador/offline automatizados siguen en T04.
Los escenarios escritos no se cuentan como ejecutados. Rotación física y
multitoque simultáneo siguen pendientes.

La comprobación pública detectó el garaje largo detrás de la cabecera en
horizontal. PR 38, 49a55708, limita el panel al espacio real y mantiene scroll
e inicio accesibles. Preview comprobada en escritorio y 320×568: cabecera hasta
y48, panel desde y54 y margen inferior 10 px. Ver
DANZPORTER_CONDUCCION_2026-11-16.md para cierre público final.

### Cierre público de DANZPORTER — PR 36, 37 y 38

- Nombre y portada exacta aprobados integrados; imagen 720×960 cargada en público.
- PR 37: gas, freno, piezas, daño, boxes y ambientes publicados y revisados.
- PR 38: `49a5570816fe06ed48d957d8425806a24de9eda7`, producción READY
  `dpl_21m1nYH7Bto3eNNYpXVeNweVJGJB`. Garaje largo bajo la cabecera comprobado
  en la URL pública; sesión de Contrarreloj con boxes, retorno al 100%, pausa,
  salida y reapertura correctos, sin sumar vueltas por entrar a reparar.
- Último build correcto; 68 archivos del shell y revisión de scroll/áreas útiles.
  Las 240 pruebas internas de mecánica y la batería 36/36 siguen vigentes.
- CI 209 también tiene cuatro jobs fallidos sin pasos ni logs. No se presenta
  navegador/offline automatizado como ejecutado; no se modifica la seguridad,
  facturación ni configuración del proyecto para sortearlo. T01/T04 abiertos.
- K01–K05 y A06 quedan publicados para su alcance local. Permanecen T01/T04,
  contenidos adicionales/online, P03/P05 transaccional, música/BPM, fotos,
  moderación, administración y retorno externo de Gemini con sus estados previos.

## 20. Menús de consola y pantalla completa — nueva petición del 16/11

| ID | Petición | Estado / siguiente acción |
| --- | --- | --- |
| A07 | Menús seleccionables y desplazables como un videojuego clásico | Publicado PR 39, 49f571e5: selección central con flechas, deslizamiento y teclado; páginas de jugar, garaje, circuito, ajustes y ayuda. Identidad DANZ y portadas exactas conservadas. |
| A08 | Todos los juegos a pantalla completa e información más comedida | Publicado PR 39, 49f571e5: sesión inmersiva al abrir, solicitud nativa en gesto, continuidad entre modos, Destrucción adaptable y ayuda secundaria. Preview revisado en tres tamaños; este navegador rechaza fullscreen nativo y mantiene CSS completo. T01 conserva prueba física. |

No se copian logos o recursos de Crash Team Racing: la referencia es la forma de
seleccionar, con arte y nombres propios de DANZ. Las peticiones anteriores y los
límites de T01/T04 se conservan. Evidencia y publicación al cerrar este bloque.

### Nueva dirección gráfica de DANZPORTER

| ID | Petición | Estado / siguiente acción |
| --- | --- | --- |
| K06 | Acabado cercano a la referencia de Rush Rally Origins enviada por el propietario | Publicado PR 41, 11868c04: isométrica diagonal cercana, suelo con textura procedural, vegetación instanciada e iluminación menos plástica. Mundo DANZ y recursos originales; circuito y simulación conservados. Geometría CPU revisada; GPU física pendiente T01. |
| K07 | Opción de primera persona | Publicado y verificado en público PR 41: perspectiva 3D y compatible por software, volante, giro relativo y minimapa. Cambio en pausa sin perder tiempo, piezas ni salud; preferencia conservada, duelo con pista compartida. CI 225 correcta y revisión pública 320×568, 390×844 y 844×390. |

### Validación y regresión de menús

PR 39 publicado, producción READY `dpl_BDqBrYLwLve881Vey1ooTtHDsUfj`. Build
y 242 pruebas internas correctas. Auditoría conectada de 390×844, 320×568 y
844×390: carruseles, swipe, garaje P1/P2, salida, pausa y juegos reales.

CI 215 ya ejecuta pasos y permite observar regresiones: selectores antiguos,
retorno de Destrucción y navegación offline de Kart/solo. PR 40 corrige el
retorno (comprobado en preview) y la lista pública del worker, manteniendo
rechazo de tokens/fotos/callbacks. CI 218: 16/16 offline pasan y móvil ejecuta 178 escenarios (175 correctos;
tres selectores antiguos de Jack, ajustados en f66abe2e). La mecánica del kart
se prueba en 2D compatible, separada del coste de GPU por software del runner.
Ese resultado es histórico. El cierre siguiente recoge la ejecución final.

### Cierre de menús, cámaras y regresión — PR 40/41

- PR 40: `56a065722fe35e664f77cc9e38a33ddfda37d04d`. CI 224 pasa
  build, pruebas internas, 546 escenarios de navegador y 16 offline.
- PR 41: `11868c0400fb10fb05fd8cebe178bd8a65008090`. Producción READY
  `dpl_CHucH5XqQwHZfL2XLTvWdrkFRa7h`, alias público confirmado.
- CI 225: **246 internas, 552 de navegador (184 por tamaño) y 16 offline**,
  todos correctos. Los 31 archivos modificados coinciden por hash con la copia
  local revisada. Las dos pruebas de layout se separan por tamaño y miden antes
  de jugar: antes la crew ganaba durante la medición, a los 4,2 s; el mando
  funcionaba. Se conserva la comprobación del movimiento y tercer dedo reales.
- Navegador público: primera persona, gas/velocidad y un canvas comprobados
  en 320×568 y 844×390; menú, preferencia y duelo revisados en 390×844.
  No hay desborde en los tres tamaños.
  En 320 los cuatro botones miden 44 px. Cambio a pista completa en pausa
  conserva 9.541 ms, `sprint:endurance` y salud 0,796. Duelo fuerza pista
  compartida; volver a carrera recupera la primera persona guardada.
- Mejoras cerradas: retorno de Destrucción al menú Groove, rutas públicas
  offline, menús desplazables, cámaras y revisión automatizada T04. La portada
  exacta aprobada, piezas, daño, boxes y récords se conservan.
- Límites: el navegador conectado usa compatible 2D; no acredita GPU, FPS,
  batería, audio escuchado, pantalla completa nativa ni multitoque físico.
  T01 sigue pendiente. La revisión automática bloqueó la preview privada al
  redirigir a Vercel; se verificó la publicación pública, sin alterar accesos.
- App, música/BPM, fotos, puntos/canjes, moderación y retornos externos
  conservan sus estados. QR continúa aplazado.


## 21. Groove — cortes dirigidos y secuencias (G05), 16/11

Publicado y verificado en PR 43: flechas con sentido arriba/abajo/izquierda/derecha,
vinilos numerados en orden, indicación del siguiente objetivo y bonus local de
300 al cerrar cada secuencia. Dos objetivos primero; tres en el tramo final.
Un gesto incorrecto conserva el vinilo y permite reintentar; si cae una secuencia
pendiente, se retira entera y cuesta una vida, sin objetivos bloqueados.
El hielo no sustituye una secuencia que sigue en vuelo. Pausa conserva el avance.

Teclado: elegir sentido con flechas, después 1–4 del rótulo CUT. El corte con
ratón/tacto acumula pequeños desplazamientos, para responder también a un
trazo lento. Menús, portadas, Scratch, Destrucción y `/test` conservados.
Música/BPM real (G02/G03), evaluación larga G04/G07, competición G08, puntos,
fotos, administración, entregas externas y QR conservan sus estados.

CI 230 del código 6373360: build, 253 internas, 564 escenarios de navegador
(188 por escritorio/tableta/móvil) y 16 offline, todos correctos sin reintentos
fallidos. Capturas 390×844, 320×568 y 844×390 revisadas: sentido/números legibles,
siguiente objetivo diferenciado por forma, sin recorte ni desborde y controles
principales de 44 px. Producción READY dpl_5ycDvToiYvTxBDCUGPuApGFr9f5U,
merge 2ac95f3c214ea0887e5b019449a76e4ec5b1793f, alias público comprobado.

Revisión pública: ayuda actualizada, siete cortes/1.250 puntos/cinco vidas y
primera secuencia ↑/↓ observados; salida correcta a biblioteca desde /test.
Tacto en ambos sentidos, orden, bonus y pausa comprobados con el juego real en
CI. Auditoría y capturas en GROOVE_CORTES_DIRIGIDOS_2026-11-16.md.
Chromium local no puede abrir socket y la preview privada fue bloqueada por la
política del navegador; se verifican CI y publicación pública sin cambiar
accesos. No acredita teléfono físico, FPS, batería ni audio oído.

## 22. Groove — música protegida autorizada, 16/11

El propietario autoriza publicar el código y reproducir Funky Fiesta y WTHIMH
con acceso protegido, sin botón de descarga y sin subir los audios a GitHub.
Se sustituye la propuesta anterior de incluir MP3 en el repositorio público.
No se promete impedir toda extracción o grabación de una reproducción autorizada.

Publicado en PR 46: selector, reloj media, oleadas/Scratch a 127 BPM aproximados,
pausa, cancelación, errores, retorno a Ensayo y récord por tema/modo. El servidor
valida la sesión y firma solo dos archivos fijos durante 120 segundos. Los enlaces
se preparan antes de pulsar JUGAR para conservar el gesto de reproducción móvil.
Ensayo sigue disponible sin cuenta y offline; Funky también se añade a la radio.

Los dos MP3 ya se han subido al bucket privado y se ha comprobado que sus URLs
públicas son rechazadas. Destino contrastado con la configuración de la app
publicada y el proyecto Supabase existente. Sin MP3, originales, tokens o enlaces
firmados en Git, localStorage o precaché. 267 internas y build correctos.
Backend, CI y revisión pública completados; cierre en
GROOVE_MUSICA_PROTEGIDA_2026-11-16.md. T01, G04/G07, G08, puntos, fotos,
administración, entregas externas y QR conservan su estado.


### Cierre de música protegida — PR 46

Publicado: `4b6e0082dc39ea9d05240f9bb60fac3e4f317d0b`. Código probado
`e448d25bf47566cb1767569e16e7088adf195c48`; árbol idéntico al checkout revisado.
Producción READY `dpl_2hyyE5QNx8z96f47ZZaHw5SqcA8G`, alias público verificado.
CI 235 (`43917167919`): **267 internas, 582 de navegador —194 por tamaño— y
16 offline correctos**, sin reintentos fallidos. Los seis escenarios de música
protegen sesión, reproducción, pausa/silencio, Scratch, selección, fallos y radio.
El audio de CI es un fixture original sintetizado, no los masters del propietario.

Backend real: los dos MP3 privados, URLs públicas rechazadas; sesión válida
obtiene respuestas 206 de audio/mpeg. Sin sesión/JWT inválido devuelve 401;
rutas/TTL alterados, 400; otro origen, 403. Cuenta de prueba retirada (0
restantes), acceso de esa cuenta ya borrada rechazado y auxiliar de preparación
cerrado. Ningún audio, token o enlace firmado se incorpora a GitHub.

Revisión pública desde /test: selector Funky/WTHIMH/Ensayo, restricción de sesión
y ensayo sin cuenta comprobados. Partida de ensayo real, fin de sesión y ajustes
funcionan; cambiar tema restaura cinco vidas y 60 s. Controles de 44 px mínimo
y sin desborde horizontal. Se corrige la alineación del carrusel dentro del
panel de ajustes por especificidad CSS; no modifica motor ni acceso.

G02/G03 cerrados para este alcance; G04/G07 conserva beatmap musical editado y
evaluación prolongada de diversión. T01 sigue en teléfonos físicos, audio oído,
GPU/FPS y batería. G08, DANZPOINTS, fotos, administración y retornos externos
conservan su estado; QR continúa aplazado.

## 23. Sensación premium — shell, galería y Yeppo (PF01), 16/11

Implementado en `feature/premium-feel`. No está publicado. Build local
correcto y 258 pruebas internas en verde, incluidas las de transición,
favoritos, gestos y silencio de audio. No hay prueba de teléfono físico,
vibración real, FPS ni audio oído.

- Shell: View Transitions al pulsar una sección, con cambio inmediato si el
  navegador no las soporta, si hay movimiento reducido o si hay partida de
  arcade. El atrás del navegador sigue inmediato para no pisar un pase.
  Vibración corta solo donde existe `navigator.vibrate`. Esqueletos en
  galerías, pasaporte y cargas perezosas. Barra fija, áreas seguras, sin
  rebote de desplazamiento y color de tema oscuro.
- Galería: marco reservado y aparición con desenfoque, visor con
  deslizamiento, pellizco, doble toque y cierre hacia abajo. Favoritas en
  `localStorage` de este navegador. No hay miniaturas de servidor ni
  búsqueda unificada: M02 y M03 siguen parciales.
- Yeppo: el lanzador señala en vez de bailar, las respuestas con destino
  apuntan y el paseo espontáneo es menos frecuente. El paseo pedido a
  propósito se conserva. Sellos, niveles de Jack y favoritas tienen un
  tono muy bajo y partículas, con el interruptor SONIDOS del pie. El
  silencio de Groove sigue siendo el suyo. M08 sigue parcial: no hay IA
  generativa ni Yeppo 3D.

QR artístico no se ha tocado. Portadas aprobadas, sin cambios.
La música protegida de Groove y el carrusel de ajustes publicados en main se conservan.

## 24. DANZPORTER — cabezones y «Crea tu cabezón», 17/11

| ID | Petición | Estado / siguiente acción |
| --- | --- | --- |
| K08 | Cabezones en los karts, con la escala y el bamboleo de un piloto premium | Implementado en `feature/kart-bigheads`. Cabeza a 2,12× el torso, por encima del chasis y más ancha que el cockpit. Inclinación, squash y estiramiento solo con la matriz. Pilotos de serie incluidos. No publicado. |
| K09 | Crea tu cabezón: 1–3 fotos, dibujo reconocible y piloto seleccionable | Implementado en la misma rama. Consentimiento en español, cámara o archivo, inflado y guardado local. El dibujo de dispositivo siempre funciona. La caricatura remota y la copia en cuenta siguen apagadas. No publicado. |

La migración `supabase/migrations/20261117120000_kart_custom_heads.sql` está en el
repositorio y **no se ha aplicado** al proyecto alojado. Hasta aplicarla, no hay
fila ni bucket `kart-heads`.

Igual con `supabase/migrations/20261213120000_kart_custom_horns.sql` (claxon grabado
con el micro en DANZPORTER): **aplicada el 20/12** y verificada (bucket privado, RLS, 8 políticas). Bucket privado `kart-horns` de 48 KB por clip (2 s)
y tabla `kart_horns` con RLS de fila propia. 

Igual con `supabase/migrations/20261214120000_kart_ghost_shares.sql` (fantasmas de amigos en
contrarreloj): **aplicada el 20/12** por el propietario en el editor SQL y verificada. Tabla `danz_private.kart_ghost_shares` sin acceso directo y cuatro
funciones (`kart_ghost_share`, `kart_ghost_fetch`, `kart_ghost_mine`, `kart_ghost_unshare`). Se guarda
solo trayectoria, tiempo, color y un alias escrito por la persona; código de 6 letras, sin listado,
caduca a 30 días y se borra con la cuenta. Hasta aplicarla, el panel avisa de que aún no está activo.
Revisada el 15/12: el código sale de `extensions.gen_random_bytes` (crea `pgcrypto` si falta), valida
circuito y tiempo con error 22023, exige unas muestras acordes al tiempo y limita el tamaño a 200 KB.
Probada en un Postgres 16 local con un esquema `auth` simulado; sigue **sin aplicar** en el proyecto alojado.

Secreto del estudio, solo en la Edge Function `generate-kart-head`, nunca en Vite:

- `KART_HEAD_API_KEY`
- `KART_HEAD_API_URL` (`https://`, contrato `{ prompt, images }` → `{ image }`)

Sin los dos, la función responde `available: false` y no llama a ningún
proveedor. No hay un servicio de pago elegido. El detalle está en
`supabase/functions/generate-kart-head/README.md`.

Rutas: `/?seccion=arcade&juego=kart` y
`/?seccion=arcade&juego=kart&estudio=cabezon`. Desde el móvil,
`/test?seccion=arcade&juego=kart&estudio=cabezon`.

Lo deslizante de las barreras laterales de main se conserva. T01 sigue en
teléfono físico, GPU y FPS medidos. QR sigue aplazado.

## 21. SEIS — petición del propietario, 16/11

| ID | Petición | Estado / siguiente acción |
| --- | --- | --- |
| SE01 | Juego de cartas SEIS en ARCADANZ, contra 1-3 IA, con la regla SEIS y las especiales cerradas | Implementado en la rama de revisión. Motor puro con pruebas, mesa móvil, biblioteca, `/test` y premio validado en servidor. No publicado. Falta la revisión del PR y la prueba de teléfono físico (T01). |

La práctica local no suma DANZPOINTS. El premio de 10 puntos solo sale si el
servidor rejuega la partida. QR artísticos, música protegida, fotos y el resto
de pendientes conservan su estado.

## SEIS — mesa premium (28/11/2026, rama `claude/seis`)

- Estado: implementado y probado en local (npm test 303/303; Playwright SEIS + biblioteca 30/30 en escritorio, tableta y móvil). Pendiente: prueba táctil del propietario en el móvil.
- Integra la rama de la PR #50 y rediseña solo la interfaz; el motor no cambia.
  - Mesa con tapete, rivales con abanico de cartas y turno iluminado.
  - Yeppo en bocadillo y guía de turno.
  - Montón con el color que manda.
  - Cartas con iconos; al primer toque se explica qué hace la carta y al segundo se juega.
  - Tutorial de 3 pasos y botón «?».
  - Más frases de Yeppo.
- La partida clasificatoria necesita aplicar la migración `20261116193000_danz_seis.sql` (no aplicada). La práctica funciona sin cuenta.

## SEIS — cartas pro y tablero (SE-PRO, 12/12/2026)

- Petición: cartas más pro y más fáciles de distinguir, tablero más atractivo.
- Estado: implementado y probado en local (npm test 361/361; Playwright SEIS 9/9 en escritorio, tableta y móvil). Pendiente: prueba táctil del propietario en el móvil.
- Solo cambia la interfaz; el motor, las reglas y el premio no cambian.
  - Cada color tiene tono, forma y textura propios (negro ★ con marco dorado, lima ●, rosa ◆, violeta ▲, agua ⬢), en las esquinas y en el selector de color.
  - El valor va en una galleta de vinilo central; 6 y 9 subrayados; esquina inferior girada.
  - Especiales oscuras con borde de cinco colores e iconos propios en SVG; color por tipo (rosa ataque, lima ayuda, oro cambio de color) y brillo holográfico en la carta de la mesa.
  - Mesa: mazo apilado, órbita animada con el sentido del juego, halo del color que manda y viñeta.
  - Marca DANZ (petición 12/12): la flor DANZ enmarca el valor de cada carta normal y el logotipo «Danz Collective» aparece en todas las caras y en el dorso.
  - Móviles bajos: el panel de información pasa a solo texto para que el tablero no se monte sobre la guía (fallo previo en 360×640).

## SEIS — dorso, especiales con humor y pasa el móvil (SE-FUN, 13/12/2026)

- Petición del propietario (13/12): dorso con «Danz Collective» entero y «Seis in the morning»; especiales con mucha más gracia; modo pasa el móvil para varios jugadores, con la mano tapada hasta que la pide su dueño y castigo para quien destape cartas ajenas. Castigo elegido: **Multa del portero** (roba 2 y pierde su próximo turno).
- Estado: implementado y probado en local (npm test 365/365; Playwright SEIS 12/12 en escritorio, tableta y móvil). Pendiente: prueba táctil con varias personas en un móvil real.
- Online sigue sin hacer: necesita sala en tiempo real y validación en servidor; queda como siguiente fase.
  - Dorso: flor, logotipo completo y «Seis in the morning» en cursiva, en el color del dorso desbloqueado.
  - Especiales: 14 personajes con cara (vasos que brindan, altavoz cabreado, resaca con bolsa de hielo, Jack gordo…), animación en la mesa y una frase con chiste cuando caen y en su ficha.
  - Pasa el móvil (2-4 personas, sin IA ni DANZPOINTS): cortina a pantalla completa con «QUIÉN → A QUIÉN», botón «SOY …» que hay que mantener pulsado, etiqueta «MANO DE …» y botón «¡Me las han destapado!» para multar a quien miró. Motor: `createHotseat`, `nameOf`, acción `x<asiento>`; la partida en solitario y su repetición en servidor no cambian.

## SEIS — revisión del sector y sensación al jugar (SE-JUICE, 13/12/2026)

- Petición del propietario (13/12): revisión a fondo comparando con juegos de cartas de móvil y de mesa, opinión y propuestas. Entregada como documento «SEIS: revisión a fondo y propuestas de mejora» (Claude Docs). No tocar la portada: la hace el propietario con otra herramienta.
- Implementado ahora (prioridades 1-3 del documento): sonido generado en el navegador y vibración por jugada (carta, especial, robar, cambio de color, SEIS, olvido y victoria) con botón 🔊/🔇 en la mesa (`danz-seis-muted`, respeta también el silencio general); carta que vuela al montón desde tu mano o desde arriba con giro propio y temblor en las especiales; onda y tinte del tapete al cambiar de color; pantalla «¡SEIS!» con flor y luces de cinco colores; gallo «SEIS IN THE MORNING… y tú dormido» al callarse el SEIS. Lógica en `src/arcade/seis/feel.ts` (`diffTable`), sin cambiar el motor ni la repetición en servidor.
- Estado: probado en local (npm test 368/368; Playwright SEIS 12/12; build correcto; capturas de fiesta, gallo y onda). Pendiente: comprobar sonido y vibración en un móvil real (no probado en dispositivo).
- SE-SOCIAL (13/12, «Sigamos»): premios de broma en la pantalla final (Coleccionista de marrones, Alma de la fiesta, DJ del cambio de color, Se durmió con el SEIS, Multa del portero del año, Garganta de oro); recados con emoji al pasar el móvil que ve quien recibe; presentación de cada especial la primera vez que cae en este navegador (`danz-seis-met-v1`), que pausa la mesa hasta pulsar «¡Encantado!». Probado en local (npm test 369/369; Playwright SEIS 12/12; build correcto).
- SE-HOUSE y SE-DAILY (13/12, «Adelante»): reglas de casa activables solo en práctica y pasa el móvil (`withRules`, `state.rules`; la partida con premio y su repetición en servidor no las usan). «Ronda encadenada»: un Doble Jack o Jack Gordo se puede devolver con otro y la ronda se suma; robar se come la ronda. «Barra libre»: robar hasta poder jugar (máx. 12). «Me cuelo» se descartó porque todas las cartas son únicas y en pasa el móvil obligaría a quitar el móvil fuera de turno. Reto del día: misma semilla para todo el mundo según la fecha de Madrid, 2 rivales, nivel normal, sin reglas de casa; guarda intentos y mejor victoria (`danz-seis-daily-v1`) y permite copiar el resultado. Probado en local (npm test 375/375; Playwright SEIS 12/12; build correcto).
- SE-FELT (13/12, «Sigamos, me parece bien todo»): «Mesa básica» como regla de casa (solo cambio, flor blanca, doble Jack, Jack Gordo, Drop y Jack cruzado; las demás especiales salen del mazo y se reponen las manos con cartas normales). Tapetes Previa, Pista (luces de club) y Seis in the morning (amanecer rosa) desbloqueables a las 0, 2 y 5 victorias, en la pestaña ESTILO (antes DORSO), clave `danz-seis-felt-v1`. Los menús generales se corrigen en otro hilo; aquí no se tocó ArcadeMenu. Probado en local (npm test 376/376; Playwright SEIS 12/12; build correcto).
- SE-PAIRS (13/12, «sigamos»): parejas 2 contra 2 en pasa el móvil con 4 jugadores (J1+J3 lima contra J2+J4 rosa, sentados en frente; gana la pareja de quien vacía la mano; en partida rápida gana la pareja con menos cartas). Etiquetas «TU PAREJA / RIVAL» en la mesa. Motor: `createHotseat(seed, names, teams)`, `partnerOf`, `pairName`; sin efecto en solitario ni en el servidor. Probado en local (npm test 377/377; Playwright SEIS 12/12; build correcto).
- SE-TANDA (13/12, «Haz las 2, 3 y 4 y luego las demás»): vitrina de 12 logros de broma en la pestaña LOGROS (`danz-seis-logros-v1`; con 6 se desbloquea el dorso ORO); los rivales de la IA reaccionan con bocadillo propio según su carácter (cuando les atacan, cuando les quedan dos, al cantar SEIS o al dormirse; solo pantalla, el motor y la repetición no cambian); reglas de casa «Cambio de pareja» (un 6 normal permite cambiar la mano entera con otra persona; fase `swap`, acción `k<asiento>`/`k-`) y «La casa elige» (rondas con marcador; quien gana elige la regla de la siguiente); música de fondo generada en el navegador (sin audios ni temas protegidos), apagada por defecto, con un único botón que alterna solo sonido / sonido y música / silencio; botón «📸 COMPARTIR» que crea una imagen 1080×1350 con el resultado y los premios (compartir del móvil o descarga). Pantalla final con desplazamiento para que quepa todo. Probado en local (npm test 381/381; Playwright SEIS 12/12; build correcto; imagen generada en navegador sin cabeza). Pendiente: probar música, vibración y compartir en un móvil real.
- Pendiente aparte: online con amigos (sala en tiempo real con código y validación en servidor). Propuesto como bloque propio.

## MANAGER HEIST — extracción y bluff (MH01), 16/11

Implementado en `feature/manager-heist`. No está publicado. Es un MVP jugable
dentro de ARCADANZ, no el diseño completo. Portada de marcador de posición en
SVG, sin logo nuevo. Sin DANZPOINTS. Récord local `danz-manager-heist-record-v1`.

- Hecho: vista cenital, dos afters (estudio: técnicos y crew; terraza: managers
  y bouncers), tres botines, EXTRAER con canal interrumpible, aguante de 3,
  PARTY OVER, alianza de 45 s, traición, bluff distinto por facción, humo,
  resacas al bajar la música, cierre a los 6 minutos, pausa al ocultar o girar,
  audio solo tras el gesto de entrar, controles táctiles y teclado.
- El marcador de una extracción es botín × tiempo restante (con un extra de
  riesgo) × pactos o traiciones. Morir o quedarse dentro no guarda récord.
- Aplazado: PvP y modo mixto, más facciones, loot de rescate y audio logs,
  powers hacia Vinyl Survivors, extracciones múltiples móviles salvo el taxi
  de la terraza, arte final del propietario.
- Siguiente: prueba en teléfono físico, arte aprobado y, si se pide, el resto
  de facciones. No activar QR artístico en esta entrega.

### MH02 — Heist integrado sobre main (02/12/2026, rama `feature/heist-integrado`)

| ID | Petición | Estado / siguiente acción |
| --- | --- | --- |
| MH02 | Reunir MVP, MH1 y H-ART (#52 → #124 → #129) sobre el main publicado | Integrado y probado en local. Entrada 07 de la biblioteca junto a SEIS y DROP; Idle Studio pasa a 08 y el contador a 08 juegos. El modo sin conexión guarda el arte de Heist y abre `?juego=manager-heist`. No publicado. |
| MH03 | Mapa a pantalla completa en el móvil | Hecho. La vista ya no es fija de 9×7 casillas: en vertical crece hasta 9×13 (el mapa entero de alto) y en horizontal gana columnas, sin franjas negras. Se centra cuando la vista cubre el mapa. Reglas, radios de visión y luz sin cambios. |

Evidencia local:
- `npm run build` correcto; `npm test` 343/343.
- Playwright: Heist, biblioteca, SEIS, DROP y clasificación 69/69 en escritorio, tableta y móvil. PWA 16/16 con 2 workers. Con más workers, dos pruebas sin conexión agotan su espera de 5 s por carga local (sin conexión con el cambio; pasan solas).
- Auditoría `node scripts/audit-heist-mobile.mjs` (Chromium sin interfaz, Pixel 7, CPU ×4): 60 fps de media, p95 16,7 ms, 0 tareas largas, reloj y jugador avanzan, sin desbordamiento horizontal ni errores de consola. No es una medida de teléfono físico.

Prueba en el móvil (T01), pendiente del propietario:
1. ARCADE → MANAGER HEIST → ENTRAR AL AFTER. El mapa debe llenar el recuadro sin bandas negras.
2. Mover con el joystick, coger botín y EXTRAER cuando se abra la salida.
3. ALIAR, TRAICIÓN, BLUFF y HUMO: que respondan al toque y no hagan scroll.
4. Girar el móvil: debe pausarse; al volver, el mapa se reajusta.
5. Bloquear y desbloquear la pantalla a mitad de partida: pausa y sin sonido.

Propuestas aún abiertas: ronda de 3 minutos (requiere reescalar los tiempos del motor) y portada final aprobada (sigue el SVG provisional).

## Build de integración para móvil — 07/12/2026

- Rama `integration/movil-20261207` (desde `main`), con: TEKNO K.O. (F0 + renombre), Manager Heist, rescate de Yeppo en cuenta y pinball TWO HANDS JOKANO. Conflictos resueltos de forma aditiva; pinball añadido a `/test` y al service worker.
- Verificado: `npm run build`, `npm test` (363/363), Playwright de pinball, TEKNO K.O., Heist, `/test` y biblioteca (42/42 en serie; en paralelo hay fallos intermitentes de carga en TEKNO K.O.). Preview Vercel abierta en vista móvil emulada: `/test`, pinball jugable, TEKNO K.O. y biblioteca sin errores de consola.
- Sin probar: dispositivo físico, táctil real, FPS. No se ha tocado `main` ni fusionado PRs.
- Siguiente acción: prueba del propietario en el móvil con la preview.
- 07/12 (tarde): el propietario seguía viendo TEKNO K.O. con siluetas. Integrados los 7 retratos cel-shading como sprites recortados (`public/arcade/tekno-ko/`, ~40 KB cada uno) y caras en selección y marcador. Plantilla jugable con nombres aprobados: JUANFRANELA, CHICHA-BASS, JOKANNON, LUISMÍSIL, M$M, RON007 y MONOLITO, con especiales de la biblia de personajes; los otros 5 aparecen bloqueados como «Próximamente». Animación por recorte (agacharse, inclinación, estela de golpe, destello al recibir, brillo del DROP); aún no hay sprites por fotograma. Ids internos `chicharro`/`roncero` conservados. Retratos todavía pendientes de aprobación formal; equilibrio de movimientos sin revisar en partida real.
- 08/12: el propietario detectó luchadores mezclados: la foto usada para M$M era la de BAULDOZER (y al revés). Fotos intercambiadas fuera del repositorio; M$M queda bloqueado hasta regenerar su retrato con la foto correcta (cuota ZeroGPU agotada hasta ~10:00). «Otro nivel» pedido: animaciones reales, escenarios, pantallas arcade y especiales visibles. Hecho: selección estilo arcade (12 casillas, vista VS de cuerpo entero, elegir P1/rival), pantalla VS al empezar con frase de cada luchador, corte de DROP con la cara, K.O. grande, escenarios «La noche» (cabina DANZ, focos, público que bota al ritmo) y «El estudio» (mesa de música, maniquí, impresora 3D), proyectiles propios (alfileres, cerilla, misil, billetes) y un DROP visual por luchador (perro con ovillo, ondas de bajo, puño impreso gigante, misil, confeti, mirilla de Lista negra). Pendiente: retratos de M$M, BAULDOZER, COSA NOSTRA, LEÓNIDAS, TOMYHAWK y ALPIXEL; poses dibujadas por luchador para animación real.
- 10/12: comprobadas las 12 fotos fuera del repositorio: `mesm.jpg` ya es Mike y `bauldozer.jpg` es Bau; los 6 retratos que había en el juego corresponden a su persona (el único mal era el antiguo de M$M, ya retirado). Generados en el PC del propietario los retratos de M$M (foto correcta), BAULDOZER, LEÓNIDAS, TOMYHAWK y ALPIXEL; recortados por el contorno blanco y añadidos como jugables con especiales de la biblia de personajes, proyectiles (hacha, píxel muerto) y DROP visual propio. CHICHA-BASS recortado de nuevo: el pantalón blanco salía transparente. COSA NOSTRA salió apaisado y sin piernas (la foto es una captura girada); repetido con `tk_cosa.py` sobre un recorte vertical (semilla 7, con zapatos) y añadido como jugable (pesado: Cláusula, Fotocopa, Toma falsa y DROP AfterMovie). Los 12 del estudio ya son jugables. Animación por piezas: cada retrato se corta en pierna trasera, pierna delantera, torso, cabeza y puño, que giran en cadera, cintura y cuello (guardia que respira, pasos alternos, agacharse abriendo piernas, salto encogido, barrido y patada con la pierna, puño que sale disparado, cabeza hacia atrás al recibir, caída con rebote, estela fantasma, polvo al aterrizar). En el menú y la VS los retratos respiran, la cara elegida rebota y un brillo cruza las tarjetas. Verificado: build, `npm test` (353/353) y Playwright de TEKNO K.O. 9/9 en escritorio, tableta y móvil emulados; sin probar en móvil real. Pendiente: aprobación de los retratos nuevos y equilibrio de los 5 luchadores nuevos en partida real.

## Peticiones del 08/12/2026 — pinball v2, duelos y Heist

| ID | Petición | Estado | Siguiente acción |
| --- | --- | --- | --- |
| MH03 | Quitar Manager Heist de todos lados y guardarlo como idea | Hecho el 08/12: retirado de la biblioteca, `/test`, rutas, service worker, retos de Yeppo y pruebas en `integration/movil-20261207`; PR 140 cerrado sin fusionar. El código sigue en la rama `feature/heist-integrado` | Ficha en [Banco de ideas](BANCO_DE_IDEAS.md) |
| ID01 | Guardar en un sitio las ideas posibles o buenas que no se usaron | Hecho: [Banco de ideas](BANCO_DE_IDEAS.md) | Añadir cada idea apartada allí |
| PB02 | Pinball «de verdad»: estilo mesa clásica de PC con panel de marcador, con salas reales del colectivo | Decidido el 08/12: **una mesa por sala donde el colectivo ha hecho fiestas**. Mesa 1: «antro típico». Mesa 2: **Amazonia Club (Alcalá)**. Después, más salas. Cada mesa más grande y compleja; las siguientes se desbloquean cumpliendo objetivos cada vez más difíciles | Física con subpasos, panel DMD, misiones y progresión de desbloqueo. Pedir al propietario la lista de salas y referencias (fotos o detalles) de cada una. Mesas y arte originales |
| DU01 | Juegos contra el rival: billar, minigolf y otras variedades agrupadas | Propuesto: entrada única «DANZ DUELOS» con billar, minigolf, air hockey y dardos; luego shuffleboard, basket, hundir la flota | Elegir orden; núcleo de física compartido; duelo en el mismo móvil por turnos o simultáneo desde extremos opuestos; online solo cuando se pruebe |

## DANZ PINBALL · Mesa 1 EL ANTRO (PB02), 10/12/2026

Implementado en `integration/movil-20261207`. No está publicado en `main`.

- **Antes:** prototipo TWO HANDS JOKANO (Phaser + Matter, gráficos básicos, la bola podía atravesar los flippers).
- **Ahora:** DANZ PINBALL, una mesa por sala. **Mesa 1 EL ANTRO** (un antro genérico):
  - Arte propio en Canvas 2D: cabina, pared de ladrillo, pista de baile, barra con 4 vasos, cola del baño, guardarropa, neón DANZ y MONOLITO en la puerta.
  - Motor de física propio con subpasos: ninguna bola ni punta de flipper avanza más de 0,3 radios por paso, así que la bola no los atraviesa.
  - Marcador de puntos LED (128×32).
  - Cinco misiones (LA PUERTA, LA BARRA, COLA DEL BAÑO, PIDE UN TEMA, ALTAVOCES A TOPE) con rangos de PÚBLICO a HEADLINER. Al completarlas se enciende «Cierre de pista», una multibola de 2 bolas con jackpots; después vuelve una vuelta más dura.
  - Kickback de MONOLITO, focos que salvan la bola, cambio de calles D-A-N-Z con los flippers, empujes y TILT.
  - 1 o 2 jugadores por turnos.
- **Mesa 2 AMAZONIA CLUB:** aparece bloqueada con su objetivo: en EL ANTRO, llegar a BACKSTAGE (3 misiones) y 250.000 puntos en la misma partida. Cuando se desbloquea dice «en obras», porque **falta construirla**: necesita fotos y detalles reales de la sala.
- **Progreso local:** récord y mesas desbloqueadas en `danz-pinball-progress-v1`. Sin DANZPOINTS.
- **Verificado:**
  - `npm run build`.
  - `npm test`: 360/360.
  - Playwright de pinball y biblioteca: 27/27.
  - Auditoría con Chromium emulando un Pixel 7: unos 59 fps con la CPU ×4, p95 16,8 ms, 0 tareas largas y 0 errores en vertical, horizontal y movimiento reducido. No es un teléfono físico.
- **Pendiente:**
  - Prueba en el móvil (lista en `docs/PRUEBAS_MOVIL_PENDIENTES.md`).
  - Fotos y detalles de Amazonia Club para la mesa 2, y la lista de las siguientes salas.
  - Sonido de la mesa.

- **G12 · 12/12/2026 · Groove Ninja: gráficos, Scratch comprensible y Destrucción nueva.** Estado: implementado en rama `claude/project-thread-ps90fd`, pruebas internas y de navegador en verde; pendiente de prueba del propietario en el móvil. Detalle en `docs/GROOVE_NINJA_2026-11-12.md` (revisión 12/12).
- **G13 · 13/12/2026 · Groove Ninja al estilo de los juegos de cortes y Scratch como tapete de baile.** Petición: «fíjate en Fruit Ninja», sin neones ni mezclar con el pinball; girar el plato en el móvil no funciona. Estado: implementado en `claude/project-thread-ps90fd` (PR 153), `npm test` y Playwright de Groove en verde; pendiente de prueba del propietario en el móvil. Detalle en `docs/GROOVE_NINJA_2026-11-12.md`.
- **G14 · 13/12/2026 · Vinyl Cut en motor 3D real (Three.js).** Petición: «se sigue viendo un poco cutre… llévalo más allá»; el propietario eligió la opción 2 (motor 3D). Estado: implementado en `claude/project-thread-ps90fd` (PR 153); `npm test`, build y Playwright de Groove; pendiente de prueba en el móvil (rendimiento real sin medir). Siguiente paso: si gusta, llevar Scratch Session al mismo motor.
- **G15 · 13/12/2026 · Groove Ninja: vuelta a fondo (programada a las 11:00).** Petición: «continúa mejorando todo lo que veas posible… sin mergear». Hecho: destello de katana en cada corte 3D, vidas como cinco vinilos con X roja al perderlas, borde rojo breve al perder vida (y sacudida de cámara salvo efectos suaves), polvo cálido en la luz de la cabina (solo GPU) y, en Scratch, la marca que debías pulsar se pone roja y tiembla al fallar. Estado: en `claude/project-thread-ps90fd` (PR 153), sin fusionar; pendiente de prueba en el móvil.
- **G16 · 14/12/2026 · Groove Ninja: resultado final en 3D.** Petición: el propietario eligió «Resultado final en 3D» entre las propuestas. Hecho: medalla como vinilo 3D de oro, plata o bronce que entra girando y sigue girando, con el texto debajo. Estado: en `claude/project-thread-ps90fd` (PR 153), sin fusionar; pendiente de prueba en el móvil.
- **G17 · 15/12/2026 · Groove Ninja: Destrucción en el motor 3D.** Petición: «Me gusta, sigamos» tras el resultado 3D; se toma la siguiente propuesta pendiente. Hecho: discos, dorados, blindados y altavoces en 3D con roturas en dos mitades y esquirlas; armas, efectos y menú sin cambios. Estado: en `claude/project-thread-ps90fd` (PR 153), sin fusionar; pendiente de prueba en el móvil.
- **G18 · 15/12/2026 · Groove Ninja: calidad automática y vista horizontal.** Petición: «Sigamos». Hecho: el 3D se aligera solo si el móvil va por debajo de 25 fps; resultado en horizontal sin solapes y plata más clara. Estado: en `claude/project-thread-ps90fd` (PR 153), sin fusionar; pendiente de prueba en el móvil.
- **G19 · 15/12/2026 · Groove Ninja: revisión de un experto simulado.** Petición: «preséntalo ante un analista experto externo simulado». Hecho: textos de ayuda más grandes y con contorno, vidas más grandes, sin milisegundos en el juicio de Scratch, velo de pausa más oscuro y «SESIÓN COMPLETA» al acabar Destrucción. Propuestas mayores pendientes de aprobación (Destrucción sin neón, menos texto en Scratch). Estado: en `claude/project-thread-ps90fd` (PR 153), sin fusionar; pendiente de prueba en el móvil.
- **G20 · 15/12/2026 · Destrucción sin neón.** Petición: decisión «Sí, estilo cálido de Groove». Hecho: escenario recoloreado a ámbar y madera, fondo, temporizador, combo, marco de fiebre, popups y blindajes en tonos cálidos; Bláster ámbar, Cañón cobre y Rayo rojo. El menú (hilo de menús) no se ha tocado salvo su imagen. Estado: en `claude/project-thread-ps90fd` (PR 153), sin fusionar; pendiente de prueba en el móvil.
- **G21 · 15/12/2026 · Groove Ninja: pulido final.** Petición: «Sigamos». Hecho: menos texto en Scratch, récord anterior en el resultado («¡NUEVO RÉCORD! · ANTES…», «¡PRIMER RÉCORD!» o lo que faltó) y columna derecha en horizontal sin hueco, con armas más grandes. Estado: en `claude/project-thread-ps90fd` (PR 153), sin fusionar; pendiente de prueba en el móvil.
- **G22 · 15/12/2026 · Groove Ninja: revisión gráfica experta.** Petición: «Ha visto el agente experto la parte gráfica?» y «Si». Hecho: revisión solo gráfica con secuencias de fotogramas; las mitades se separan de golpe, destello de corte fino (antes velaba el disco), textos de puntuación en latón con «pop», PAUSAR en madera oscura sin flecha desbordada, marca Split en latón, resultado sin barra de modo, «MUDO». Propuestas mayores pendientes (estela, pausa de impacto, esquirlas curvas, HUD con menos tipografías). Estado: en `claude/project-thread-ps90fd` (PR 153), sin fusionar; pendiente de prueba en el móvil.
- **G23 · 15/12/2026 · Groove Ninja: impacto del corte y HUD.** Petición: «Haz esas dos que no has hecho». Hecho: estela ámbar/cobre/latón, micropausa visual de 45 ms en las piezas, temblor del tablero al cortar, esquirlas curvas de vinilo y papel de etiqueta que se van antes, dos tipografías, marcador en placa de latón y botones sin flechas de enlace (siguen para lectores de pantalla). La micropausa no para el reloj del juego para no desincronizar la música. Estado: en `claude/project-thread-ps90fd` (PR 153), sin fusionar; pendiente de prueba en el móvil.
- **G24 · 15/12/2026 · Groove Ninja: últimos detalles gráficos.** Petición: «Sigamos». Hecho: flechas de Scratch en esmalte cálido (ámbar, ladrillo, crema, oliva) con canto de latón; juicios PERFECTO/BIEN en latón y crema; sin «TU SESIÓN» pegado a la medalla. Estado: en `claude/project-thread-ps90fd` (PR 153), sin fusionar; pendiente de prueba en el móvil.
- **G25 · 15/12/2026 · Groove Ninja: discos sin solaparse y etiquetas discretas.** Petición: «Hazlo». Hecho: la pareja estrecha sale con 124 de separación (antes 96, los discos se montaban) y el acople rojo nace en el lado libre; las etiquetas pasan a plaquitas de latón y en los discos normales solo muestran el número del teclado. Estado: en `claude/project-thread-ps90fd` (PR 153), sin fusionar; pendiente de prueba en el móvil.
- **G26 · 15/12/2026 · Groove Ninja: revisión de errores.** Petición: «Sigamos». Hecho (4 fallos reales corregidos): al volver de Destrucción, Vinyl Cut se quedaba sin discos visibles (el 3D se reconstruye ahora); en Scratch un trazo largo contaba como varios gestos y podía romper la racha (mismo sentido solo cuenta otra vez tras 200 ms); el límite de 12 marcas en el tablero recreaba mallas cada fotograma; en Destrucción con movimiento reducido el efecto del disparo (rayo, textos) no desaparecía. Estado: en `claude/project-thread-ps90fd` (PR 153), sin fusionar; pendiente de prueba en el móvil.
- **G27 · 16/12/2026 · Groove Ninja: discos abombados.** Petición: «Se ve abombado» (captura de Vinyl Cut). Hecho: los discos 3D eran gruesos (canto 4,2 + bisel de 2 para radio 56), se inclinaban hasta 24° y la etiqueta tenía un brillo blanco en una esquina; parecían pastillas abombadas. Ahora el canto mide 1,6 con bisel mínimo, la inclinación máxima baja a unos 15° y la etiqueta es papel plano de un solo color. Estado: en `claude/project-thread-ps90fd` (PR 153), sin fusionar; pendiente de prueba en el móvil.
- **G28 · 19/12/2026 · Groove Ninja: el tablero sigue abombado.** Petición: «Yo lo veo igual». Hecho: la causa principal era el fondo de madera `dojo-board.webp`: sus tablas se abrían en abanico (≈14 % más anchas abajo) y tenía foco central con esquinas oscuras, como una superficie curva. Nuevo `dojo-board-flat.webp` con las tablas rectas y la luz igualada; el viñeteado del tablero baja de b0 a 66 y empieza más lejos del centro. El viejo queda en el repo, fuera del precache. Estado: en `claude/project-thread-ps90fd` (PR 153), sin fusionar; pendiente de prueba en el móvil.
- **G29 · 19/12/2026 · Groove Ninja: pasada visual con el tablero plano.** Petición: «Sigamos». Hecho: quitados los últimos colores neón de Groove (cartel EN ORDEN y marcas de secuencia lima → latón, luces de las fases 2 y 3 azul y rosa → ámbar y cobre, marco FEVER rosa → ámbar, píldora de CALENTAMIENTO lima → madera y latón); en Scratch los textos BIEN/PERFECTO ya no suben hasta tapar el nombre de la frase; los discos negros que reflejaban entera la luz del estudio y se veían blanquecinos ahora solo muestran un brillo suave (barniz 0,75 → 0,15, especular y reflejo bajados; los dorados no cambian). Estado: en `claude/project-thread-ps90fd` (PR 153), sin fusionar; pendiente de prueba en el móvil.
- **G30 · 20/12/2026 · Groove Ninja: vuelta a fondo con experto simulado.** Petición: «continua mejorando todo lo que veas posible… Exponlo ante el experto en videojuegos». Revisión: Claridad 6 · Feel 6 · Arte y VFX 5 · UI/HUD 4 · Coherencia 5 · Global 5,5 (informe en project files, `groove-ninja/revision-experta-2026-12-20.md`). Hecho sin cambiar reglas: discos casi sin bamboleo (inclinación fija −0,1 rad ± 0,04) y brillo anisótropo y barniz más bajos; luces frías del estudio a cálidas; colores de armas a ámbar, cobre y latón; aro de PERFECTO en latón; confeti de Scratch con el esmalte de cada flecha; luces del suelo de Scratch en ámbar; las marcas de Scratch siguen en el suelo entre frases; un solo juicio en Scratch (sin BIEN repetido) y textos de abajo solo en el calentamiento; «DESLIZA PARA CORTAR» se oculta tras 3 cortes; mitades con la rotura en gris cálido y más trozos de etiqueta; en el modo sin 3D las manchas de color pasan a esquirlas; Destrucción sin el BOOM que tapaba los puntos. Pendiente de aprobación: etiquetas en paleta cálida, partitura continua en Scratch, puntos por flecha, zona de corte hasta abajo, dirección de arte (miniatura, tipografía, horizontal ancho). Estado: en `claude/project-thread-ps90fd` (PR 153), sin fusionar; pendiente de prueba en el móvil.
- **G31 · 20/12/2026 · Groove Ninja: plan del experto para llegar a 8–9.** Petición: «Haz todo lo que dice el experto, pregúntale qué hacer para convertirlo en un juego de 8–9 como mínimo y hazlo. También el apartado gráfico». Plan en project files (`groove-ninja/plan-8-9-experto.md`). Hecho: etiquetas en mostaza, ladrillo, crema y oliva (3D, sprites y Destrucción) y panel sin restos rosa/lila; se corta hasta el borde inferior; cortes AL BEAT (±80 ms) valen ×1,5; Scratch puntúa cada flecha (100 PERFECTO, 50 BIEN) más un bonus de frase y la siguiente frase ya sube mientras acaba la actual; sonido de impacto en capas (crujido, golpe, zip) con tono que sube con el combo, campanita en PERFECTO/AL BEAT, acorde en multicorte, golpe de metales al subir multiplicador y aguja arrastrada al fallar; final DROP en los últimos 10 s (oleadas de 3, sin bafles, puntos ×2, sin perder vidas); resultado con cuenta animada, precisión, mejor combo, % AL BEAT o perfectos y el siguiente reto; tipografía única Anton (OFL, ya en el proyecto); franja de fase fina con marcas y las vidas arriba; plaquitas 1–4 solo si se usa teclado; rotura en zigzag y 24 esquirlas; marcador que rebota y puntos que vuelan hacia él; bombillas al beat en la fase 3 y el DROP. Medallas de Scratch recalibradas a 32.000 / 18.000 / 7.000 por la puntuación por flecha. No hecho: barra de energía en lugar de vidas en Scratch y ocultar el selector de armas durante la partida (las armas deben verse y se cambian jugando). Estado: en `claude/project-thread-ps90fd` (PR 153), sin fusionar; pendiente de prueba en el móvil.
- **G32 · 20/12/2026 · Groove Ninja: cuarta revisión del experto (7,5) y sus seis puntos.** Misma petición que G31. Hecho: texto de ayuda al día (AL BEAT, puntos por flecha, DROP); sonido también en los BIEN de Scratch; en el DROP de Scratch una flecha perdida o una secuencia caducada solo rompen la racha y la frase vale doble; los puntos vuelan al marcador real; resultado sin datos repetidos (Scratch muestra frases completas y el reto se oculta si hay récord); MULTICORTE ya no tapa el +N; vibración en móvil (toque corto por corte, más firme en PERFECTO/AL BEAT, doble en fallo; apagada con efectos suaves); AL BEAT ×1,5 solo en el ensayo de 120 BPM, porque los temas reales tienen un BPM aproximado (el resultado muestra dorados en su lugar); comprobado que el 3D y el tablero ocupan exactamente el mismo rectángulo en vertical y horizontal (sin desfase); mientras juegas, una sola franja: marcador, combo y tiempo en una fila con SALIR como ✕, armas compactas sin subtítulo (siguen visibles y se cambian jugando), unos 60 px más de tablero; 3D con sombra de contacto bajo cada disco y focos cálidos que se mueven con el pulso desde la fase 2 (más fuertes en el DROP); Destrucción con Anton, marco de madera y latón, temporizador de latón y cifras doradas, sin tocar la maqueta del ArcadeMenu. El rótulo BOOM de la pantalla LED es parte del fondo aprobado y se mantiene. Estado: en `claude/project-thread-ps90fd` (PR 153), sin fusionar; pendiente de prueba en el móvil.
- **G33 · 20/12/2026 · Groove Ninja: quinta revisión del experto (7,5 rozando 8).** Misma petición que G31. Hecho: en horizontal también SALIR como ✕ y armas sin subtítulo mientras juegas; el resultado oculta marcador, combo, FLOW y armas (los números están en la tarjeta) y el título sube con la medalla (¡SESIÓN DE ORO!, GRAN SESIÓN.); la medalla 3D brilla en su metal en lugar de verse marrón; MULTICORTE ×N +bonus es el único aviso del multicorte; FEVER ×4 se oculta en el DROP; la franja de ayuda de Scratch desaparece tras la primera frase; el bonus de frase ya no tapa el PREPÁRATE; sombra de contacto más pequeña y suave; DROP con tinte ámbar al pulso y rótulo DROP · ×2 más grande; aros de latón de Scratch más luminosos; Destrucción con botones de madera y latón, PUNTUACIÓN, «1 seguido» y el aviso de impacto en Anton. No hecho: agrandar el marco de Destrucción en vertical (lo limita el ancho del móvil y estirarlo deformaría el escenario aprobado) y sustituir la vibración en iPhone (Safari no la permite; pendiente de decidir tras probar en el móvil). Estado: en `claude/project-thread-ps90fd` (PR 153), sin fusionar.

### SE-AUDIT: revisión móvil del SEIS (2026-12-13)
- **Petición:** "Sigamos": revisión a fondo en móvil (pantallas pequeñas, manos grandes, rendimiento).
- **Hecho:**
  - Cabecera a 360 y 320 px: lema oculto y botones más pequeños, sin desbordes.
  - Manos de más de 12 cartas: se deslizan en horizontal, el solape se calcula según el número de cartas, la rotación se limita y se centra sola en la primera carta jugable. Auditoría con manos de 27 cartas a 360×640, 320×568, 844×390 y 390×844: 0 cartas jugables inalcanzables.
  - Pantalla final desplazable para que no se corte; fiesta del SEIS y gallo ocultos al terminar.
  - Limpieza del temporizador de pulsación larga al salir.
  - Rendimiento con CPU ×4 en Chromium sin pantalla: p50 16,7 ms, p95 66–83 ms, sin regresión clara. No es un teléfono físico.
- **Pruebas:** `npm test` 381/381, `npm run build` OK, Playwright SEIS 12/12.
- **Pendiente:** probar en un móvil real (música, vibración, compartir).

### SE-TOYS: últimas propuestas de la revisión (2026-12-13)
- **Petición:** "Sigamos": terminar lo que quedaba del documento de revisión.
- **Hecho:**
  - Reloj de turno opcional (10 s) en pasa el móvil, `danz-seis-clock-v1`. Empieza cuando la persona ve sus cartas y se reinicia tras una pausa. Al acabarse: en juego roba, en el SEIS se lo calla (gallo) y en otras elecciones decide la IA. Avisa con un tic en los 3 últimos segundos.
  - Grito del SEIS personalizable en ESTILO, `danz-seis-shout-v1`. Hay 6 frases, desbloqueadas por victorias, SEIS perfecto y logros. Sale en la fiesta del SEIS y en el botón de cantar.
  - Juguetes en el tapete: vinilo con scratch, vaso que tintinea y bola de discoteca. Solo hacen sonido y animación, nunca tocan la partida. Se ocultan en pantallas de menos de 700 px de alto.
  - Especiales holográficos: más o menos 1 de cada 6 especiales sale con brillo; es solo estético y cambia en cada partida.
  - Nada de esto se aplica a la partida con premio ni a su repetición en el servidor.
- **Pruebas:** `npm test` 382/382, build correcto, Playwright SEIS 12/12. Con un script de navegador se comprobó que el reloj pasa el turno al llegar a 0 (390×844, 360×740, 320×568).
- **Pendiente:** probar sonidos y juguetes en un móvil real.

### SE-LOBBY, SE-A11Y y SE-LEARN (2026-12-13)
- **Petición:** «Haz las otras dos y después fusiona» (accesibilidad y tutorial jugable). El hilo de menús pidió además pasar el menú previo del SEIS al `ArcadeLobby` común (PR 155, ya en main).
- **Menú:** el SEIS usa `ArcadeLobby`. La portada muestra JUGAR AHORA con la última configuración y el botón CAMBIAR abre un panel con los modos (Contra la IA, Pasa el móvil, Aprende con Yeppo, Reto del día) y todos los ajustes: rivales, nivel, premio, jugadores, parejas, reloj, reglas de casa, duración, estilo y logros. No se tocó `ArcadeMenu` ni la portada.
- **Accesibilidad:**
  - axe-core en el menú, el panel, la mesa, la pantalla de pasa el móvil y la mano: 0 fallos. Quedan comprobaciones de contraste sin resolver por los degradados, que se revisaron a ojo en las capturas.
  - Texto mínimo de 11 a 12 px en rivales, estado y color de la mesa.
  - Roles correctos en la mano y en los abanicos de cartas.
  - El aviso del turno se anuncia al lector de pantalla.
  - Foco visible en cartas y juguetes.
  - Movimiento reducido también en los juguetes.
  - El color de la mesa ya no tapa la guía en pantallas bajas.
  - Los colores ya iban con forma propia (pip), así que no dependen solo del color.
- **Aprende con Yeppo:** es una partida guiada contra 1 rival fácil con la mesa básica. Yeppo da 8 pistas según lo que pasa: jugar, confirmar, robar, especiales, cambio de color, turno del rival, dos cartas y el SEIS. Cada pista se retira al hacerla. Es el modo por defecto para quien no ha jugado nunca, y la presentación de diapositivas sigue en el botón «?».
- **Pruebas:** `npm test` 382/382, build correcto, Playwright SEIS 12/12 y biblioteca ARCADANZ. Una partida guiada completa jugada por script terminó en victoria, con las 7 pistas vistas.

### SE-VUELTA: vuelta a fondo programada (2026-12-13, 11:00, sin fusionar)
- **Petición:** «continua mejorando todo lo que veas posible… déjame para aprobar las propuestas… sin mergear nada».
- **Prueba de estrés:** 3.000 partidas automáticas (solitario, pasa el móvil y parejas, con todas las combinaciones de reglas de casa). Ninguna se bloquea, ninguna acción se rechaza y no se duplica ninguna carta. Se añade `tests/seis-fuzz.test.ts`, con 210 mesas en cada `npm test`.
- **Hallazgo:** «Barra libre» no acortaba las partidas, las alargaba: la mediana pasaba de 49 a 97 turnos y algunas llegaban al tope de 500. Ahora roba como mucho 6 cartas (antes 12) y el texto dice «partidas más largas y más crueles». Con 6, la mediana es de 80 turnos. Pendiente de aprobación de la persona.
- **Fallo corregido:** cuando un rival de la IA tenía que descartar, sus cartas se veían un instante en la zona de elección y tu mano desaparecía. Ahora solo se muestran cuando te toca a ti.
- **Menú:** recuerda la última configuración (modo, rivales, nivel, premio, duración, jugadores, nombres y parejas) en `danz-seis-setup-v1`. «Aprende con Yeppo» no se recuerda.
- **Final de partida:** botones REVANCHA (o «Revancha · misma gente» o «Repetir el reto») y CAMBIAR MESA. Si la revancha con premio no se puede preparar, vuelve al menú con el aviso.
- **Estadísticas** en el panel (`danz-seis-stats-v1`): partidas, victorias y porcentaje, mejor racha, victoria más rápida, SEIS cantados, especiales jugadas, cartas robadas y mesas en pasa el móvil.
- **Pulido:** las pantallas superpuestas quedan por encima de los juguetes, los bocadillos y la onda de color, y el botón principal de esas pantallas destaca en lima.
- **Pruebas:** `npm test` 383/383, build correcto, Playwright SEIS y biblioteca 33/33. Una partida completa por script con revancha, sin errores en la consola.

### CO-2: DANZ Collecta 2.0 (2026-12-19, rama `claude/project-thread-522408`, sin fusionar)
- **Petición:** «En el danzcollecta está de locos… dale una vuelta, revisa los juegos similares del sector y sácame una batería de propuestas» y, tras ver las 16 propuestas, «Hazlas».
- **Arena (motor):** siete pistas simétricas con mecánica propia (Pista principal, Almacén con cintas, Cabina DJ con anillo que cambia de sentido, Barra mojada que resbala, Taquillas que teletransportan, Backstage con puertas cada 4 s, Escenario con focos que caen tras aviso). Rotación por ronda o pista fija.
- **Mejoras nuevas:** zapatillas, patada, guante (lanzar disco), mando (detonar) y la maldición «resaca» (mandos al revés, pies de plomo, se te caen los discos u onda corta), que se pasa al rival por contacto.
- **Muerte súbita:** en los últimos 15 s la limpieza cierra la pista en espiral por parejas simétricas. **Revancha:** quien cae lanza discos desde la grada 10 s; si el otro cae, vuelve a pista (una vez por ronda).
- **Reglas a medida:** rondas 1/3/5, 60/90/120 s, mejoras todas/clásicas/ninguna, muerte súbita y revancha. Las reglas clásicas siguen siendo el valor por defecto del motor; el menú propone las nuevas.
- **Contra la máquina:** tres dificultades (Becario, Encargado, Jefe de sala). El bot planifica el resbalón, evita taquillas y puertas cerradas, ve venir el cierre, usa el mando y juega desde la grada.
- **Turno de noche:** 20 noches en 5 locales con un jefe que empieza con mejoras; 3 estrellas por noche (ganar, sin perder ronda, cajas). **Reto diario:** pista, semilla y rival iguales todo el día; mejor tiempo local.
- **Look:** seis personajes (Seguridad, Yeppo y cuatro nuevos dibujados por código: Camarera, DJ, Técnico de luces, Relaciones públicas), seis colores y tres bailes de victoria. **Editor:** pista propia con código para compartir (p. ej. `DZ-3-CF`).
- **Sensación:** bucle de club sintetizado (Web Audio, sin archivos) que acelera con el cierre, efectos, rótulos flotantes, vibración de cámara al caer y zoom al ganador; estadísticas al final (discos, cajas, mejoras, cadena, vueltas desde la grada). Respeta movimiento reducido.
- **Persecución:** cuatro mapas (Club, Ropero con cortinas, Cocina con puertas de vaivén, Parking con túnel), objetos (cono, pase VIP, foco) y la variante «Marrón caliente».
- **Menú:** se conserva el lobby aprobado; se añaden los modos Turno de noche y Reto diario y las secciones Pista/Mapa, Reglas, Look y Mandos en «Modo y ajustes».
- **No hecho:** 4 jugadores (en un móvil con un jugador en cada extremo no caben cuatro mandos; necesita tablet o mandos físicos) y la voz de presentador (se usan rótulos en pantalla). Quedan en `BANCO_DE_IDEAS.md`.
- **Pruebas:** `npm test` (incluye 14 nuevas de pistas y 6 de mapas de Persecución), build correcto y Playwright de Collecta, biblioteca y solitario en móvil, tablet y escritorio. Sin prueba en dispositivo físico ni medición de FPS real.
- **Variedad de mapas (19/12, «Los mapas son TODOS el mismo no? Dale variedad»):** cada pista tiene ya su propio plano en vez de la rejilla de altavoces común: Almacén con estanterías largas, Cabina con pista abierta y mesa de DJ alargada, Barra con una barra que parte el local y mesas altas, Taquillas con pasillos de taquillas, Backstage con muros y puertas, Escenario con torres de truss en diagonal. La Pista principal conserva la rejilla original. Cada una tiene suelo, muro exterior, piezas fijas y cajas rompibles propias (cajas de cartón, cajas de cerveza, bolsas de deporte, amplis). Todos los planos son simétricos, conectados y dejan libres las salidas. El editor de pista propia elige plano y el código lo incluye (`DZ-3-CF-4`; los códigos antiguos cargan la pista principal). Persecución: cada mapa tiene su suelo (moqueta, azulejo de cocina, asfalto con plazas pintadas) y sus rótulos.
- **Crew ajustada a los planos:** no espera encima de cintas ni del anillo, calcula el tiempo real del resbalón y no suelta discos a mitad de resbalón. En simulación (40 partidas por pista contra un rival quieto) no muere por sus propios discos en seis pistas y 3 de 40 en Escenario. Objetivos de cajas de Almacén y Backstage en la campaña bajados para que sigan siendo alcanzables.
- **Revisión a fondo (20/12, «continúa mejorando todo lo que veas posible»):** cada disco marca en su color las casillas que alcanzará durante sus últimos 0,7 s (no en discos de mando ni en discos deslizando); vibración corta en Android al caer, coger mejora, volver de la grada y en Persecución al pillar (se puede quitar en Reglas; nunca con movimiento reducido); un ritmo distinto por pista y por mapa (tempo, bajo, melodía y charles); botón para compartir el resultado del reto diario (hoja del sistema o copiar); el suelo, muros y piezas fijas se dibujan una vez por ronda y solo se redibujan cajas y vallas al cambiar, para ir más ligero en móviles lentos. Propuestas que necesitan aprobación en el documento de revisión enlazado en el hilo.
- **Propuestas aprobadas («Sigamos», 20/12):** desbloqueables con estrellas de la campaña (Limpieza 15★, El Promotor 40★, colores Plata 5★ y Oro 25★, bailes Palmas 10★ y Paso lunar 30★; todo lo anterior sigue libre); ayuda de la casa opcional tras 3 derrotas en una noche (3 discos y zapatillas para P1, sin quitar estrellas); veto de una pista por jugador en la rotación del duelo; Persecución al mejor de 3, donde quien pierde una ronda recarga el sprint en 1,8 s en vez de 3 s (versión sencilla de «mejora entre rondas», sin pantalla de elección); Primera noche guiada en 5 pasos (moverse, soltar disco, apartarse, coger mejora, ganar) con la crew quieta hasta el último paso y ronda de 120 s. Pendiente de decisión: clasificación entre amigos (necesita Supabase) y 4 jugadores en tablet.
- **Hasta 4 en pista («Adelante», 20/12):** el motor de Arena admite 2, 3 o 4 jugadores (salidas en las cuatro esquinas; si dos van a la misma casilla, ninguno entra; la maldición pasa entre cualquier pareja; la revancha solo existe a dos; con 3 o más gana el último en pie o, al acabar el tiempo, el que más ha cobrado). En Reglas → «Jugadores en pista» se añade 1 o 2 de la crew (Crew 3 cian, Crew 4 naranja) que juegan con el bot. Los mandos humanos siguen siendo P1 y P2; 4 humanos a la vez en tablet no está hecho. Funciona también en móvil. Probado: npm test 463/463, build y Playwright de Collecta 93/93; captura en tablet sin errores. Sin prueba en dispositivo físico.
- **Clasificación entre amigos (aprobada «Sí, aplícala», 20/12):** en Reto diario → HOY aparece «Crews»: escribes un alias, aceptas el aviso y creas una crew (código de 6 letras) o entras con el de un amigo. La tabla muestra el mejor reto ganado de hoy de cada miembro (tiempo, estrellas, intentos). Solo se sube un reto ganado y solo si estás en una crew. Servidor: `supabase/migrations/20261220120000_collecta_daily_crews.sql` (tablas en danz_private sin acceso directo, funciones para miembros con cuenta; 20 por crew, 5 crews por persona, 3 creadas; resultados borrados a los 8 días; crews vacías o sin actividad 60 días se borran). Estado de la aplicación en Supabase: ver PR. Probado: npm test 466/466, build y Playwright (crews en móvil, tablet y escritorio; solitario y biblioteca 36/36). Sin prueba con cuentas reales.

### CO-3D: DANZ Collecta en 3D (2026-12-24, rama `claude/project-thread-522408`, sin fusionar)

- **Antes:** pista 2D que en vertical ocupaba cerca de un tercio de la pantalla, personajes muy pequeños y Persecución casi vacía.
- **Ahora:** Arena, solitario y Persecución se dibujan en 3D con el estilo de la portada (tinta negra, luz de club). En vertical la pista se gira y llena el hueco entre los mandos; en solitario la cámara sigue a P1; en Persecución encuadra a los dos. Las 7 pistas y los 4 mapas tienen suelo, piezas, cajas y luces propias, con público y escenario.
- **Sin cambios:** portada, modos, rutas, reglas, colisiones y mandos opuestos. Al girarse la pista, cada mando sigue la vista de su jugador (mismo reparto que ya se usaba en apaisado).
- **Respaldo:** sin WebGL, o si se pierde el contexto gráfico, se abre la pista 2D anterior, que se conserva. Cada versión se descarga solo si hace falta.
- **Código:** `src/arcade/collecta3d/`, `arena/loadStage.ts`, `chase/loadStage.ts`, `arena/looks.ts`.
- **Comprobado en navegador:** lógica 542/542, Collecta 87/87 (escritorio, tableta y móvil emulados), sin conexión 4/4.
- **Por comprobar:** fluidez, temperatura y lectura en móviles físicos. Marcador de crews: la migración de Supabase sigue sin aplicar.
- **Tras la revisión por especialidades (24/12):** personajes 3D en LOOK y en la ficha de partida (el ganador celebra), miniaturas de modos sacadas del juego 3D y ajuste «Imagen del juego: 3D / ARCADE RETRO» (la pista 2D anterior; mismas reglas).
- **Corregido:** en 9 de 60 retos diarios no había cajas suficientes para la tercera estrella sin perder ronda. La meta depende ahora de la pista y Almacén pasa de 4 a 8 cajas (cambia su trazado también en campaña). La ayuda dice las rondas reales de la partida y ya no repite el título.
- **Jefes de Turno de noche (24/12):** cinco cuerpos 3D, entrada con primer plano y un truco propio cada uno, siempre con 1,3 s de aviso en el suelo: Paco (catenaria), La Carretillera (barre tu fila), El Barman (copas que invierten los mandos), La Road Manager (dos discos a tu lado) y El Promotor (todos). También en arcade retro, con dibujo plano. Código en `arena/boss.ts`.
- **Corregido con los jefes:** la crew difícil se dejaba encerrar en Almacén en la primera jugada; y la noche elegida podía perderse al abrir la partida, que empezaba como partida libre.
- **Comprobado:** lógica 551/551 y Collecta 96/96 en navegador emulado. La dificultad solo se ha medido con máquinas, no con personas.
- **Finales de ronda (25/12, pedido por el propietario):** tras un empate llega una ronda de oro de 25 s, sin cajas ni revancha y con la limpieza desde los 10 s (se puede quitar en Reglas); la cámara 3D se cierra con cada anillo de limpieza; y la última caída se repite a cámara lenta con botón SALTAR (no sale con movimiento reducido ni en arcade retro). Código en `arena/replay.ts` y `goldenRound` del motor.
- **Comprobado (25/12):** lógica 558/558 y Collecta 99/99 en navegador emulado. En simulación la ronda de oro se resuelve casi siempre; en Cabina DJ empató la mitad entre máquinas y se repetiría.
- **Persecución contra la máquina (25/12, decisión del coordinador del proyecto, pendiente de que el propietario la pruebe):** en MAPA se elige rival: otra persona o la máquina (Becario, Encargado, Jefe de sala). Solo mando de P1. La máquina respeta las mismas velocidades, no ve a quien lleva el pase VIP y espera un momento tras recibir la factura. Código en `chase/bot.ts`.
- **Regla del tiempo en PASA EL MARRÓN (25/12, decisión del coordinador, pendiente del propietario):** en duelo y contra la máquina gana quien menos tiempo lleve la factura en 60 s. Por capturas la diferencia nunca pasaba de un punto, porque los papeles se turnan. Quien empieza persiguiendo parte con desventaja; ese papel cambia en cada partida. MARRÓN CALIENTE no cambia.
- **Comprobado (25/12):** lógica 564/564 y navegador emulado 108/108. La dificultad está medida con una persona simulada, no con personas.

## DANZPORTER ronda 16, 20/12

| ID | Petición | Estado / siguiente acción |
| --- | --- | --- |
| K30 | Obstáculos 3D invisibles (fallo de PR 152) | Corregido en la rama `claude/project-thread-pvrvjy`, pendiente de aprobar y mergear. |
| K31 | ONDA, rebufo, calado, chispas por nivel | Implementado y probado en navegador; falta prueba en móvil. |
| K32 | RETO DEL DÍA, resumen de carrera, vibración | Implementado y probado en navegador; vibración sin probar en Android real. |


## DANZPORTER v10: pantalla completa y derrape, 24/12

Rama `claude/project-thread-bx5zzi`, pendiente de que el propietario la pruebe en el móvil y la apruebe. No está en producción.

| ID | Petición | Estado / siguiente acción |
| --- | --- | --- |
| K33 | Carrera a pantalla completa con los mandos encima (un jugador, 3D o primera persona) | Implementado y probado en navegador a 390×844, 844×390 y 320×568. DUELO y PISTA COMPLETA conservan el tablero enmarcado. Falta probar en teléfono físico. |
| K34 | Vista trasera (PERSECUCIÓN) por defecto | Implementado. Las preferencias guardadas con RALLY ISOMÉTRICA pasan una sola vez a PERSECUCIÓN; si después se elige RALLY, se respeta. Para revertir: `camera` en `preferences.ts`. |
| K35 | Derrape que compense | Implementado. Girar fuerte sin derrapar resta velocidad (`TYRE_SCRUB`), el derrape se bloquea a un lado y al soltar empuja. Rivales de Crew Race más rápidos (`CREW_PACE.race`); la carrera por copas mantiene su escala. |
| K36 | Cruces de LA CUESTA y EL OCHO: el kart desaparecía bajo la pista de arriba | Corregido: el talud de LA CUESTA se abre como un puente y el tablero se recorta mientras pasas por debajo. |

- **Medido con pilotos simulados** (misma línea por el centro, sin objetos): antes, sin derrapar se ganaban 10 de 14 Crew Race (7 circuitos, dos sentidos). Ahora 2 de 14 sin derrapar y 11 de 14 derrapando. Un piloto perfecto simulado no es una persona: la dificultad hay que confirmarla jugando.
- **Marcas:** no se borran récords, fantasmas ni reto del día. Con la física nueva cambian los tiempos, y las medallas se calculan contra LA CREW con la misma física.
- **Gráficos:** cielo de día y atardecer, asfalto más claro, partículas redondas a la altura de la pista, arcos y carteles por encima de la cámara, rivales translúcidos cuando tapan tu kart. Con movimiento reducido no hay inercia, sacudida ni zoom de cámara.
- **Sin probar:** teléfono físico, FPS y multitáctil real.

## DANZPORTER v11: sello de club, 24/12

Segunda ronda en la misma rama y el mismo PR 171, pedida tras ver LA FUGA («el juego debe verse así»). Pendiente de prueba en móvil y aprobación.

| ID | Petición | Estado / siguiente acción |
| --- | --- | --- |
| K37 | Mismo aspecto 3D que LA FUGA y DANZ Collecta | Implementado en `look3d.ts`: luz de cómic en tres pasos, contorno de tinta, borde crema en los karts, raíl de neón, pista de baldosas que late a 127 BPM y horizonte propio por circuito. Público con las caras recortadas de la crew. |
| K38 | NOCHE DE CLUB por defecto | Implementado. DÍA guardado de antes pasa una sola vez a la noche; si después se elige DÍA, se respeta. Para revertir: `venue` en `preferences.ts`. |
| K39 | VINILOS en Crew Race y DUELO | Implementado. +0,6 % de velocidad punta cada uno, máximo 10; un golpe fuerte, un charco o una onda tiran 3. Se apagan con OBJETOS. No existen en CONTRARRELOJ ni en MODO CARRERA, así que las marcas no cambian. |
| K40 | Presentación de salida y turbo con palabra | Implementado: la cámara gira desde la cara del piloto durante la cuenta atrás. Con movimiento reducido no gira. |
| K41 | Modo retro dentro del juego | El dibujo 2D que ya existía se ofrece como RETRO 2D en AJUSTES > Gráficos. |

- **Balance simulado** con vinilos: 1 de 14 Crew Race sin derrapar y 11 de 14 derrapando.
- **Coste por fotograma** en dos escenas (muelle y vinilo): llamadas de dibujo parecidas (de 366-581 a 409-520) y cerca del doble de triángulos (unos 300.000). FPS en teléfono real sin medir.

**Panel de expertos simulado: sugerencias para después, sin hacer y sin decidir**

- **Arte:** llevar el sello de club al menú, el garaje y la pantalla de resultados, que siguen con el aspecto anterior; podio 3D al terminar.
- **Personajes:** la crew como pilotos seleccionables, con sus caras, en lugar del casco liso.
- **Diseño de juego:** atajos con riesgo en cada circuito y un reto semanal con el mismo circuito para todos.
- **Rendimiento:** medir FPS en dos o tres teléfonos reales antes de añadir más detalle.
- **Comunidad:** carrera en línea contra fantasmas de otros socios y, si se aprueba, DANZPOINTS con validación en servidor.

## LA QUE HAS LIAO, JACK · LA FUGA, 24/12

| ID | Petición | Estado / siguiente acción |
| --- | --- | --- |
| J20 | Revolución de Jack, gráfica y jugable (petición del 24/12) | Modo nuevo **LA FUGA** implementado, probado en navegador y aprobado para fusionar el 25/12. |
| J21 | Todo el juego con el aspecto 3D de LA FUGA (petición del 24/12, tarde) | Clásico, Laberinto, Reto del día y partidas de competición se dibujan en 3D (`JackBoard.tsx`, `board.ts`); reglas de `src/snake.ts` sin cambios. |
| J22 | Clasificación online de LA FUGA | Propuesta, sin hacer. Hoy el récord es local y no da DANZPOINTS. |
| J23 | Modo arcade retro | **ARCADE RETRO**: el Clásico en 2D con monitor de tubo; mismas reglas y mismo récord. El 2D también es el respaldo si no hay WebGL. |
| J24 | DANZ-APP-3: error al volver de segundo plano | Corregido: si el móvil pierde el contexto gráfico, la partida queda en pausa y la escena se reconstruye. |

- **LA FUGA:** ocho salas en 3D (Three.js). Se recoge a la crew, se enchufa en cada equipo y cada uno enciende la sala y añade una capa de música sintetizada. El técnico de la portada tira de la cola; rodearlo con el cable lo enreda. Objetos: cerezas (sobrecarga), cinta, birra e imán. Eventos: apagón, tanda de crew y cubatas al suelo. Tres fusibles.
- **Código:** reglas puras y con semilla en `src/arcade/jack/engine.ts`, salas en `rooms.ts`, escena en `stage3d.ts`, sonido en `audio.ts`. La cabeza del técnico (`public/arcade/jack/tecnico-head.webp`) es un recorte sin retocar de la portada aprobada, que no cambia.
- **Modo por defecto:** LA FUGA; se recuerda el último elegido (`danz-jack-mode-v1`).
- **Hugging Face y Context7:** no se consultaron; no se generó ninguna imagen ni audio con modelos.

### Jack visto por expertos (24/12): propuestas sin hacer, por prioridad

Revisión hecha por Claude con la mirada de cada oficio; no hay opiniones de personas externas.

1. **Diseño de juego · FUGA DEL DÍA:** la misma semilla para todos cada día. El motor ya funciona con semilla.
2. **Competición · clasificación online de LA FUGA:** grabar los giros y repetir la partida en el servidor, como el Clásico. Necesita cambios en Supabase y decidir si da DANZPOINTS.
3. **Progresión · jacks y cables desbloqueables** por enredar al técnico o encender salas.
4. **Diseño de niveles · jefe final** en la sala 8: el técnico con carrete, tres enredos para vencerlo.
5. **Difusión · vídeo corto** del momento «¡La que has liao!» para compartir.
6. **Accesibilidad · modo tranquilo:** más lento y con cinco fusibles, sin contar para el récord.
7. **Sonido · voces de la crew** al recogerlos; hacen falta grabaciones propias.

## DROP DEFENSE · tablero 3D, nivel 4 y AFTER HOURS, 24/12

| ID | Petición | Estado / siguiente acción |
| --- | --- | --- |
| DD30 | Rehacer DROP DEFENSE con el aspecto 3D de LA FUGA (petición del 24/12) | Implementado y probado en navegador; pendiente de prueba en móvil físico y aprobación. |
| DD31 | Conservar lo anterior como modo arcade retro | El tablero de sprites sigue entero: **ARCADE RETRO**, en CAMBIAR y en la pausa. |
| DD32 | Nivel 4 y noche sin fin | **CABEZA DE CARTEL** (nivel 4, pide 6 defensas en pista) y **AFTER HOURS** al salvar una noche. |

- **Código:** modelos en `src/arcade/drop/models3d.ts`, escena en `stage3d.ts`, capa táctil en `Board3D.tsx`. Las reglas siguen en `engine.ts`; noches, estrellas y récords no cambian.
- **Iconos y portada del menú:** `public/arcade/drop/3d/`, generados con `scripts/drop-art/icons3d.mjs` desde los mismos modelos.
- **Equilibrio simulado:** dos torres pierden EL CLUB y LA NAVE aunque se mejoren todo lo posible; el AFTER acaba entre las oleadas 11 y 22 según noche y defensa.
- **Sin WebGL** se abre solo el tablero retro.
- **Hugging Face:** no se consultó; no se generó ninguna imagen con modelos.

## DESTRUCCIÓN en 3D · LA NOCHE, 24/12/2026

Petición del propietario: rehacer los juegos que admitan una revolución real, con el aspecto 3D de LA FUGA y, si acaso, lo anterior como modo arcade retro.

| ID | Petición | Estado / siguiente acción |
| --- | --- | --- |
| DX-01 | LA NOCHE: Destrucción en 3D y primera persona, 8 salas con oleadas, 4 vidas, dos jefes (LA GRAMOLA y DJ BUCLE) y un arma por sala | Aprobado por el propietario el 25/12 (PR 174). Falta anotar cómo va en móvil real. |
| DX-02 | ARCADE RETRO: el juego anterior, sin cambios, como segundo modo del menú | Implementado; conserva su récord. |
| DX-03 | Medallas por sala y récord exigente | Implementado, solo en este navegador. Sin DANZPOINTS ni clasificación online. |

- **Código:** `src/arcade/destruction/`. `rooms.ts` tiene armas, enemigos, salas y medallas; `engine.ts`, las reglas (puras y con semilla); `stage3d.ts`, `actors3d.ts`, `arsenal3d.ts` y `kit3d.ts` dibujan; `audio.ts` sintetiza música y efectos; `DestructionNight.tsx` es la partida y `DestructionHub.tsx`, el menú.
- **Récord:** solo cuenta si se empieza en la sala 1. Los casetes atacan a los 15 s y los jefes dejan de dar puntos a los 2 min para que no se pueda alargar una pelea y sumar sin fin.
- **Dificultad:** ajustada con jugadores simulados, no con personas. Puede necesitar retoques.
- **Sin probar:** móvil real, fluidez, sonido y vibración. El navegador de pruebas no tiene tarjeta gráfica.
- **Fuentes externas:** no se consultaron Hugging Face ni Context7.

## DANZPORTER v12: el sello de club fuera de la pista, 25/12

Primera sugerencia del panel de expertos, pedida con «Sigamos» al aprobar v11. Pendiente de prueba en móvil y aprobación.

| ID | Petición | Estado / siguiente acción |
| --- | --- | --- |
| K42 | Menú, garaje, taller y ajustes con el aspecto de la carrera | Implementado solo con estilos bajo `.kart-game`: los menús de los demás juegos no cambian. Se conserva la portada aprobada. |
| K43 | Podio 3D al terminar | Implementado en `KartPodium3D.tsx`: los tres primeros con su kart real, la crew detrás y confeti. En RETRO 2D o sin 3D se ve el podio plano. Con movimiento reducido es una imagen fija. |
| K44 | Resultado claro | El titular dice «¡HAS GANADO!» o tu puesto («2.º DE 4»); en DUELO, quién gana. |

## BUTANO — plataformas de escaleras y saltos (BU01), 24/12/2026, rama `feature/butano-prueba-jugable`
- **Petición:** «Haz un juego de este estilo [el de MONTAJE] y usa este que te doy de prota. El de gris», con dos fotos.
- **Estado:** implementado y probado en navegador, hasta el 25/12 solo en `/test`; ver «Entrada en la biblioteca». Independiente de MONTAJE (MO01, PR 166).
- **Fotos:** no se han subido al repositorio ni a ningún servicio de imagen. El protagonista es un dibujo propio (`src/arcade/butano/sprites.ts` y la portada).
- **Juego:** son las siete, no lleva llaves y el butanero reparte a lo bruto. Tres pantallas, cada una con su idea:
  1. LA FACHADA: cornisas torcidas, bombonas que ruedan y silban antes de bajar por una escalera, toldos que te lanzan al piso de arriba y se rompen.
  2. EL PATIO: tendederos que se mueven, la vecina apunta con la zapatilla a un círculo, gato, macetas.
  3. LA AZOTEA: cuatro llaves repartidas, colchones, bombonas a saltos y una puerta con candado.
- **Reglas:** 3 corazones con dos segundos de margen tras cada golpe y uno de vuelta al superar pantalla; barra de SUEÑO; fuente de agua (6,5 s imparable); CUERNOS (se carga saltando y barre lo cercano); 3 estrellas por pantalla; vueltas más rápidas; reto del día con semilla por fecha.
- **Técnica:** motor puro y determinista a 120 Hz, Canvas 2D sin dependencias nuevas, decorado precalculado y poses estampadas, música y efectos sintetizados con interruptor. Teclado y táctil, pausa al ocultar, perder foco o girar; movimiento reducido sin temblor, hojas ni destellos fuertes.
- **Pruebas:** `npm run build` y `npm test` 522/522 (18 nuevas, con un piloto automático que se pasa las tres pantallas). Playwright `butano` en 8 tamaños (320×568 a 1280×900, vertical y horizontal); `test-lab`, `arcade-library` y `pinball` correctos. Dos dedos a la vez comprobados con eventos táctiles emulados. Con CPU ×4, mismos tiempos por fotograma que DANZ PINBALL (mediana 16,7 ms, GPU por software). **Sin teléfono físico, FPS reales ni escucha del sonido en un dispositivo.**
- **Segunda petición (25/12):** «Quiero gráficos más estilo donkey Kong y estética del rollo. Llamémosle WiTzMi». El protagonista acepta salir, según el propietario. En código y documentos se usa solo el apodo.
- **Cambio del 25/12:** arte rehecho en píxel propio sobre un tablero de 180×282 ampliado sin suavizar: fondo negro, pocos colores, sprites escritos a mano (`sprites.ts`), tres decorados (`scenery.ts`), marcador y mandos de mueble recreativo, tipografía Press Start 2P (SIL OFL 1.1, autoalojada), música y efectos de chip, efecto de tele antigua con interruptor y portada nueva. Es el género y la época, no una copia: personajes, paletas y pantallas son propios. Motor, niveles, dificultad y récords no cambian. La versión lisa queda en el banco de ideas.
- **Pruebas del 25/12:** `npm run build` y `npm test` 524/524 (2 nuevas para los sprites). Playwright `butano` 16/16 en 8 tamaños (320×568 a 1280×900, vertical y horizontal); `test-lab`, `arcade-library` y `pinball` correctos. Dos dedos a la vez comprobados con eventos táctiles emulados. Con CPU ×4, mediana 16,7 ms por fotograma, igual o mejor que DANZ PINBALL. Nivel de sonido medido por software, sin saturación. **Sin teléfono físico, FPS reales ni escucha en un dispositivo.**
- **Entrada en la biblioteca (25/12):** «Metelo pero no la portada ni el nombre, eso lo decidiremos ahora». El juego entra en la biblioteca y en `main` con ficha sin portada (`src/arcade/butano/title.ts`). El menú usa de fondo el decorado vacío del propio juego (`escenario-v1.webp`), que no es una portada. La portada en píxel sale de `public/`: queda en el commit `07ee0f7`. Dirección `?seccion=arcade&juego=witzmi`; `juego=butano` sigue abriendo. BUTANO queda solo como nombre interno del código.
- **Nombre (25/12):** el propietario elige «¿Y LAS LLAVES?» y aprueba la portada nueva (`portada-y-las-llaves-v1.webp`), puesta en la biblioteca, el menú y `/test`.
- **Pendiente de decidir:** dificultad tras jugarlo en un teléfono.

