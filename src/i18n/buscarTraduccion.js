/**
 * Busca un texto en el diccionario de un idioma y completa sus variables.
 *
 * @param {object} diccionario - Textos de un idioma (es.js o en.js).
 * @param {string} clave - Ruta con puntos, ej: 'proyectos.irAlProyecto'.
 * @param {object} [variables] - Valores para las {llaves}, ej: { numero: 2 }.
 * @returns {*} El texto con las variables reemplazadas; listas u objetos
 *   (como las opciones del chatbot) tal cual; la clave si no existe.
 */
export function buscarTraduccion(diccionario, clave, variables = {}) {
    const valor = clave.split('.').reduce((nivel, parte) => nivel?.[parte], diccionario);

    if (valor === undefined) {
        // La clave queda a la vista en la página: más fácil de detectar que un hueco vacío
        return clave;
    }
    if (typeof valor !== 'string') return valor;

    return valor.replace(/\{(\w+)\}/g, (marcador, nombre) =>
        nombre in variables ? String(variables[nombre]) : marcador
    );
}
