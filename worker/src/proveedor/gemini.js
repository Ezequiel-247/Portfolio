// Único archivo que conoce Gemini. Si se cambia de proveedor, solo se reemplaza este archivo
// manteniendo el mismo contrato de consultarModelo.
// API: POST /v1beta/models/{modelo}:generateContent (REST, sin SDK, para que funcione en Workers).
import { MODELO } from '../config.js';
import { esObjetoPlano, tieneContenido } from '../utilidades/condiciones.js';

const URL_BASE = 'https://generativelanguage.googleapis.com/v1beta/models';

const ROLES_GEMINI = { usuario: 'user', asistente: 'model' };

// finishReason que indican que la respuesta fue bloqueada por seguridad o políticas.
const FINALES_BLOQUEADOS = ['SAFETY', 'BLOCKLIST', 'PROHIBITED_CONTENT', 'SPII', 'RECITATION'];

// Formato de salida obligatorio: así el modelo siempre devuelve texto, acciones y la marca de fuera de tema.
const ESQUEMA_SALIDA = {
    type: 'OBJECT',
    properties: {
        texto: { type: 'STRING' },
        acciones: {
            type: 'ARRAY',
            items: {
                type: 'OBJECT',
                properties: {
                    tipo: { type: 'STRING' },
                    valor: { type: 'STRING', nullable: true },
                },
                required: ['tipo'],
            },
        },
        fueraDeTema: { type: 'BOOLEAN' },
    },
    required: ['texto', 'acciones', 'fueraDeTema'],
};

const CONFIGURACION_SEGURIDAD = [
    'HARM_CATEGORY_HARASSMENT',
    'HARM_CATEGORY_HATE_SPEECH',
    'HARM_CATEGORY_SEXUALLY_EXPLICIT',
    'HARM_CATEGORY_DANGEROUS_CONTENT',
].map((category) => ({ category, threshold: 'BLOCK_MEDIUM_AND_ABOVE' }));

/**
 * Propósito: convertir el historial y el mensaje nuevo al formato `contents` de Gemini.
 * Precondiciones: el historial ya fue validado (roles 'usuario' o 'asistente').
 * Parámetros:
 *   - historial: arreglo de { rol, texto }.
 *   - mensaje: el mensaje nuevo del usuario.
 * Retorna: arreglo de { role, parts: [{ text }] }, terminando con el mensaje nuevo.
 * Subtarea reutilizada en: construirCuerpoGemini.
 */
export function convertirHistorialAContents(historial, mensaje) {
    const contents = [...historial, { rol: 'usuario', texto: mensaje }].map((item) => ({
        role: ROLES_GEMINI[item.rol],
        parts: [{ text: item.texto }],
    }));
    return contents;
}

/**
 * Propósito: armar el cuerpo del pedido a generateContent.
 * Precondiciones: los parámetros ya fueron validados.
 * Parámetros:
 *   - consulta: { instruccionSistema, historial, mensaje, nivelRazonamiento }.
 * Retorna: el objeto a enviar como JSON.
 * Subtarea reutilizada en: consultarModelo.
 */
export function construirCuerpoGemini(consulta) {
    const cuerpo = {
        systemInstruction: { parts: [{ text: consulta.instruccionSistema }] },
        contents: convertirHistorialAContents(consulta.historial, consulta.mensaje),
        generationConfig: {
            maxOutputTokens: MODELO.tokensMaximosRespuesta,
            responseMimeType: 'application/json',
            responseSchema: ESQUEMA_SALIDA,
            thinkingConfig: { thinkingLevel: consulta.nivelRazonamiento },
        },
        safetySettings: CONFIGURACION_SEGURIDAD,
    };
    return cuerpo;
}

/**
 * Propósito: saber si un estado HTTP indica que se agotó el cupo del plan.
 * Precondiciones: ninguna.
 * Parámetros:
 *   - estado: código HTTP de la respuesta.
 * Retorna: true si es 429 (demasiados pedidos).
 * Subtarea reutilizada en: obtenerMotivoPorEstadoHttp.
 */
