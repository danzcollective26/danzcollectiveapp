# Revisión de Claude — Tarea 01 de Bionic (29/11/2026)

**Formato:** ✓. 40 frases, todas por debajo de 70 caracteres, sin duplicados y sin copias de las que ya tiene el juego (`scripts/bionic-revisar.mjs`).

**Calidad:** 14 de 40 se pueden usar (35 %). 9 de ellas tal cual y 5 con un retoque.

## Usables
- Normal: «Vengo con la mejor vibra de toda Barcelona, pilla.»
- Normal (retoque): «Mi colega pilló el VIP… y yo vengo a verle de fondo.»
- Crew: «De luces vengo. Si falla la pista, te aviso.» (retoque: tuteo al portero)
- Crew (retoque): «Soy de barra. Traigo pases para todos, tranquilo.»
- Escondite: «Tengo algo que enseñarte… pero es muy secreto.» (retoque)
- VVIP: «No necesito cola, tengo un acceso directo confirmado.»
- Influencer: «Solo necesito un fondo guapo para mi reel.» (retoque)
- Influencer: «¿Tienes buen ángulo? Quiero hacer un TikTok aquí.» (retoque)
- Hater: «No sé por qué están tan contentos. Esto no es música de verdad.»
- Hater: «Yo esperaba algo menos... masivo y con más carácter.»
- Sin entrada: «¿Puedes mirar si mi nombre sale en alguna lista, porfa?» (retoque)
- Botella: «Es solo un poco de agua de mi ciudad, no es problema.»
- Menor: «Solo vengo con mis amigos mayores a curiosear un poco.» (retoque)
- Menor: «Mis padres dicen que solo voy hasta aquí, por si acaso.»

## Problemas encontrados
- **Tono:** demasiado plano. Le falta la chispa de las frases del juego («Es agua con vitamina. Lo juro con hielo.»).
- **Registro:** latinoamericano en vez de español de España («¿Saben dónde…?», «miren», «chicos»), y a menudo habla a un grupo en vez de al portero.
- **No respeta el grupo:** las de `escondite` no insinúan que esconden algo, y las de `energia-negativa` son tristes, no buscan drama.
- **Instrucciones rotas:** una acotación «(Pidiendo grabar)» y un «¿no?.» con doble signo.
- **Contenido delicado:** «Llevo tres días sin dormir» sugiere drogas; descartada por las reglas.

## Veredicto
- Para **humor creativo**, el modelo local rinde poco. Revisar sus frases me cuesta casi lo mismo que escribirlas.
- Sí merece la pena para trabajo **mecánico y en volumen**:
  - traducciones;
  - pasar textos a formato JSON o tablas;
  - resúmenes;
  - variantes de textos ya buenos;
  - primeras pasadas de corrección ortográfica.
- Si se quiere insistir en lo creativo, probar un modelo mayor o con mejor español (por ejemplo, Qwen o Mistral de 7–8B en Q4, que entran en 8 GB de VRAM).
