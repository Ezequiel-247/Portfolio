// Acciones que la IA puede pedir sobre la página (worker/REGLAS_AGENTE.md, sección 7).
// El Worker ya las valida; acá se validan otra vez antes de ejecutarlas, contra una lista propia.
// No existe ninguna acción sobre el formulario de contacto: solo se puede llevar al usuario hasta él.
import { esObjetoPlano, tieneContenido } from './condiciones.js';

// Archivos de public/ para la acción descargar_cv.
export const ARCHIVOS_CV = {
    es: 'Ezequiel Ortiz Cv.pdf',
    en: 'Ezequiel_Ortiz_CV_English.pdf',
};

/**
 * Propósito: crear la lista de acciones y valores permitidos.
 * Precondiciones: ninguna.
 * Parámetros:
 *   - idsCertificados: ids de src/data/certificados.js.
 *   - urls: enlaces permitidos para mostrar_enlace (ver enlaces.js).
 * Retorna: { tipo: [valores permitidos] }. null significa "sin valor".
 * Subtarea reutilizada en: ejecutarAcciones.
 */
export function crearListaPermitida(idsCertificados, urls = []) {
    const lista = {
        cambiar_tema: ['claro', 'oscuro'],
        cambiar_idioma: ['es', 'en'],
        ir_a_seccion: ['inicio', 'sobre-mi', 'educacion', 'habilidades', 'proyectos', 'contacto'],
        filtrar_proyectos: ['todos', 'laboral', 'personal'],
        filtrar_habilidades: ['all', 'Frontend', 'Backend', 'Tools'],
        mostrar_certificado: [...idsCertificados, null],
        descargar_cv: ['es', 'en'],
        mostrar_enlace: urls,
    };
    return lista;
}

/**
 * Propósito: saber si una acción pedida por la IA está en la lista permitida.
 * Precondiciones: ninguna (la acción puede venir con cualquier forma).
 * Parámetros:
 *   - accion: { tipo, valor }.
 *   - listaPermitida: resultado de crearListaPermitida.
 * Retorna: true si el tipo existe y su valor está permitido.
 * Subtarea reutilizada en: ejecutarAcciones.
 */
export function esAccionPermitida(accion, listaPermitida) {
    const permitida = esObjetoPlano(accion)
        && Object.hasOwn(listaPermitida, accion.tipo)
        && listaPermitida[accion.tipo].includes(accion.valor ?? null);
    return permitida;
}

/**
 * Propósito: saber si un valor de cambiar_tema pide el modo oscuro.
 * Precondiciones: el valor está permitido ('claro' u 'oscuro').
 * Parámetros:
 *   - valor: 'claro' u 'oscuro'.
 * Retorna: true si es 'oscuro'.
 * Subtarea reutilizada en: cambiarTema.
 */
export function esTemaOscuro(valor) {
    const oscuro = valor === 'oscuro';
    return oscuro;
}

/**
 * Propósito: saber si hay que abrir el certificado directamente (y no llevar a la sección).
 * Precondiciones: si `id` tiene contenido, está en la lista permitida.
 * Parámetros:
 *   - id: el certificado pedido, o null.
 *   - idsCertificados: ids existentes.
 * Retorna: true si pidió uno concreto, o si no pidió ninguno y hay uno solo.
 * Subtarea reutilizada en: mostrarCertificado.
 */
export function debeAbrirCertificado(id, idsCertificados) {
    const abrir = tieneContenido(id) || idsCertificados.length === 1;
    return abrir;
}

/**
 * Propósito: ejecutar cambiar_tema.
 * Precondiciones: la acción está permitida.
 * Parámetros:
 *   - valor: 'claro' u 'oscuro'.
 *   - controles: ver ejecutarAcciones.
 * Retorna: null (no agrega botones).
 * Subtarea reutilizada en: EJECUTORES.
 */
export function cambiarTema(valor, controles) {
    controles.definirTema(esTemaOscuro(valor));
    const boton = null;
    return boton;
}

/**
 * Propósito: ejecutar cambiar_idioma.
 * Precondiciones: la acción está permitida.
 * Parámetros:
 *   - valor: 'es' o 'en'.
 *   - controles: ver ejecutarAcciones.
 * Retorna: null (no agrega botones).
 * Subtarea reutilizada en: EJECUTORES.
 */
export function cambiarIdioma(valor, controles) {
    controles.cambiarIdioma(valor);
    const boton = null;
    return boton;
}

/**
 * Propósito: ejecutar ir_a_seccion. En pantalla grande lleva directo a la sección;
 *   en el celular el chat ocupa toda la pantalla, así que ofrece un botón que lo cierra y lleva.
 * Precondiciones: la acción está permitida.
 * Parámetros:
 *   - valor: id de la sección.
 *   - controles: ver ejecutarAcciones.
 * Retorna: null en pantalla grande; { clave, href } en el celular.
 * Subtarea reutilizada en: EJECUTORES y mostrarCertificado.
 */
