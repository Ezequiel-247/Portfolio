// Flujo del chat: caché de preguntas fijas, contexto, prompt, modelo y filtrado de acciones.
// No sabe nada de HTTP: recibe un pedido validado y devuelve { estado, cuerpo }.
// Las dependencias se reciben por parámetro para poder testearlo sin red ni Cloudflare.
import { crearCatalogoAcciones, describirAccionesParaPrompt, filtrarAccionesValidas } from './acciones.js';
import { buscarEnCache, crearClaveCache, guardarEnCache } from './cache.js';
import { construirContextoPortfolio } from './conocimiento/construirContexto.js';
import { registrarMetrica } from './metricas.js';
import { construirInstruccionSistema } from './prompt.js';
import { tieneContenido } from './utilidades/condiciones.js';

/**
 * Propósito: saber si el pedido es de una pregunta fija (botón del chatbot).
 * Precondiciones: el pedido fue normalizado con validarPedidoChat.
 * Parámetros:
 *   - pedido: { preguntaFija, ... }.
 * Retorna: true si trae el índice de una pregunta fija.
 * Subtarea reutilizada en: prepararConsulta y procesarChat.
 */
export function esPreguntaFija(pedido) {
    const fija = pedido.preguntaFija !== null;
    return fija;
}

/**
 * Propósito: preparar la consulta al modelo para un pedido.
 * Precondiciones: el pedido fue validado con validarPedidoChat.
 * Parámetros:
 *   - pedido: { idioma, mensaje, preguntaFija, historial }.
 *   - conocimientoIdioma: conocimiento del idioma del pedido.
 *   - catalogo: catálogo de acciones permitidas.
 * Retorna: { instruccionSistema, historial, mensaje }.
 *   Las preguntas fijas usan el texto del servidor y van sin historial, para que la
 *   respuesta en caché sirva para cualquier visitante y nadie pueda "envenenarla".
 * Subtarea reutilizada en: procesarChat.
 */
export function prepararConsulta(pedido, conocimientoIdioma, catalogo) {
    const consulta = {
        instruccionSistema: construirInstruccionSistema(
            construirContextoPortfolio(conocimientoIdioma),
            pedido.idioma,
            describirAccionesParaPrompt(catalogo),
        ),
        historial: esPreguntaFija(pedido) ? [] : pedido.historial,
        mensaje: esPreguntaFija(pedido) ? conocimientoIdioma.preguntasFijas[pedido.preguntaFija].texto : pedido.mensaje,
    };
    return consulta;
}

/**
 * Propósito: obtener los ids de lo que se puede mostrar con mostrar_certificado:
 *   los certificados y las constancias de título de los estudios.
 * Precondiciones: cada certificado tiene `id`.
 * Parámetros:
 *   - conocimientoIdioma: conocimiento de un idioma.
 * Retorna: arreglo de ids.
 * Subtarea reutilizada en: procesarChat (para crear el catálogo de acciones).
 */
export function obtenerIdsCertificados(conocimientoIdioma) {
    const ids = [
        ...conocimientoIdioma.certificados.map((certificado) => certificado.id),
        ...conocimientoIdioma.estudios.map((estudio) => estudio.idConstancia).filter(tieneContenido),
    ];
    return ids;
}

/**
 * Propósito: saber si un valor es una URL web.
 * Precondiciones: ninguna.
 * Parámetros:
 *   - valor: cualquier valor.
 * Retorna: true si es un texto que empieza con https:// o http://.
 * Subtarea reutilizada en: obtenerEnlaces.
 */
export function esUrlWeb(valor) {
    const esUrl = typeof valor === 'string' && /^https?:\/\//.test(valor);
    return esUrl;
}

/**
 * Propósito: obtener los enlaces públicos que la IA puede ofrecer con mostrar_enlace.
 * Precondiciones: ninguna (los campos que falten se ignoran).
 * Parámetros:
 *   - conocimientoIdioma: conocimiento de un idioma.
 * Retorna: arreglo de URLs sin repetir: redes y demos, repositorios y videos de los proyectos.
 * Subtarea reutilizada en: procesarChat (para crear el catálogo de acciones).
 */
export function obtenerEnlaces(conocimientoIdioma) {
    const candidatos = [
        ...Object.values(conocimientoIdioma.perfil.redes ?? {}),
        ...conocimientoIdioma.proyectos.flatMap((proyecto) => [proyecto.demo, proyecto.repo, proyecto.video]),
    ];
    const enlaces = [...new Set(candidatos.filter(esUrlWeb))];
    return enlaces;
}

/**
 * Propósito: responder un pedido del chat.
 * Precondiciones: el pedido fue validado con validarPedidoChat y el visitante pasó el rate limiting.
 * Parámetros:
 *   - pedido: { idioma, mensaje, preguntaFija, historial }.
 *   - dependencias: {
 *       conocimiento: contenido de generado/conocimiento.json,
 *       consultar: función (consultaParcial) => Promise<{ ok, salida | motivo }> (por ejemplo consultarModelo con su configuración),
 *       almacenCache: caché de Cloudflare (opcional),
 *     }.
 * Retorna: Promise<{ estado, cuerpo }> donde cuerpo es
 *   { ok: true, texto, acciones, fueraDeTema, fuente: 'ia' | 'cache' } o { ok: false, motivo }.
 */
export async function procesarChat(pedido, dependencias) {
    const { conocimiento, consultar, almacenCache } = dependencias;
    const conocimientoIdioma = conocimiento[pedido.idioma];
    const claveCache = esPreguntaFija(pedido)
        ? crearClaveCache(conocimiento.version, pedido.idioma, pedido.preguntaFija)
        : null;
    const enCache = esPreguntaFija(pedido) ? await buscarEnCache(almacenCache, claveCache) : null;

    let resultado;
    if (tieneContenido(enCache)) {
        resultado = { estado: 200, cuerpo: { ok: true, ...enCache, fuente: 'cache' } };
    } else {
        const catalogo = crearCatalogoAcciones(obtenerIdsCertificados(conocimientoIdioma), obtenerEnlaces(conocimientoIdioma));
        const respuestaModelo = await consultar(prepararConsulta(pedido, conocimientoIdioma, catalogo));
        if (respuestaModelo.ok) {
            const contenido = {
                texto: respuestaModelo.salida.texto,
                acciones: filtrarAccionesValidas(respuestaModelo.salida.acciones, catalogo),
                fueraDeTema: respuestaModelo.salida.fueraDeTema,
            };
            if (esPreguntaFija(pedido)) await guardarEnCache(almacenCache, claveCache, contenido);
            resultado = { estado: 200, cuerpo: { ok: true, ...contenido, fuente: 'ia' } };
        } else {
            resultado = { estado: 503, cuerpo: { ok: false, motivo: respuestaModelo.motivo } };
        }
    }

    registrarMetrica({
        fuente: resultado.cuerpo.fuente ?? null,
        motivo: resultado.cuerpo.motivo ?? null,
        fueraDeTema: resultado.cuerpo.fueraDeTema ?? null,
        preguntaFija: pedido.preguntaFija,
    });
    return resultado;
}
