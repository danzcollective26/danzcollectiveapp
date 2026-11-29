# Tarea 01 — 40 frases nuevas para la cola de NomeNoConEso

**Juego:** NomeNoConEso. Eres el portero de un afterhours. La gente de la cola te dice una frase al llegar a la puerta y tú decides si pasa.
Queremos más variedad de frases.

## Qué entregar
Un único archivo: `docs/bionic/entregas/01-frases-cola-nnc.json` con **exactamente** esta forma:

```json
{
  "porTipo": {
    "normal": ["...", "..."],
    "crew": ["..."],
    "escondite": ["..."],
    "vvip": ["..."],
    "influencer": ["..."],
    "hater": ["..."]
  },
  "porMotivo": {
    "sin-entrada": ["..."],
    "botella-exterior": ["..."],
    "energia-negativa": ["..."],
    "menor": ["..."]
  },
  "notas": ""
}
```

## Cuántas frases van en cada grupo (40 en total)
- `porTipo`:
  - `normal`: 8. Gente con ganas de bailar, sin problemas.
  - `crew`: 4. Trabajadores del club (luces, sonido, producción) que van con prisa.
  - `escondite`: 4. Alguien que intenta colar algo y disimula.
  - `vvip`: 4. Se creen importantes y quieren saltarse la cola.
  - `influencer`: 4. Quieren grabar contenido.
  - `hater`: 4. Vienen a criticar la música.
- `porMotivo`:
  - `sin-entrada`: 3. Excusas de quien no tiene entrada.
  - `botella-exterior`: 3. Excusas de quien trae bebida de fuera.
  - `energia-negativa`: 3. Vienen con mal humor o buscando drama.
  - `menor`: 3. Menores que intentan colarse, en tono inocente y sin nada inapropiado.

## Reglas de cada frase
- Máximo **70 caracteres**.
- Habla la persona de la cola en primera persona, dirigiéndose al portero.
- Graciosa y creíble en una cola de discoteca a las 6 de la mañana.
- Ninguna frase repetida ni casi igual a otra, ni a estos ejemplos que ya existen:
  - «Voy con el de la lista, te lo juro por el drop.»
  - «Es agua con vitamina. Lo juro con hielo.»
  - «Soy crew. El sello está torcido, no falso.»
  - «Estoy en la lista dorada, cariño.»
  - «¡Hola, familia! Os enseño la puerta.»
  - «Vengo con las expectativas bajas.»
  - «Tengo dieciocho desde ayer.»
- Cumple `docs/bionic/LEEME_BIONIC.md`.