export function esCupoAgotado(estado) {
    const agotado = estado === 429;
    return agotado;
}

/**
 * Propósito: saber si un estado HTTP indica que el modelo está saturado en ese momento.
 * Precondiciones: ninguna.
 * Parámetros:
 *   - estado: código HTTP de la respuesta.
 * Retorna: true si es 503 (servicio no disponible por sobrecarga).
 * Subtarea reutilizada en: obtenerMotivoPorEstadoHttp.
 */
export function esModeloSobrecargado(estado) {
    const sobrecargado = estado === 503;
    return sobrecargado;
}

/**
 * Propósito: traducir un estado HTTP de error de Gemini a un motivo propio.
 * Precondiciones: `estado` no es 2xx.
 * Parámetros:
 *   - estado: código HTTP de la respuesta.
 * Retorna: 'cupo_agotado' si es 429; 'sobrecargado' si es 503; 'error' en cualquier otro caso.
 * Subtarea reutilizada en: consultarModelo.
 */
export function obtenerMotivoPorEstadoHttp(estado) {
    let motivo = 'error';
    if (esCupoAgotado(estado)) {
        motivo = 'cupo_agotado';
    } else if (esModeloSobrecargado(estado)) {
        motivo = 'sobrecargado';
    }
    return motivo;
}

/**
 * Propósito: saber si una parte del candidato es texto de la respuesta (y no razonamiento).
 * Precondiciones: ninguna.
 * Parámetros:
 *   - parte: elemento de `content.parts`.
 * Retorna: true si tiene texto y no está marcada como razonamiento (`thought`).
 * Subtarea reutilizada en: extraerTextoDelCandidato.
 */
export function esParteDeRespuesta(parte) {
    const deRespuesta = typeof parte?.text === 'string' && parte.thought !== true;
    return deRespuesta;
}

/**
 * Propósito: unir el texto de las partes de un candidato, sin las partes de razonamiento.
 * Precondiciones: ninguna (si el candidato no tiene partes, devuelve texto vacío).
 * Parámetros:
 *   - candidato: elemento de `candidates` de la respuesta.
 * Retorna: el texto de la respuesta.
 * Subtarea reutilizada en: interpretarRespuestaGemini.
 */
export function extraerTextoDelCandidato(candidato) {
    const texto = (candidato?.content?.parts ?? [])
        .filter(esParteDeRespuesta)
        .map((parte) => parte.text)
        .join('');
    return texto;
}

/**
 * Propósito: saber si lo que escribió el modelo trae un texto de respuesta usable.
 * Precondiciones: ninguna.
 * Parámetros:
 *   - datos: el JSON ya parseado.
 * Retorna: true si es un objeto con `texto` de tipo string y con contenido.
 * Subtarea reutilizada en: interpretarSalidaDelModelo.
 */
export function tieneTextoDeRespuesta(datos) {
    const conTexto = esObjetoPlano(datos) && typeof datos.texto === 'string' && datos.texto.trim() !== '';
    return conTexto;
}

/**
 * Propósito: convertir el JSON que escribió el modelo en la salida del agente.
 * Precondiciones: ninguna (el texto puede estar mal formado o cortado).
 * Parámetros:
 *   - texto: el JSON devuelto por el modelo, como texto.
 * Retorna: { texto, acciones, fueraDeTema } o null si no es válido.
 * Subtarea reutilizada en: interpretarRespuestaGemini.
 */
export function interpretarSalidaDelModelo(texto) {
    let salida = null;
    try {
        const datos = JSON.parse(texto);
        if (tieneTextoDeRespuesta(datos)) {
            salida = {
                texto: datos.texto.trim(),
                acciones: Array.isArray(datos.acciones) ? datos.acciones : [],
                fueraDeTema: datos.fueraDeTema === true,
            };
        }
    } catch {
        salida = null;
    }
    return salida;
}

