# Bolos de DANZ Studio en Noches

DANZ Studio (`danzcollective26/danz-studio`) envía aquí los bolos que un administrador ha
publicado. Se guardan en `danz_nights` y salen en la pestaña Noches.

## Contrato, versión 1

`POST /functions/v1/studio-nights` con la cabecera `x-studio-token` y
`verify_jwt` desactivado. La clave vive solo en el Vault de danz-studio (`studio_noches_token`);
aquí se guarda su huella SHA-256 en `danz_private.studio_nights_key`. Para cambiarla: clave nueva
allí y huella nueva aquí.

```json
{ "version": 1, "nights": [{ "id": "uuid", "title": "Bolo", "starts_at": "ISO", "ends_at": null, "place": "Sala", "all_day": false }] }
```

- `nights` es siempre la lista **completa** de bolos publicados (máximo 500), no solo los cambios.
- Los que faltan en la lista vuelven a borrador y dejan de verse. Una lista vacía los oculta todos.
- `all_day` se muestra como «hora por confirmar».
- Una fila mal formada rechaza el envío entero (400) y no cambia nada.
- Solo se guardan título, fechas y lugar. Cartel, entradas, line-up, dirección y ciudad se ponen
  en esta base de datos y ningún envío los pisa.
- Una noche marcada aquí como `cancelled` sigue cancelada mientras esté en la lista.
- Las noches escritas a mano no se tocan.
