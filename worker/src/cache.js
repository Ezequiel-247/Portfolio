// Caché de las respuestas de las preguntas fijas (botones del chatbot), con la Cache API de Cloudflare.
// Si la caché no está disponible o falla, el chat sigue funcionando: solo se pierde el ahorro.
import { CACHE } from './config.js';
import { estaDefinido } from './utilidades/condiciones.js';

/**
 * Propósito: armar la clave de caché de una pregunta fija.
 * Precondiciones: los parámetros ya fueron validados.
 * Parámetros:
 *   - versionDatos: versión del conocimiento (cambia cuando cambian los datos del portfolio).
 *   - idioma: 'es' o 'en'.
 *   - preguntaFija: índice de la pregunta.
 * Retorna: una URL (la Cache API solo acepta URLs o pedidos GET como clave).
 */
export function crearClaveCache(versionDatos, idioma, preguntaFija) {
    const clave = `${CACHE.origenClaves}/v1/${versionDatos}/${idioma}/${preguntaFija}`;
    return clave;
}

/**
 * Propósito: buscar una respuesta guardada.
 * Precondiciones: ninguna.
 * Parámetros:
 *   - almacen: la caché (caches.default); puede faltar en tests.
 *   - clave: creada con crearClaveCache.
 * Retorna: Promise con el cuerpo guardado ({ texto, acciones, fueraDeTema }) o null si no hay.
 */
export async function buscarEnCache(almacen, clave) {
    let guardado = null;
    if (estaDefinido(almacen)) {
        try {
            const respuesta = await almacen.match(clave);
            if (estaDefinido(respuesta)) guardado = await respuesta.json();
        } catch (error) {
            console.error('Falló la lectura de la caché.', error);
        }
    }
    return guardado;
}

/**
 * Propósito: guardar la respuesta de una pregunta fija.
 * Precondiciones: `contenido` es una respuesta exitosa de la IA.
 * Parámetros:
 *   - almacen: la caché (caches.default); puede faltar en tests.
 *   - clave: creada con crearClaveCache.
 *   - contenido: { texto, acciones, fueraDeTema }.
 * Retorna: Promise<boolean>, true si se guardó.
 */
export async function guardarEnCache(almacen, clave, contenido) {
    let guardado = false;
    if (estaDefinido(almacen)) {
        try {
            const respuesta = new Response(JSON.stringify(contenido), {
                headers: {
                    'Content-Type': 'application/json',
                    'Cache-Control': `public, max-age=${CACHE.segundosDeVida}`,
                },
            });
            await almacen.put(clave, respuesta);
            guardado = true;
        } catch (error) {
            console.error('Falló la escritura de la caché.', error);
        }
    }
    return guardado;
}
