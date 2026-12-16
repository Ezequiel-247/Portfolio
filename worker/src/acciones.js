// Acciones que el modelo puede pedir sobre la página (REGLAS_AGENTE.md, sección 7).
// El Worker no las ejecuta: las filtra y las devuelve. El frontend las vuelve a validar.
// No existe ninguna acción sobre el formulario de contacto, a propósito.
import { LIMITES } from './config.js';
import { esObjetoPlano, tieneContenido } from './utilidades/condiciones.js';

/**
 * Propósito: armar el catálogo de acciones permitidas con sus valores válidos.
 * Precondiciones: ninguna.
 * Parámetros:
 *   - idsCertificados: ids de los certificados del portfolio (para mostrar_certificado).
 *   - enlaces: URLs públicas del portfolio (redes, demos, repos y videos) para mostrar_enlace.
 * Retorna: objeto { [tipo]: { valores, valorOpcional, descripcion } }.
 * Subtarea reutilizada en: chat.js, para filtrarAccionesValidas y para construirInstruccionSistema (prompt.js).
 */
export function crearCatalogoAcciones(idsCertificados, enlaces = []) {
    const catalogo = {
        cambiar_tema: {
            valores: ['claro', 'oscuro'],
            valorOpcional: false,
            descripcion: 'Cambia el modo claro u oscuro de la página.',
        },
        cambiar_idioma: {
            valores: ['es', 'en'],
            valorOpcional: false,
            descripcion: 'Cambia el idioma de la página.',
        },
        ir_a_seccion: {
            valores: ['inicio', 'sobre-mi', 'educacion', 'habilidades', 'proyectos', 'contacto'],
            valorOpcional: false,
            descripcion: 'Lleva al usuario a una sección. "contacto" es la única forma de ayudar con el formulario: el usuario lo completa y lo envía.',
        },
        filtrar_proyectos: {
            valores: ['todos', 'laboral', 'personal'],
            valorOpcional: false,
            descripcion: 'Filtra la lista de proyectos por tipo.',
        },
        filtrar_habilidades: {
            valores: ['all', 'Frontend', 'Backend', 'Tools'],
            valorOpcional: false,
            descripcion: 'Filtra el stack tecnológico por categoría ("all" muestra todas).',
        },
        mostrar_certificado: {
            valores: idsCertificados,
            valorOpcional: true,
            descripcion: 'Muestra un certificado o la constancia de título en trámite. Usá su id si el usuario nombra uno; sin valor lleva a la sección de certificados.',
        },
        descargar_cv: {
            valores: ['es', 'en'],
            valorOpcional: false,
            descripcion: 'Ofrece un botón para descargar el CV en ese idioma (nunca descarga solo).',
        },
        mostrar_enlace: {
            valores: enlaces,
            valorOpcional: false,
            descripcion: 'Ofrece un botón para abrir un enlace (LinkedIn, GitHub, o la demo, el repositorio o el video de un proyecto). '
                + 'Usala cuando mencionás uno de esos enlaces, con la URL exacta de los datos (nunca se abre solo).',
        },
    };
    return catalogo;
}

/**
 * Propósito: saber si un tipo de acción existe en el catálogo.
 * Precondiciones: `catalogo` fue creado con crearCatalogoAcciones.
 * Parámetros:
 *   - tipo: tipo de acción recibido del modelo.
 *   - catalogo: catálogo de acciones permitidas.
 * Retorna: true si el catálogo tiene ese tipo como propiedad propia (así "toString" no cuenta).
 * Subtarea reutilizada en: esAccionValida.
 */
export function esTipoDeAccionConocido(tipo, catalogo) {
    const conocido = Object.hasOwn(catalogo, tipo);
    return conocido;
}

