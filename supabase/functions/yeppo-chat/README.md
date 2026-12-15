# yeppo-chat

Cerebro de IA opcional de Yeppo. Si falta el secreto, responde
`{ "available": false }` y Yeppo sigue con su guía local del dispositivo.

## Secretos

Configurarlos solo en la función, nunca en Vite ni en el cliente:

| Secreto | Uso |
| --- | --- |
| `HF_TOKEN` | Token de Hugging Face con permiso «Make calls to Inference Providers». |
| `YEPPO_AI_MODEL` | Opcional. Modelo abierto; por defecto `meta-llama/Llama-3.1-8B-Instruct`. |

Usa los créditos gratuitos mensuales de Hugging Face Inference Providers. No
activa Endpoints dedicados ni recursos de pago. Límites internos: 12 mensajes
cada 10 minutos y 60 al día por usuario, 400 por hora en total.

## Privacidad

Solo se envían los últimos 6 mensajes de la charla (máx. 300 caracteres cada
uno). No se envía el id, correo ni perfil del usuario, y no se guarda nada.
Las preguntas de fotos, sellos, juegos, ropa, puntos, cuenta, errores y
sugerencias las sigue respondiendo la guía local, sin salir del dispositivo.

## Despliegue

```bash
supabase functions deploy yeppo-chat
supabase secrets set HF_TOKEN=…   # el valor real nunca va a Git
```
