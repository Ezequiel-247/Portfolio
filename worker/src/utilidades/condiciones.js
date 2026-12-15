// Condiciones genéricas que se repiten en varios archivos del Worker.
// Las condiciones propias de un solo archivo viven en ese archivo.

/**
 * Propósito: saber si un valor está definido.
 * Precondiciones: ninguna.
 * Parámetros:
 *   - valor: cualquier valor.
 * Retorna: true si el valor no es undefined (null, '' y 0 cuentan como definidos).
 * Subtarea reutilizada en: elegirCampos (extraerConocimiento.js), validacion.js, limites.js,
 *   cache.js, index.js y los ayudantes de los tests.
 */
export function estaDefinido(valor) {
    const definido = valor !== undefined;
    return definido;
}

/**
 * Propósito: saber si un valor tiene contenido útil.
 * Precondiciones: ninguna.
 * Parámetros:
 *   - valor: cualquier valor.
 * Retorna: false si es undefined, null o texto vacío; true en cualquier otro caso.
 * Subtarea reutilizada en: acciones.js, construirContexto.js, cors.js, gemini.js y chat.js.
 */
export function tieneContenido(valor) {
    const conContenido = valor !== undefined && valor !== null && valor !== '';
    return conContenido;
}

/**
 * Propósito: saber si un valor es un objeto plano (no null ni arreglo).
 * Precondiciones: ninguna.
 * Parámetros:
 *   - valor: cualquier valor.
 * Retorna: true si es un objeto que no es null ni un arreglo.
 * Subtarea reutilizada en: validacion.js, acciones.js y gemini.js.
 */
export function esObjetoPlano(valor) {
    const esObjeto = valor !== null && typeof valor === 'object' && !Array.isArray(valor);
    return esObjeto;
}

/**
 * Propósito: saber si un arreglo tiene al menos un elemento.
 * Precondiciones: `arreglo` es un arreglo.
 * Parámetros:
 *   - arreglo: el arreglo a revisar.
 * Retorna: true si no está vacío.
 * Subtarea reutilizada en: generar-conocimiento.mjs.
 */
export function hayElementos(arreglo) {
    const conElementos = arreglo.length > 0;
    return conElementos;
}
