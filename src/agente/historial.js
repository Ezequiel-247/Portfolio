// Historial que se manda a la IA para que entienda preguntas de seguimiento ("¿y en cuál usó Docker?").
// Solo cuentan las respuestas de la IA: cada una guarda la pregunta que respondió,
// así el historial siempre son pares completos pregunta → respuesta.
import { AGENTE } from './config.js';
import { tieneContenido } from './condiciones.js';

/**
 * Propósito: saber si un mensaje del chat es una respuesta de la IA.
 * Precondiciones: ninguna.
 * Parámetros:
 *   - mensaje: mensaje del chat ({ sender, text, pregunta? }).
 * Retorna: true si guarda la pregunta que respondió (solo las respuestas de la IA la tienen).
 * Subtarea reutilizada en: construirHistorial.
 */
export function esRespuestaDeLaIA(mensaje) {
    const deLaIA = tieneContenido(mensaje.pregunta);
    return deLaIA;
}

/**
 * Propósito: recortar un texto al largo máximo que acepta el Worker en el historial.
 * Precondiciones: `texto` es string.
 * Parámetros:
 *   - texto: el texto a recortar.
 * Retorna: el texto, con como mucho AGENTE.largoMaximoTextoHistorial caracteres.
 * Subtarea reutilizada en: convertirRespuestaEnTurnos.
 */
export function recortarTexto(texto) {
    const recortado = texto.slice(0, AGENTE.largoMaximoTextoHistorial);
    return recortado;
}

/**
 * Propósito: convertir una respuesta de la IA en los dos turnos del historial.
 * Precondiciones: el mensaje es una respuesta de la IA (esRespuestaDeLaIA).
 * Parámetros:
 *   - mensaje: { text, pregunta }.
 * Retorna: [{ rol: 'usuario', texto }, { rol: 'asistente', texto }].
 * Subtarea reutilizada en: construirHistorial.
 */
export function convertirRespuestaEnTurnos(mensaje) {
    const turnos = [
        { rol: 'usuario', texto: recortarTexto(mensaje.pregunta) },
        { rol: 'asistente', texto: recortarTexto(mensaje.text) },
    ];
    return turnos;
}

/**
 * Propósito: armar el historial a enviar al Worker a partir de los mensajes del chat.
 * Precondiciones: ninguna.
 * Parámetros:
 *   - mensajes: lista de mensajes del chat.
 * Retorna: los últimos AGENTE.paresMaximosHistorial pares, como [{ rol, texto }].
 *   Los saludos, avisos y respuestas fijas no entran.
 */
export function construirHistorial(mensajes) {
    const historial = mensajes
        .filter(esRespuestaDeLaIA)
        .slice(-AGENTE.paresMaximosHistorial)
        .flatMap(convertirRespuestaEnTurnos);
    return historial;
}