export function irASeccion(valor, controles) {
    let boton = null;
    if (controles.esPantallaGrande) {
        controles.irASeccion(valor);
    } else {
        boton = { clave: `chatbot.irA.${valor}`, href: `#${valor}` };
    }
    return boton;
}

/**
 * Propósito: ejecutar filtrar_proyectos.
 * Precondiciones: la acción está permitida.
 * Parámetros:
 *   - valor: 'todos', 'laboral' o 'personal'.
 *   - controles: ver ejecutarAcciones.
 * Retorna: null (no agrega botones).
 * Subtarea reutilizada en: EJECUTORES.
 */
export function filtrarProyectos(valor, controles) {
    controles.filtrarProyectos(valor);
    const boton = null;
    return boton;
}

/**
 * Propósito: ejecutar filtrar_habilidades.
 * Precondiciones: la acción está permitida.
 * Parámetros:
 *   - valor: 'all', 'Frontend', 'Backend' o 'Tools'.
 *   - controles: ver ejecutarAcciones.
 * Retorna: null (no agrega botones).
 * Subtarea reutilizada en: EJECUTORES.
 */
export function filtrarHabilidades(valor, controles) {
    controles.filtrarHabilidades(valor);
    const boton = null;
    return boton;
}

/**
 * Propósito: ejecutar mostrar_certificado según la regla de REGLAS_AGENTE.md:
 *   con id, o sin id y un solo certificado → lo abre; sin id y varios → lleva a Educación.
 * Precondiciones: la acción está permitida (un id desconocido ya fue descartado).
 * Parámetros:
 *   - valor: id del certificado, o null.
 *   - controles: ver ejecutarAcciones.
 * Retorna: null, o el botón de irASeccion si lleva a Educación desde el celular.
 * Subtarea reutilizada en: EJECUTORES.
 */
export function mostrarCertificado(valor, controles) {
    let boton = null;
    if (debeAbrirCertificado(valor, controles.idsCertificados)) {
        controles.abrirCertificado(valor ?? controles.idsCertificados[0]);
    } else {
        boton = irASeccion('educacion', controles);
    }
    return boton;
}

/**
 * Propósito: ejecutar descargar_cv. Nunca descarga solo: ofrece un botón y el usuario hace clic.
 * Precondiciones: la acción está permitida.
 * Parámetros:
 *   - valor: 'es' o 'en'.
 * Retorna: { clave, href, descarga: true }.
 * Subtarea reutilizada en: EJECUTORES.
 */
export function ofrecerCv(valor) {
    const boton = { clave: `chatbot.descargarCV.${valor}`, href: `/${ARCHIVOS_CV[valor]}`, descarga: true };
    return boton;
}

/**
 * Propósito: ejecutar mostrar_enlace. Nunca abre el enlace solo: ofrece un botón y el usuario hace clic.
 * Precondiciones: la acción está permitida (la URL está en controles.enlaces).
 * Parámetros:
 *   - valor: la URL.
 *   - controles: ver ejecutarAcciones.
 * Retorna: { clave, href }.
 * Subtarea reutilizada en: EJECUTORES.
 */
export function ofrecerEnlace(valor, controles) {
    const boton = { clave: controles.enlaces[valor], href: valor };
    return boton;
}

const EJECUTORES = {
    cambiar_tema: cambiarTema,
    cambiar_idioma: cambiarIdioma,
    ir_a_seccion: irASeccion,
    filtrar_proyectos: filtrarProyectos,
    filtrar_habilidades: filtrarHabilidades,
    mostrar_certificado: mostrarCertificado,
    descargar_cv: ofrecerCv,
    mostrar_enlace: ofrecerEnlace,
};

/**
 * Propósito: validar y ejecutar las acciones que pidió la IA.
 * Precondiciones: ninguna (las acciones pueden venir con cualquier forma; las inválidas se ignoran).
 * Parámetros:
 *   - acciones: lista de { tipo, valor } que devolvió el Worker.
 *   - controles: {
 *       idsCertificados, enlaces ({ url: clave }, ver enlaces.js), esPantallaGrande,
 *       definirTema(oscuro), cambiarIdioma(idioma), irASeccion(id),
 *       filtrarProyectos(valor), filtrarHabilidades(valor), abrirCertificado(id)
 *     }.
 * Retorna: los botones a mostrar debajo de la respuesta: [{ clave, href, descarga? }].
 */
export function ejecutarAcciones(acciones, controles) {
    const listaPermitida = crearListaPermitida(controles.idsCertificados, Object.keys(controles.enlaces ?? {}));
    const botones = acciones
        .filter((accion) => esAccionPermitida(accion, listaPermitida))
        .map((accion) => EJECUTORES[accion.tipo](accion.valor ?? null, controles))
        .filter(tieneContenido);
    return botones;
}
