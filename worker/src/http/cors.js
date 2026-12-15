// CORS: el Worker solo responde a pedidos que vienen del portfolio.
import { tieneContenido } from '../utilidades/condiciones.js';

/**
 * Propósito: leer la lista de orígenes permitidos desde la configuración.
 * Precondiciones: ninguna (si la variable no existe, no se permite ningún origen).
 * Parámetros:
 *   - env: variables del Worker. Usa `ORIGENES_PERMITIDOS`, separados por coma.
 * Retorna: arreglo de orígenes sin espacios ni barra final.
 * Subtarea reutilizada en: esOrigenPermitido.
 */
export function obtenerOrigenesPermitidos(env) {
    const origenes = (env.ORIGENES_PERMITIDOS ?? '')
        .split(',')
        .map((origen) => origen.trim().replace(/\/$/, ''))
        .filter(tieneContenido);
    return origenes;
}

/**
 * Propósito: decidir si un origen puede usar el Worker.
 * Precondiciones: ninguna.
 * Parámetros:
 *   - origen: valor del encabezado Origin del pedido (puede ser null).
 *   - env: variables del Worker.
 * Retorna: true si el origen está en la lista permitida.
 */
export function esOrigenPermitido(origen, env) {
    const permitido = tieneContenido(origen) && obtenerOrigenesPermitidos(env).includes(origen);
    return permitido;
}

/**
 * Propósito: armar los encabezados CORS para un origen ya validado.
 * Precondiciones: `origen` pasó por esOrigenPermitido.
 * Parámetros:
 *   - origen: el origen permitido.
 * Retorna: objeto con los encabezados CORS.
 * Subtarea reutilizada en: index.js, en todas las respuestas a orígenes permitidos.
 */
export function crearEncabezadosCors(origen) {
    const encabezados = {
        'Access-Control-Allow-Origin': origen,
        'Access-Control-Allow-Methods': 'POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type',
        'Access-Control-Max-Age': '86400',
        Vary: 'Origin',
    };
    return encabezados;
}
