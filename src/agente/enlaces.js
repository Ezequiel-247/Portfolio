// Enlaces que la IA puede ofrecer con la acción mostrar_enlace: solo los que están en src/data.
// Cada URL permitida tiene el texto de su botón (clave de src/i18n).
import { tieneContenido } from './condiciones.js';

// Campos de cada proyecto que son enlaces, con la clave del texto de su botón.
const CAMPOS_ENLACE_PROYECTO = {
    demo: 'chatbot.enlaces.demo',
    repo: 'chatbot.enlaces.repo',
    video: 'chatbot.enlaces.video',
};

/**
 * Propósito: obtener los enlaces de un proyecto con la clave del texto de su botón.
 * Precondiciones: ninguna (los campos que falten se ignoran).
 * Parámetros:
 *   - proyecto: un proyecto de src/data/proyectos.js.
 * Retorna: arreglo de [url, clave].
 * Subtarea reutilizada en: crearMapaDeEnlaces.
 */
export function obtenerEnlacesDelProyecto(proyecto) {
    const enlaces = Object.entries(CAMPOS_ENLACE_PROYECTO)
        .filter(([campo]) => tieneContenido(proyecto[campo]))
        .map(([campo, clave]) => [proyecto[campo], clave]);
    return enlaces;
}

/**
 * Propósito: crear la lista de enlaces permitidos para mostrar_enlace.
 * Precondiciones: ninguna.
 * Parámetros:
 *   - redes: { linkedin, github, instagram } de src/data/sobreMi.js.
 *   - proyectos: proyectos del idioma actual (src/data/proyectos.js).
 * Retorna: { [url]: clave del texto del botón }.
 * Subtarea reutilizada en: useChatbot (controles de las acciones).
 */
export function crearMapaDeEnlaces(redes, proyectos) {
    const mapa = Object.fromEntries([
        ...Object.entries(redes).map(([red, url]) => [url, `chatbot.enlaces.${red}`]),
        ...proyectos.flatMap(obtenerEnlacesDelProyecto),
    ]);
    return mapa;
}
