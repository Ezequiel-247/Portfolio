// Forma de los mensajes del chat:
// { sender: 'user' | 'bot', text, botones: [{ texto | clave, href, descarga? }], pregunta? }
// `pregunta` solo la tienen las respuestas de la IA (ver historial.js).
import { esTextoConContenido, tieneContenido } from './condiciones.js';

/**
 * Propósito: saber si se puede mandar un mensaje escrito a la IA.
 * Precondiciones: ninguna.
 * Parámetros:
 *   - estado: { iaDisponible, escribiendo, mensaje }.
 * Retorna: true si la IA está disponible, no hay otra respuesta en curso y el mensaje tiene texto.
 * Subtarea reutilizada en: useChatbot (enviarMensaje).
 */
export function puedeEnviarMensaje(estado) {
    const puede = estado.iaDisponible && !estado.escribiendo && esTextoConContenido(estado.mensaje);
    return puede;
}

/**
 * Propósito: crear un mensaje del usuario.
 * Precondiciones: ninguna.
 * Parámetros:
 *   - texto: lo que escribió o eligió el usuario.
 * Retorna: el mensaje.
 * Subtarea reutilizada en: useChatbot.
 */
export function crearMensajeDelUsuario(texto) {
    const mensaje = { sender: 'user', text: texto, botones: [] };
    return mensaje;
}

/**
 * Propósito: crear un mensaje del bot que no viene de la IA (saludo, aviso o respuesta fija).
 * Precondiciones: ninguna.
 * Parámetros:
 *   - texto: el texto del mensaje.
 *   - botones: botones a mostrar debajo (opcional).
 * Retorna: el mensaje.
 * Subtarea reutilizada en: useChatbot y crearRespuestaFija.
 */
export function crearMensajeDelBot(texto, botones = []) {
    const mensaje = { sender: 'bot', text: texto, botones };
    return mensaje;
}

/**
 * Propósito: crear la respuesta de la IA, guardando la pregunta para el historial.
 * Precondiciones: ninguna.
 * Parámetros:
 *   - texto: la respuesta de la IA.
 *   - botones: botones que generaron sus acciones.
 *   - pregunta: lo que preguntó el usuario.
 * Retorna: el mensaje.
 * Subtarea reutilizada en: useChatbot.
 */
export function crearRespuestaDeLaIA(texto, botones, pregunta) {
    const mensaje = { sender: 'bot', text: texto, botones, pregunta };
    return mensaje;
}

/**
 * Propósito: crear la respuesta fija de una opción del chat (src/i18n, chatbot.opciones).
 * Precondiciones: ninguna.
 * Parámetros:
 *   - opcion: { reply, actionUrl?, actionText? }.
 * Retorna: el mensaje, con un botón si la opción tiene enlace.
 * Subtarea reutilizada en: useChatbot.
 */
export function crearRespuestaFija(opcion) {
    const botones = tieneContenido(opcion.actionUrl)
        ? [{ texto: opcion.actionText, href: opcion.actionUrl }]
        : [];
    const mensaje = crearMensajeDelBot(opcion.reply, botones);
    return mensaje;
}
