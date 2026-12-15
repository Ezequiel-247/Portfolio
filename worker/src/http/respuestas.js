// Construcción de respuestas HTTP con la misma forma en todo el Worker.

/**
 * Propósito: crear una respuesta HTTP con cuerpo JSON.
 * Precondiciones: `cuerpo` se puede serializar a JSON.
 * Parámetros:
 *   - cuerpo: objeto a enviar.
 *   - estado: código de estado HTTP.
 *   - encabezadosExtra: encabezados adicionales, por ejemplo los de CORS (opcional).
 * Retorna: un Response.
 * Subtarea reutilizada en: crearRespuestaError e index.js (respuesta del chat).
 */
export function crearRespuestaJson(cuerpo, estado, encabezadosExtra = {}) {
    const respuesta = new Response(JSON.stringify(cuerpo), {
        status: estado,
        headers: {
            'Content-Type': 'application/json; charset=utf-8',
            'Cache-Control': 'no-store',
            ...encabezadosExtra,
        },
    });
    return respuesta;
}

/**
 * Propósito: crear una respuesta de error con el contrato { ok: false, motivo }.
 * Precondiciones: `motivo` es uno de los motivos documentados en el README del Worker.
 * Parámetros:
 *   - motivo: identificador del error.
 *   - estado: código de estado HTTP.
 *   - encabezadosExtra: encabezados adicionales (opcional).
 * Retorna: un Response.
 * Subtarea reutilizada en: index.js (ruta, origen, método, cuerpo, validación y límite).
 */
export function crearRespuestaError(motivo, estado, encabezadosExtra = {}) {
    const respuesta = crearRespuestaJson({ ok: false, motivo }, estado, encabezadosExtra);
    return respuesta;
}

/**
 * Propósito: responder el pedido previo (preflight) que hace el navegador antes del POST.
 * Precondiciones: el origen ya fue validado.
 * Parámetros:
 *   - encabezadosCors: encabezados creados por crearEncabezadosCors.
 * Retorna: un Response 204 sin cuerpo.
 */
export function crearRespuestaPreflight(encabezadosCors) {
    const respuesta = new Response(null, { status: 204, headers: encabezadosCors });
    return respuesta;
}
