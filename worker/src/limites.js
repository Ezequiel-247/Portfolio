// Rate limiting por visitante, con el binding de Cloudflare (LIMITE_POR_VISITANTE en wrangler.jsonc).
import { estaDefinido } from './utilidades/condiciones.js';

/**
 * Propósito: obtener una clave que identifique al visitante.
 * Precondiciones: el pedido llega a través de Cloudflare, que agrega CF-Connecting-IP.
 * Parámetros:
 *   - request: el pedido HTTP.
 * Retorna: la IP del visitante, o 'desconocido' si no está el encabezado.
 * Nota: Cloudflare recomienda claves más estables que la IP, pero los visitantes
 * del portfolio son anónimos y la IP es lo único disponible.
 */
export function obtenerClaveVisitante(request) {
    const clave = request.headers.get('CF-Connecting-IP') ?? 'desconocido';
    return clave;
}

/**
 * Propósito: consultar si el visitante todavía puede enviar mensajes.
 * Precondiciones: ninguna.
 * Parámetros:
 *   - limitador: el binding de rate limiting (puede faltar en desarrollo o en tests).
 *   - clave: identificador del visitante (ver obtenerClaveVisitante).
 * Retorna: Promise<boolean>, true si puede seguir.
 * Si el limitador falta o falla, deja pasar: un problema del limitador no debe
 * dejar sin chat a todos los visitantes. Igual existe el tope del plan gratis de Gemini.
 */
export async function puedeEnviarMensajes(limitador, clave) {
    let permitido = true;
    if (estaDefinido(limitador)) {
        try {
            const { success } = await limitador.limit({ key: clave });
            permitido = success;
        } catch (error) {
            console.error('Falló el rate limiting; se deja pasar el pedido.', error);
        }
    }
    return permitido;
}
