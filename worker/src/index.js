// Punto de entrada del Worker. Solo conecta las piezas reales (conocimiento, Gemini,
// caché y rate limiting); toda la lógica está en los demás archivos.
import conocimiento from '../generado/conocimiento.json';
import { MODELO } from './config.js';
import { manejarPedido } from './http/manejarPedido.js';
import { consultarConRespaldo } from './proveedor/consultarConRespaldo.js';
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
 * Subtarea reutilizada en: crearDependencias (modelo y nivel de razonamiento, principal y respaldo).
 */
export function elegirConfiguracion(valor, porDefecto) {
    const elegido = tieneContenido(valor) ? valor : porDefecto;
    return elegido;
}

/**
 * Propósito: crear la función que consulta a un modelo concreto de Gemini.
 * Precondiciones: ninguna (si falta la API key, consultarModelo devuelve un error sin lanzar).
 * Parámetros:
 *   - apiKey: la clave de Gemini.
 *   - modelo: nombre del modelo.
 *   - nivelRazonamiento: thinkingLevel a usar con ese modelo.
 * Retorna: función (consulta) => Promise con el resultado de consultarModelo.
 * Subtarea reutilizada en: crearDependencias (modelo principal y de respaldo).
 */
export function crearConsultaDeModelo(apiKey, modelo, nivelRazonamiento) {
    const consultar = (consulta) => consultarModelo({ ...consulta, apiKey, modelo, nivelRazonamiento });
    return consultar;
}

/**
 * Propósito: crear las dependencias reales del chat a partir de la configuración del Worker.
 * Precondiciones: generado/conocimiento.json existe (lo crea `npm run conocimiento`).
 * Parámetros:
 *   - env: variables, secretos y bindings del Worker.
 * Retorna: { conocimiento, consultar, almacenCache, limitador }.
 */
export function crearDependencias(env) {
    const consultarPrincipal = crearConsultaDeModelo(
        env.GEMINI_API_KEY,
        elegirConfiguracion(env.GEMINI_MODELO, MODELO.modeloPorDefecto),
        elegirConfiguracion(env.GEMINI_NIVEL_RAZONAMIENTO, MODELO.nivelRazonamientoPorDefecto),
    );
    const consultarRespaldo = crearConsultaDeModelo(
        env.GEMINI_API_KEY,
        elegirConfiguracion(env.GEMINI_MODELO_RESPALDO, MODELO.modeloRespaldoPorDefecto),
        elegirConfiguracion(env.GEMINI_NIVEL_RAZONAMIENTO_RESPALDO, MODELO.nivelRazonamientoRespaldoPorDefecto),
    );
    const dependencias = {
        conocimiento,
        consultar: (consulta) => consultarConRespaldo(consulta, consultarPrincipal, consultarRespaldo),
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
