// Valores fijos del agente. Los límites salen de worker/REGLAS_AGENTE.md (sección 8).

export const RUTA_CHAT = '/chat';

export const IDIOMAS_PERMITIDOS = ['es', 'en'];

export const LIMITES = {
    // Tamaño máximo del cuerpo del pedido, en caracteres (protege antes de parsear el JSON).
    largoMaximoCuerpo: 30000,
    // Mensaje que escribe el visitante.
    largoMaximoMensaje: 500,
    // Cada mensaje del historial (las respuestas del asistente son más largas que las preguntas).
    largoMaximoTextoHistorial: 2000,
    // Cantidad de mensajes previos que se mandan al modelo.
    mensajesMaximosHistorial: 10,
    // Cantidad máxima de acciones por respuesta.
    accionesMaximas: 3,
};

export const MODELO = {
    // Tiempo máximo de espera de la respuesta del modelo.
    tiempoMaximoMs: 8000,
    // Incluye los tokens de razonamiento: si es muy bajo, la respuesta se corta.
    tokensMaximosRespuesta: 2048,
    // Principal: el más rápido del plan gratis y casi sin razonamiento (gasta menos cupo).
    modeloPorDefecto: 'gemini-3.5-flash-lite',
    nivelRazonamientoPorDefecto: 'MINIMAL',
    // Respaldo: se usa solo si el principal responde 429 (sin cupo) o 503 (saturado).
    // Cada modelo tiene su propio cupo gratis, así que el respaldo también suma capacidad.
    modeloRespaldoPorDefecto: 'gemini-4-hydrogen',
    nivelRazonamientoRespaldoPorDefecto: 'LOW',
};

export const CACHE = {
    // Las respuestas de las preguntas fijas se guardan una semana.
    // Igual se renuevan solas cuando cambian los datos, porque la versión es parte de la clave.
    segundosDeVida: 7 * 24 * 60 * 60,
    origenClaves: 'https://cache.agente-portfolio.interno',
};
