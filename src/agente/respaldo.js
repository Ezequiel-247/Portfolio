// Qué hace el chat cuando la IA no responde (worker/REGLAS_AGENTE.md, sección 9).
import { AGENTE } from './config.js';

// Fallas por la pregunta o por el visitante: la IA sigue activa para el próximo mensaje.
// Cualquier otro motivo significa que la IA no está disponible y se apaga por el resto de la visita.
const MOTIVOS_QUE_MANTIENEN_LA_IA = ['bloqueado', 'limite_usuario', 'pedido_invalido'];

// Aviso a mostrar ante una pregunta libre que la IA no pudo responder.
const AVISOS_POR_MOTIVO = {
    bloqueado: 'chatbot.avisoBloqueado',
    pedido_invalido: 'chatbot.avisoBloqueado',
    limite_usuario: 'chatbot.avisoLimite',
};
const AVISO_SIN_IA = 'chatbot.avisoSinIA';

/**
 * Propósito: saber si una falla significa que la IA no está disponible.
 * Precondiciones: ninguna.
 * Parámetros:
 *   - motivo: el motivo de la falla (del Worker o del cliente).
 * Retorna: true si hay que dejar de usar la IA en esta visita.
 * Subtarea reutilizada en: useChatbot.
 */
export function debeDesactivarLaIA(motivo) {
    const desactivar = !MOTIVOS_QUE_MANTIENEN_LA_IA.includes(motivo);
    return desactivar;
}

/**
 * Propósito: elegir el aviso para una pregunta libre que la IA no pudo responder.
 * Precondiciones: ninguna.
 * Parámetros:
 *   - motivo: el motivo de la falla.
 * Retorna: la clave del texto en src/i18n.
 * Subtarea reutilizada en: useChatbot.
 */
export function elegirAvisoDeFalla(motivo) {
    const clave = AVISOS_POR_MOTIVO[motivo] ?? AVISO_SIN_IA;
    return clave;
}

/**
 * Propósito: saber si la IA ya falló antes en esta visita (sobrevive a recargar la página).
 * Precondiciones: ninguna (si sessionStorage no está disponible, se considera que no falló).
 * Parámetros: ninguno.
 * Retorna: true si quedó marcada como desactivada.
 * Subtarea reutilizada en: useChatbot.
 */
export function laIaFueDesactivada() {
    let desactivada = false;
    try {
        desactivada = sessionStorage.getItem(AGENTE.claveIaDesactivada) === 'si';
    } catch {
        desactivada = false;
    }
    return desactivada;
}

/**
 * Propósito: recordar en esta visita que la IA no está disponible.
 * Precondiciones: ninguna (si sessionStorage falla, solo se pierde el recuerdo al recargar).
 * Parámetros: ninguno.
 * Retorna: nada.
 * Subtarea reutilizada en: useChatbot.
 */
export function desactivarLaIA() {
    try {
        sessionStorage.setItem(AGENTE.claveIaDesactivada, 'si');
    } catch {
        // Sin sessionStorage la IA queda apagada igual hasta recargar (lo maneja el estado del hook).
    }
}