/**
 * Propósito: saber si el valor de una acción está permitido por su definición.
 * Precondiciones: `definicion` es una entrada del catálogo.
 * Parámetros:
 *   - valor: valor recibido del modelo.
 *   - definicion: { valores, valorOpcional }.
 * Retorna: true si el valor está en la lista, o si falta y la acción lo permite.
 * Subtarea reutilizada en: esAccionValida.
 */
export function esValorPermitido(valor, definicion) {
    const permitido = (!tieneContenido(valor) && definicion.valorOpcional) || definicion.valores.includes(valor);
    return permitido;
}

/**
 * Propósito: verificar que una acción exista en el catálogo y tenga un valor permitido.
 * Precondiciones: `catalogo` fue creado con crearCatalogoAcciones.
 * Parámetros:
 *   - accion: { tipo, valor } tal como la devolvió el modelo (puede ser cualquier valor).
 *   - catalogo: catálogo de acciones permitidas.
 * Retorna: true si la acción se puede devolver al frontend.
 * Subtarea reutilizada en: puedeAgregarseAccion.
 */
export function esAccionValida(accion, catalogo) {
    const valida = esObjetoPlano(accion)
        && esTipoDeAccionConocido(accion.tipo, catalogo)
        && esValorPermitido(accion.valor, catalogo[accion.tipo]);
    return valida;
}

/**
 * Propósito: saber si una acción puede sumarse a la lista que se devuelve.
 * Precondiciones: `catalogo` fue creado con crearCatalogoAcciones.
 * Parámetros:
 *   - accion: acción recibida del modelo.
 *   - cantidadAgregadas: cuántas acciones ya se agregaron.
 *   - tiposUsados: Set con los tipos ya agregados.
 *   - catalogo: catálogo de acciones permitidas.
 * Retorna: true si hay lugar, la acción es válida y su tipo no se repite.
 * Subtarea reutilizada en: filtrarAccionesValidas.
 */
export function puedeAgregarseAccion(accion, cantidadAgregadas, tiposUsados, catalogo) {
    const puede = cantidadAgregadas < LIMITES.accionesMaximas
        && esAccionValida(accion, catalogo)
        && !tiposUsados.has(accion.tipo);
    return puede;
}

/**
 * Propósito: quedarse solo con las acciones válidas, sin repetir tipos y con un tope.
 * Precondiciones: `catalogo` fue creado con crearCatalogoAcciones.
 * Parámetros:
 *   - acciones: lo que devolvió el modelo (puede no ser un arreglo).
 *   - catalogo: catálogo de acciones permitidas.
 * Retorna: arreglo de { tipo, valor } (valor es null cuando la acción no lo lleva).
 */
export function filtrarAccionesValidas(acciones, catalogo) {
    const resultado = [];
    const tiposUsados = new Set();
    const lista = Array.isArray(acciones) ? acciones : [];
    for (const accion of lista) {
        if (puedeAgregarseAccion(accion, resultado.length, tiposUsados, catalogo)) {
            tiposUsados.add(accion.tipo);
            resultado.push({ tipo: accion.tipo, valor: tieneContenido(accion.valor) ? accion.valor : null });
        }
    }
    return resultado;
}

/**
 * Propósito: describir el catálogo en texto para el prompt del modelo.
 * Precondiciones: `catalogo` fue creado con crearCatalogoAcciones.
 * Parámetros:
 *   - catalogo: catálogo de acciones permitidas.
 * Retorna: una línea por acción, con sus valores permitidos.
 * Subtarea reutilizada en: construirInstruccionSistema (prompt.js).
 */
export function describirAccionesParaPrompt(catalogo) {
    const lineas = Object.entries(catalogo).map(([tipo, definicion]) => {
        const valores = definicion.valores.map((valor) => `"${valor}"`).join(', ');
        const opcional = definicion.valorOpcional ? ' (valor opcional)' : '';
        return `- ${tipo}: ${definicion.descripcion} Valores: ${valores}${opcional}.`;
    });
    const descripcion = lineas.join('\n');
    return descripcion;
}
