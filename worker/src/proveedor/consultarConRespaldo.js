// Modelo de respaldo: si el modelo principal no puede atender (sin cupo o saturado),
// se intenta una vez con otro modelo antes de pasar a las respuestas fijas.
// No conoce a Gemini: recibe las dos funciones de consulta ya armadas.

// Fallas que dependen del modelo y no de la pregunta: otro modelo puede responder.
// 'bloqueado' no está porque la misma pregunta también se bloquearía.
// 'demora' no está porque sumar otra espera dejaría al visitante demasiado tiempo esperando.
const MOTIVOS_CON_RESPALDO = ['cupo_agotado', 'sobrecargado'];

/**
 * Propósito: saber si la falla del modelo principal justifica probar con el de respaldo.
 * Precondiciones: `resultado` tiene la forma que devuelve consultarModelo.
 * Parámetros:
 *   - resultado: { ok: true, salida } o { ok: false, motivo }.
 * Retorna: true si falló por cupo agotado o por sobrecarga.
 * Subtarea reutilizada en: consultarConRespaldo.
 */
export function convieneUsarRespaldo(resultado) {
    const conviene = resultado.ok === false && MOTIVOS_CON_RESPALDO.includes(resultado.motivo);
    return conviene;
}

/**
 * Propósito: consultar al modelo principal y, si no puede atender, al de respaldo.
 * Precondiciones: las dos funciones cumplen el contrato de consultarModelo (nunca lanzan).
 * Parámetros:
 *   - consulta: { instruccionSistema, historial, mensaje }.
 *   - consultarPrincipal: función que consulta al modelo principal.
 *   - consultarRespaldo: función que consulta al modelo de respaldo.
 * Retorna: Promise con el resultado del principal, o el del respaldo si se usó.
 */
export async function consultarConRespaldo(consulta, consultarPrincipal, consultarRespaldo) {
    let resultado = await consultarPrincipal(consulta);
    if (convieneUsarRespaldo(resultado)) {
        console.warn(`El modelo principal falló (${resultado.motivo}); se usa el modelo de respaldo.`);
        resultado = await consultarRespaldo(consulta);
    }
    return resultado;
}
