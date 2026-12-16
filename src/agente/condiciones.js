// Predicados genéricos del cliente del agente (mismos que worker/src/utilidades/condiciones.js).

/**
 * Propósito: saber si un valor tiene contenido.
 * Precondiciones: ninguna.
 * Parámetros:
 *   - valor: cualquier valor.
 * Retorna: false si es undefined, null o texto vacío; true en otro caso.
 * Subtarea reutilizada en: clienteAgente, historial, acciones y mensajes.
 */
export function tieneContenido(valor) {
    const conContenido = valor !== undefined && valor !== null && valor !== '';
    return conContenido;
}

/**
 * Propósito: saber si un valor es un objeto común (no un arreglo ni null).
 * Precondiciones: ninguna.
 * Parámetros:
 *   - valor: cualquier valor.
 * Retorna: true si es un objeto plano.
 * Subtarea reutilizada en: clienteAgente y acciones.
 */
export function esObjetoPlano(valor) {
    const esObjeto = typeof valor === 'object' && valor !== null && !Array.isArray(valor);
    return esObjeto;
}

/**
 * Propósito: saber si un valor es un texto con algo escrito (sin contar espacios).
 * Precondiciones: ninguna.
 * Parámetros:
 *   - valor: cualquier valor.
 * Retorna: true si es string y no queda vacío al quitarle los espacios.
 * Subtarea reutilizada en: clienteAgente y useChatbot.
 */
export function esTextoConContenido(valor) {
    const conTexto = typeof valor === 'string' && valor.trim() !== '';
    return conTexto;
}