/**
 * Propósito: saber si Gemini bloqueó el pedido o la respuesta por seguridad o políticas.
 * Precondiciones: ninguna.
 * Parámetros:
 *   - datos: JSON de la respuesta de generateContent.
 * Retorna: true si hay `promptFeedback.blockReason` o el primer candidato terminó por bloqueo.
 * Subtarea reutilizada en: interpretarRespuestaGemini.
 */
export function fueBloqueada(datos) {
    const bloqueada = tieneContenido(datos?.promptFeedback?.blockReason)
        || FINALES_BLOQUEADOS.includes(datos?.candidates?.[0]?.finishReason);
    return bloqueada;
}

/**
 * Propósito: saber si un error de fetch se debe a que se agotó el tiempo máximo.
 * Precondiciones: ninguna.
 * Parámetros:
 *   - error: el error capturado.
 * Retorna: true si es un TimeoutError o un AbortError.
 * Subtarea reutilizada en: consultarModelo.
 */
export function esErrorDeDemora(error) {
    const demora = error?.name === 'TimeoutError' || error?.name === 'AbortError';
    return demora;
}

/**
 * Propósito: interpretar una respuesta exitosa (HTTP 200) de generateContent.
 * Precondiciones: `datos` es el JSON de la respuesta.
 * Parámetros:
 *   - datos: { candidates, promptFeedback, ... }.
 * Retorna: { ok: true, salida } o { ok: false, motivo: 'bloqueado' | 'error' }.
 * Subtarea reutilizada en: consultarModelo.
 */
export function interpretarRespuestaGemini(datos) {
    let resultado;
    if (fueBloqueada(datos)) {
        resultado = { ok: false, motivo: 'bloqueado' };
    } else {
        const salida = interpretarSalidaDelModelo(extraerTextoDelCandidato(datos?.candidates?.[0]));
        resultado = tieneContenido(salida) ? { ok: true, salida } : { ok: false, motivo: 'error' };
    }
    return resultado;
}

/**
 * Propósito: consultar al modelo y devolver la salida del agente o el motivo de falla.
 * Precondiciones: el pedido ya fue validado.
 * Parámetros:
 *   - consulta: { apiKey, modelo, nivelRazonamiento, instruccionSistema, historial, mensaje }.
 *   - fetchImpl: función fetch a usar (se reemplaza en los tests).
 * Retorna: Promise con { ok: true, salida: { texto, acciones, fueraDeTema } }
 *   o { ok: false, motivo: 'cupo_agotado' | 'sobrecargado' | 'demora' | 'bloqueado' | 'error' }.
 * Nunca lanza excepciones: cualquier falla se convierte en un motivo.
 */
export async function consultarModelo(consulta, fetchImpl = fetch) {
    let resultado;
    try {
        if (!tieneContenido(consulta.apiKey)) throw new Error('Falta GEMINI_API_KEY.');
        const respuesta = await fetchImpl(`${URL_BASE}/${consulta.modelo}:generateContent`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'x-goog-api-key': consulta.apiKey },
            body: JSON.stringify(construirCuerpoGemini(consulta)),
            signal: AbortSignal.timeout(MODELO.tiempoMaximoMs),
        });
        if (respuesta.ok) {
            resultado = interpretarRespuestaGemini(await respuesta.json());
        } else {
            console.error(`Gemini respondió ${respuesta.status}.`, await respuesta.text());
            resultado = { ok: false, motivo: obtenerMotivoPorEstadoHttp(respuesta.status) };
        }
    } catch (error) {
        if (!esErrorDeDemora(error)) console.error('Falló la consulta a Gemini.', error);
        resultado = { ok: false, motivo: esErrorDeDemora(error) ? 'demora' : 'error' };
    }
    return resultado;
}
