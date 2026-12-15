// Métricas anónimas: se registra qué pasó, nunca el texto de los mensajes (REGLAS_AGENTE.md, sección 11).

/**
 * Propósito: registrar el resultado de un pedido en los logs del Worker.
 * Precondiciones: `evento` no contiene texto escrito por el usuario ni respuestas del modelo.
 * Parámetros:
 *   - evento: { fuente?, motivo?, fueraDeTema?, preguntaFija? }.
 * Retorna: el registro que se escribió (útil en los tests).
 * Subtarea reutilizada en: procesarChat (chat.js), en todos sus resultados.
 */
export function registrarMetrica(evento) {
    const registro = { tipo: 'chat', ...evento };
    console.log(JSON.stringify(registro));
    return registro;
}
