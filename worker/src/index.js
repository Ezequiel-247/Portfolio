// Punto de entrada del Worker. Solo conecta las piezas reales (conocimiento, Gemini,
// caché y rate limiting); toda la lógica está en los demás archivos.
import conocimiento from '../generado/conocimiento.json';
import { MODELO } from './config.js';
import { manejarPedido } from './http/manejarPedido.js';
import { consultarModelo } from './proveedor/gemini.js';
import { estaDefinido, tieneContenido } from './utilidades/condiciones.js';

/**
 * Propósito: saber si el entorno tiene la Cache API de Cloudflare.
 * Precondiciones: ninguna.
 * Parámetros: ninguno.
 * Retorna: true si existe el objeto global `caches` (en Workers sí; en Node no).
 * Subtarea reutilizada en: crearDependencias.
 */
export function hayCacheDisponible() {
    const disponible = typeof caches !== 'undefined' && estaDefinido(caches.default);
    return disponible;
}

/**
 * Propósito: usar un valor de configuración o, si no se cargó, su valor por defecto.
 * Precondiciones: ninguna.
 * Parámetros:
 *   - valor: valor leído de `env` (puede faltar).
 *   - porDefecto: valor a usar si falta.
 * Retorna: `valor` si tiene contenido; si no, `porDefecto`.
 * Subtarea reutilizada en: crearDependencias (modelo y nivel de razonamiento).
 */
export function elegirConfiguracion(valor, porDefecto) {
    const elegido = tieneContenido(valor) ? valor : porDefecto;
    return elegido;
}

/**
 * Propósito: crear las dependencias reales del chat a partir de la configuración del Worker.
 * Precondiciones: generado/conocimiento.json existe (lo crea `npm run conocimiento`).
 * Parámetros:
 *   - env: variables, secretos y bindings del Worker.
 * Retorna: { conocimiento, consultar, almacenCache, limitador }.
 */
export function crearDependencias(env) {
    const dependencias = {
        conocimiento,
        consultar: (consulta) => consultarModelo({
            ...consulta,
            apiKey: env.GEMINI_API_KEY,
            modelo: elegirConfiguracion(env.GEMINI_MODELO, MODELO.modeloPorDefecto),
            nivelRazonamiento: elegirConfiguracion(env.GEMINI_NIVEL_RAZONAMIENTO, MODELO.nivelRazonamientoPorDefecto),
        }),
        almacenCache: hayCacheDisponible() ? caches.default : undefined,
        limitador: env.LIMITE_POR_VISITANTE,
    };
    return dependencias;
}

export default {
    /**
     * Propósito: recibir los pedidos HTTP del Worker.
     * Precondiciones: Cloudflare invoca esta función por cada pedido.
     * Parámetros:
     *   - request: el pedido HTTP.
     *   - env: variables, secretos y bindings.
     * Retorna: Promise<Response>.
     */
    async fetch(request, env) {
        const respuesta = await manejarPedido(request, env, crearDependencias(env));
        return respuesta;
    },
};
