// Manejo HTTP del endpoint POST /chat: ruta, origen, método, cuerpo, validación y rate limiting.
// Recibe las dependencias por parámetro para poder testearlo sin Cloudflare ni red.
import { procesarChat } from '../chat.js';
import { LIMITES, RUTA_CHAT } from '../config.js';
import { obtenerClaveVisitante, puedeEnviarMensajes } from '../limites.js';
import { validarPedidoChat } from '../validacion.js';
import { crearEncabezadosCors, esOrigenPermitido } from './cors.js';
import { crearRespuestaError, crearRespuestaJson, crearRespuestaPreflight } from './respuestas.js';

/**
 * Propósito: saber si el cuerpo del pedido no supera el tamaño máximo.
 * Precondiciones: ninguna.
 * Parámetros:
 *   - texto: el cuerpo del pedido como texto.
 * Retorna: true si tiene hasta LIMITES.largoMaximoCuerpo caracteres.
 * Subtarea reutilizada en: leerCuerpoJson.
 */
export function respetaTamanoMaximo(texto) {
    const respeta = texto.length <= LIMITES.largoMaximoCuerpo;
    return respeta;
}

/**
 * Propósito: saber si el pedido es el preflight de CORS que hace el navegador.
 * Precondiciones: ninguna.
 * Parámetros:
 *   - request: el pedido HTTP.
 * Retorna: true si el método es OPTIONS.
 * Subtarea reutilizada en: atenderPedidoPermitido.
 */
export function esPreflight(request) {
    const preflight = request.method === 'OPTIONS';
    return preflight;
}

/**
 * Propósito: saber si el pedido usa el método del chat.
 * Precondiciones: ninguna.
 * Parámetros:
 *   - request: el pedido HTTP.
 * Retorna: true si el método es POST.
 * Subtarea reutilizada en: atenderPedidoPermitido.
 */
export function esMetodoPost(request) {
    const post = request.method === 'POST';
    return post;
}

/**
 * Propósito: saber si el pedido va a la ruta del chat.
 * Precondiciones: ninguna.
 * Parámetros:
 *   - request: el pedido HTTP.
 * Retorna: true si la ruta es RUTA_CHAT.
 * Subtarea reutilizada en: manejarPedido.
 */
export function esRutaDelChat(request) {
    const delChat = new URL(request.url).pathname === RUTA_CHAT;
    return delChat;
}

/**
 * Propósito: leer el cuerpo del pedido como JSON, con un tamaño máximo.
 * Precondiciones: el cuerpo del pedido todavía no fue leído.
 * Parámetros:
 *   - request: el pedido HTTP.
 * Retorna: Promise con { ok: true, datos } o { ok: false } si es muy grande o no es JSON.
 * Subtarea reutilizada en: atenderPedidoPermitido.
 */
export async function leerCuerpoJson(request) {
    let resultado = { ok: false };
    try {
        const texto = await request.text();
        if (respetaTamanoMaximo(texto)) {
            resultado = { ok: true, datos: JSON.parse(texto) };
        }
    } catch {
        resultado = { ok: false };
    }
    return resultado;
}

/**
 * Propósito: atender un pedido que ya pasó los controles de ruta y origen.
 * Precondiciones: la ruta es /chat y el origen está permitido.
 * Parámetros:
 *   - request: el pedido HTTP.
 *   - encabezadosCors: encabezados CORS del origen.
 *   - dependencias: { conocimiento, consultar, almacenCache, limitador }.
 * Retorna: Promise<Response>.
 * Subtarea reutilizada en: manejarPedido.
 */
export async function atenderPedidoPermitido(request, encabezadosCors, dependencias) {
    let respuesta;
    if (esPreflight(request)) {
        respuesta = crearRespuestaPreflight(encabezadosCors);
    } else if (!esMetodoPost(request)) {
        respuesta = crearRespuestaError('metodo_no_permitido', 405, encabezadosCors);
    } else {
        const cuerpo = await leerCuerpoJson(request);
        const validacion = cuerpo.ok
            ? validarPedidoChat(cuerpo.datos, dependencias.conocimiento.es.preguntasFijas.length)
            : { valido: false, error: 'El cuerpo debe ser un JSON válido y no muy grande.' };
        if (!validacion.valido) {
            respuesta = crearRespuestaJson(
                { ok: false, motivo: 'pedido_invalido', detalle: validacion.error }, 400, encabezadosCors,
            );
        } else if (!(await puedeEnviarMensajes(dependencias.limitador, obtenerClaveVisitante(request)))) {
            respuesta = crearRespuestaError('limite_usuario', 429, encabezadosCors);
        } else {
            const { estado, cuerpo: cuerpoChat } = await procesarChat(validacion.pedido, dependencias);
            respuesta = crearRespuestaJson(cuerpoChat, estado, encabezadosCors);
        }
    }
    return respuesta;
}

/**
 * Propósito: atender cualquier pedido que llega al Worker.
 * Precondiciones: ninguna.
 * Parámetros:
 *   - request: el pedido HTTP.
 *   - env: variables del Worker (usa ORIGENES_PERMITIDOS).
 *   - dependencias: { conocimiento, consultar, almacenCache, limitador }.
 * Retorna: Promise<Response>. Los orígenes no permitidos reciben 403 sin encabezados CORS.
 */
export async function manejarPedido(request, env, dependencias) {
    const origen = request.headers.get('Origin');
    let respuesta;
    if (!esRutaDelChat(request)) {
        respuesta = crearRespuestaError('ruta_inexistente', 404);
    } else if (!esOrigenPermitido(origen, env)) {
        respuesta = crearRespuestaError('origen_no_permitido', 403);
    } else {
        respuesta = await atenderPedidoPermitido(request, crearEncabezadosCors(origen), dependencias);
    }
    return respuesta;
}
