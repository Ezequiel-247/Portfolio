// Operaciones sobre el navegador que usan las acciones del chat.

// Mismo corte que el @media de src/style/Chatbot.css: debajo, el chat ocupa toda la pantalla.
const CONSULTA_PANTALLA_GRANDE = '(min-width: 768px)';

/**
 * Propósito: saber si el navegador permite consultar media queries.
 * Precondiciones: ninguna.
 * Parámetros: ninguno.
 * Retorna: true si existe window.matchMedia (en los tests con jsdom no existe).
 * Subtarea reutilizada en: esPantallaGrande.
 */
export function puedeConsultarPantalla() {
    const puede = typeof window !== 'undefined' && typeof window.matchMedia === 'function';
    return puede;
}

/**
 * Propósito: saber si la pantalla es de escritorio (el chat es una ventana y la página se ve detrás).
 * Precondiciones: ninguna.
 * Parámetros: ninguno.
 * Retorna: true en escritorio; false en el celular o si no se puede saber.
 * Subtarea reutilizada en: useChatbot.
 */
export function esPantallaGrande() {
    const grande = puedeConsultarPantalla() && window.matchMedia(CONSULTA_PANTALLA_GRANDE).matches;
    return grande;
}

/**
 * Propósito: llevar la página hasta una sección, con desplazamiento suave.
 * Precondiciones: `id` es uno de los ids de sección permitidos.
 * Parámetros:
 *   - id: id del elemento de la sección (ej: 'proyectos').
 * Retorna: nada. Si la sección no existe, no hace nada.
 * Subtarea reutilizada en: useChatbot (acción ir_a_seccion).
 */
export function desplazarASeccion(id) {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

/**
 * Propósito: buscar un certificado o constancia por id para abrirlo en el modal.
 * Precondiciones: ninguna.
 * Parámetros:
 *   - certificados: lista de { id, imagen, titulo } (ver crearListaDeDocumentos).
 *   - id: id buscado.
 * Retorna: { imagen, titulo } como lo usa el modal de Main.jsx, o null si no existe.
 * Subtarea reutilizada en: useChatbot (acción mostrar_certificado).
 */
export function buscarCertificado(certificados, id) {
    const encontrado = certificados.find((certificado) => certificado.id === id);
    const seleccion = encontrado ? { imagen: encontrado.imagen, titulo: encontrado.titulo } : null;
    return seleccion;
}

/**
 * Propósito: saber si un estudio tiene una constancia de título para mostrar.
 * Precondiciones: ninguna.
 * Parámetros:
 *   - estudio: un estudio de src/data/estudios.js.
 * Retorna: true si tiene `idConstancia`.
 * Subtarea reutilizada en: crearListaDeDocumentos.
 */
export function tieneConstancia(estudio) {
    const conConstancia = typeof estudio.idConstancia === 'string' && estudio.idConstancia !== '';
    return conConstancia;
}

/**
 * Propósito: juntar todo lo que se puede abrir en el modal de certificados.
 * Precondiciones: ninguna.
 * Parámetros:
 *   - certificados: certificados del idioma actual (src/data/certificados.js).
 *   - estudios: estudios del idioma actual (src/data/estudios.js).
 *   - tituloConstancia: título del modal para las constancias (ya traducido).
 * Retorna: arreglo de { id, imagen, titulo }.
 * Subtarea reutilizada en: useChatbot (acción mostrar_certificado).
 */
export function crearListaDeDocumentos(certificados, estudios, tituloConstancia) {
    const documentos = [
        ...certificados.map((certificado) => ({ id: certificado.id, imagen: certificado.imagen, titulo: certificado.titulo })),
        ...estudios.filter(tieneConstancia).map((estudio) => ({
            id: estudio.idConstancia,
            imagen: estudio.certificado,
            titulo: tituloConstancia,
        })),
    ];
    return documentos;
}
