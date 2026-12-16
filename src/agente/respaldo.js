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
 * Propósito: saber si la IA sigue apagada por una falla reciente (sobrevive a recargar la página).
 * Precondiciones: ninguna (si sessionStorage no está disponible, se considera que no falló).
 * Parámetros:
 *   - ahora: momento actual en milisegundos (se reemplaza en los tests).
 * Retorna: true si todavía no pasó el tiempo de AGENTE.duracionDesactivadaMs desde la falla.
 * Subtarea reutilizada en: useChatbot.
 */
export function laIaFueDesactivada(ahora = Date.now()) {
    let desactivada = false;
    try {
        // Sin marca, Number(null) es 0: el resultado es false
        desactivada = Number(sessionStorage.getItem(AGENTE.claveIaDesactivada)) > ahora;
    } catch {
        desactivada = false;
    }
    return desactivada;
}

/**
 * Propósito: apagar la IA por AGENTE.duracionDesactivadaMs después de una falla.
 * Precondiciones: ninguna (si sessionStorage falla, solo se pierde el recuerdo al recargar).
 * Parámetros:
 *   - ahora: momento actual en milisegundos (se reemplaza en los tests).
 * Retorna: nada.
 * Subtarea reutilizada en: useChatbot.
 */
export function desactivarLaIA(ahora = Date.now()) {
    try {
        sessionStorage.setItem(AGENTE.claveIaDesactivada, String(ahora + AGENTE.duracionDesactivadaMs));
    } catch {
        // Sin sessionStorage la IA queda apagada igual hasta recargar (lo maneja el estado del hook).
    }
}

/**
 * Propósito: volver a encender la IA (el visitante tocó "Reintentar").
 * Precondiciones: ninguna.
 * Parámetros: ninguno.
 * Retorna: nada.
 * Subtarea reutilizada en: useChatbot.
 */
export function reactivarLaIA() {
    try {
        sessionStorage.removeItem(AGENTE.claveIaDesactivada);
    } catch {
        // Sin sessionStorage no hay marca que borrar.
    }
}
