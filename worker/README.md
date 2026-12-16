# Agente de IA del portfolio

Backend del chatbot del portfolio: un **Cloudflare Worker** que responde preguntas sobre Ezequiel con **Gemini** (plan gratis).
Si la IA no está disponible, el frontend usa las respuestas fijas de `src/i18n`.

Las reglas de comportamiento están en [REGLAS_AGENTE.md](REGLAS_AGENTE.md).

## Cómo funciona un pedido

```
POST /chat
  → ruta y origen (CORS)          http/manejarPedido.js, http/cors.js
  → método y cuerpo JSON          http/manejarPedido.js
  → validación                    validacion.js
  → rate limiting por visitante   limites.js
  → caché (solo preguntas fijas)  cache.js
  → contexto + prompt             conocimiento/construirContexto.js, prompt.js
  → Gemini                        proveedor/gemini.js
  → filtrado de acciones          acciones.js
  → métricas anónimas             metricas.js
```

`chat.js` coordina el flujo sin saber nada de HTTP; `index.js` solo conecta las dependencias reales.

## Contrato

**Pedido**

```json
{ "idioma": "es", "mensaje": "¿Sabe Django?", "historial": [{ "rol": "usuario", "texto": "..." }, { "rol": "asistente", "texto": "..." }] }
{ "idioma": "es", "preguntaFija": 0 }
```

Se manda `mensaje` (texto libre, hasta 500 caracteres) **o** `preguntaFija` (índice del botón), nunca los dos.
El historial es opcional: hasta 10 mensajes.

**Respuesta exitosa (200)**

```json
{ "ok": true, "texto": "...", "acciones": [{ "tipo": "ir_a_seccion", "valor": "proyectos" }], "fueraDeTema": false, "fuente": "ia" }
```

`fuente` es `"ia"` o `"cache"`.

**Respuesta con error**: `{ "ok": false, "motivo": "..." }`

| Estado | Motivo | Qué hace el frontend |
|---|---|---|
| 400 | `pedido_invalido` (incluye `detalle`) | Usa las respuestas fijas |
| 403 | `origen_no_permitido` | — |
| 404 | `ruta_inexistente` | — |
| 405 | `metodo_no_permitido` | — |
| 429 | `limite_usuario` | Usa las respuestas fijas |
| 503 | `cupo_agotado`, `sobrecargado`, `demora`, `bloqueado`, `error` | Usa las respuestas fijas |

## Conocimiento: una sola fuente de verdad

`npm run conocimiento` lee `src/data` y `src/i18n` del portfolio y genera `generado/conocimiento.json`.
Se ejecuta solo antes de cada `wrangler dev` y `wrangler deploy`.

- Copia **solo** campos permitidos: las referencias con teléfonos y las imágenes quedan afuera.
- Si detecta un número de teléfono, **frena el build**.
- Calcula una `version` (hash de los datos) que forma parte de la clave de caché: si cambian los datos, las respuestas cacheadas se renuevan solas.

## Puesta en marcha

```bash
cd worker
npm install
cp .dev.vars.example .dev.vars   # y completar GEMINI_API_KEY (se crea gratis en Google AI Studio)
npm run dev                      # http://localhost:8787/chat
npm test
```

Publicar:

```bash
npx wrangler login
npx wrangler secret put GEMINI_API_KEY
npm run deploy
```

## Convenciones de código

Las verifica `npm run revisar`, que falla si alguna no se cumple:

1. **Un solo `return` por función**, para poder analizar cada función de arriba hacia abajo.
2. **Condiciones con nombre**: la condición de un `if` o ternario es una variable, una llamada a una función predicado (`es…`, `tiene…`, `puede…`) o una propiedad, o la negación de alguna de ellas. Así el `if` se lee como una frase. Los predicados genéricos están en `src/utilidades/condiciones.js`.
3. **Contrato en cada función declarada y cada método**: propósito, precondiciones, parámetros y qué retorna. Si es una subtarea, el contrato dice dónde se reutiliza.
4. **Archivos por responsabilidad**, y el código repetido se extrae como subtarea.

Correrlo antes de cada commit: `npm run revisar && npm test`.

## Decisiones de diseño

- **REST sin SDK**: una sola llamada `fetch` a `generateContent`, sin dependencias y compatible con Workers.
- **Salida estructurada en lugar de function calling**: el modelo devuelve siempre un JSON con `texto`, `acciones` y `fueraDeTema`. Las acciones las ejecuta el frontend y no hace falta devolverle un resultado al modelo, así que alcanza con una sola llamada y siempre hay texto para mostrar.
- **Contexto completo, sin RAG**: los datos ocupan unos pocos miles de tokens.
- **Sin estado**: el historial lo manda el navegador; el Worker no guarda conversaciones.
- **Las preguntas fijas usan el texto del servidor y van sin historial**: así la respuesta cacheada sirve para cualquier visitante y nadie puede "envenenar" la caché.
- **Las acciones se validan dos veces**: acá contra el catálogo y de nuevo en el frontend. No existe ninguna acción sobre el formulario de contacto.
- **Rate limiting que deja pasar si falla**: un problema del limitador no debe dejar sin chat a todos.
- **Tres niveles de respaldo**: modelo principal (`gemini-3.5-flash-lite`) → modelo de respaldo (`gemini-4-hydrogen`, solo si el principal responde 429 o 503) → respuestas fijas del frontend. Cada modelo tiene su propio cupo gratis. Se eligieron midiendo: `gemini-3.8-flash` tardaba de 30 a 150 s en el plan gratis y agotó el cupo enseguida; estos dos responden en 1 a 6 s.

## Pendiente de verificar al publicar

- ~~La Cache API puede no funcionar en `*.workers.dev`~~ → **Confirmado: no funciona** en `portfolio-agente-ia.ezequiel-ortiz-dev.workers.dev` (las preguntas fijas repetidas vuelven a consultar a la IA). El chat anda igual; para recuperar el ahorro de cupo hace falta un dominio propio.
- ~~Rate limiting en el plan gratis~~ → **Confirmado**: el deploy publica el binding `LIMITE_POR_VISITANTE` (10 pedidos / 60 s).
