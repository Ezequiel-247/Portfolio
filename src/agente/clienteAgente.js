// Único archivo que habla con el Worker del agente. Nunca lanza excepciones:
// cualquier falla se devuelve como { ok: false, motivo }.
import { AGENTE, URL_AGENTE } from './config.js';
import { esObjetoPlano, esTextoConContenido, tieneContenido } from './condiciones.js';

/**
 * Propósito: saber si la consulta es una de las preguntas fijas (botones).
 * Precondiciones: ninguna.
 * Parámetros:
 *   - consulta: { mensaje } o { preguntaFija }.
 * Retorna: true si trae el índice de una pregunta fija.
 * Subtarea reutilizada en: construirCuerpoPedido.
 */
export function esPreguntaFija(consulta) {
    const fija = Number.isInteger(consulta.preguntaFija);
    return fija;
}

/**
 * Propósito: armar el cuerpo del pedido POST /chat con el formato que valida el Worker.
 * Precondiciones: trae `mensaje` o `preguntaFija`, no los dos.
 * Parámetros:
 *   - consulta: { idioma, historial, mensaje } o { idioma, preguntaFija }.
 * Retorna: el objeto a enviar como JSON. Las preguntas fijas van sin historial
 *   (el Worker usa su propio texto para poder cachear la respuesta).
 * Subtarea reutilizada en: consultarAgente.
 */
export function construirCuerpoPedido(consulta) {
    let cuerpo;
    if (esPreguntaFija(consulta)) {
        cuerpo = { idioma: consulta.idioma, preguntaFija: consulta.preguntaFija, historial: [] };
    } else {
        cuerpo = { idioma: consulta.idioma, mensaje: consulta.mensaje, historial: consulta.historial };
    }
    return cuerpo;
}

/**
 * Propósito: saber si el cuerpo de la respuesta del Worker es una respuesta válida de la IA.
 * Precondiciones: ninguna.
 * Parámetros:
 *   - datos: el JSON de la respuesta (puede ser cualquier cosa).
 * Retorna: true si trae ok: true y un texto con contenido.
 * Subtarea reutilizada en: interpretarRespuestaAgente.
 */
export function esRespuestaExitosa(datos) {
    const exitosa = esObjetoPlano(datos) && datos.ok === true && esTextoConContenido(datos.texto);
    return exitosa;
}

/**
 * Propósito: saber si el cuerpo de la respuesta del Worker explica por qué falló.
 * Precondiciones: ninguna.
 * Parámetros:
 *   - datos: el JSON de la respuesta (puede ser cualquier cosa).
 * Retorna: true si trae un `motivo` de texto.
 * Subtarea reutilizada en: interpretarRespuestaAgente.
 */
export function tieneMotivo(datos) {
    const conMotivo = esObjetoPlano(datos) && esTextoConContenido(datos.motivo);
    return conMotivo;
}

/**
 * Propósito: convertir el JSON del Worker en el resultado que usa el chat.
 * Precondiciones: ninguna (el JSON puede venir incompleto).
 * Parámetros:
 *   - datos: el JSON de la respuesta.
 * Retorna: { ok: true, texto, acciones, fueraDeTema } o { ok: false, motivo }.
 * Subtarea reutilizada en: consultarAgente.
 */
export function interpretarRespuestaAgente(datos) {
    let resultado = { ok: false, motivo: 'error' };
    if (esRespuestaExitosa(datos)) {
        resultado = {
            ok: true,
            texto: datos.texto.trim(),
            acciones: Array.isArray(datos.acciones) ? datos.acciones : [],
            fueraDeTema: datos.fueraDeTema === true,
        };
    } else if (tieneMotivo(datos)) {
        resultado = { ok: false, motivo: datos.motivo };
    }
    return resultado;
}

/**
 * Propósito: consultar al agente de IA.
 * Precondiciones: la consulta respeta los límites de AGENTE (largo del mensaje e historial).
 * Parámetros:
 *   - consulta: { idioma, historial, mensaje } o { idioma, preguntaFija }.
 *   - opciones: { url, fetchImpl } (se reemplazan en los tests).
 * Retorna: Promise con { ok: true, texto, acciones, fueraDeTema } o { ok: false, motivo }.
 *   Motivos propios del cliente: 'sin_configurar' (no hay URL) y 'sin_conexion' (falló la red,
 *   se agotó el tiempo o la respuesta no era JSON). Los demás los manda el Worker.
 */
export async function consultarAgente(consulta, opciones = {}) {
    const { url = URL_AGENTE, fetchImpl = fetch } = opciones;
    let resultado = { ok: false, motivo: 'sin_configurar' };
    if (tieneContenido(url)) {
        try {
            const respuesta = await fetchImpl(`${url.replace(/\/+$/, '')}/chat`, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(construirCuerpoPedido(consulta)),
                signal: AbortSignal.timeout(AGENTE.tiempoMaximoMs),
            });
            resultado = interpretarRespuestaAgente(await respuesta.json());
        } catch {
            resultado = { ok: false, motivo: 'sin_conexion' };
        }
    }
    return resultado;
}
