// Transforma los datos del portfolio (src/data y src/i18n) en el conocimiento
// que usa el agente. Son funciones puras: no leen archivos ni dependen de Vite,
// así se pueden testear sin levantar nada.
import { estaDefinido } from '../src/utilidades/condiciones.js';

const IDIOMAS = ['es', 'en'];

// Solo se copian estos campos. Cualquier campo nuevo (por ejemplo `referencia`,
// que tiene teléfonos) queda afuera hasta que se agregue acá a propósito.
const CAMPOS_PROYECTO = ['titulo', 'tipo', 'descripcion', 'tecnologias', 'demo', 'repo', 'video'];
const CAMPOS_ESTUDIO = ['titulo', 'institucion', 'estado', 'promedio', 'descripcion', 'idConstancia'];
const CAMPOS_CERTIFICADO = ['id', 'titulo', 'institucion', 'duracion', 'fecha'];

// Números de teléfono: "+" seguido de 8 o más dígitos, o 10 o más dígitos seguidos.
const PATRON_TELEFONO = /\+\d{8,}|\b\d{10,}\b/g;

/**
 * Propósito: copiar de un objeto solo los campos indicados que tengan valor.
 * Precondiciones: `objeto` es un objeto plano.
 * Parámetros:
 *   - objeto: objeto de origen.
 *   - campos: nombres de los campos que se pueden copiar.
 * Retorna: un objeto nuevo con los campos permitidos que no sean undefined.
 * Subtarea reutilizada en: extraerConocimientoIdioma (proyectos, estudios y certificados).
 */
export function elegirCampos(objeto, campos) {
    const resultado = {};
    for (const campo of campos) {
        if (estaDefinido(objeto[campo])) resultado[campo] = objeto[campo];
    }
    return resultado;
}

/**
 * Propósito: saber si un idioma es el español.
 * Precondiciones: ninguna.
 * Parámetros:
 *   - idioma: código de idioma.
 * Retorna: true si es 'es'.
 * Subtarea reutilizada en: extraerHabilidades.
 */
export function esIdiomaEspanol(idioma) {
    const espanol = idioma === 'es';
    return espanol;
}

/**
 * Propósito: obtener la lista de habilidades en un idioma.
 * Precondiciones: cada habilidad tiene `name`, `category`, `description` (inglés) y `description_es`.
 * Parámetros:
 *   - habilidades: el arreglo `allSkills` de proyectos.js.
 *   - idioma: 'es' o 'en'.
 * Retorna: arreglo de { nombre, categoria, descripcion }.
 */
export function extraerHabilidades(habilidades, idioma) {
    const campoDescripcion = esIdiomaEspanol(idioma) ? 'description_es' : 'description';
    const resultado = habilidades.map((habilidad) => ({
        nombre: habilidad.name,
        categoria: habilidad.category,
        descripcion: habilidad[campoDescripcion],
    }));
    return resultado;
}

/**
 * Propósito: copiar un proyecto con sus campos permitidos y, si tiene referencia laboral,
 *   solo su nombre y puesto (los mismos datos que muestra la tarjeta del proyecto).
 * Precondiciones: ninguna.
 * Parámetros:
 *   - proyecto: un proyecto de src/data/proyectos.js.
 * Retorna: el proyecto con los campos de CAMPOS_PROYECTO y, si corresponde, { referencia: { nombre, puesto } }.
 *   El contacto de la referencia (su teléfono) nunca se copia.
 * Subtarea reutilizada en: extraerConocimientoIdioma.
 */
export function extraerProyecto(proyecto) {
    const resultado = elegirCampos(proyecto, CAMPOS_PROYECTO);
    if (estaDefinido(proyecto.referencia)) {
        resultado.referencia = { nombre: proyecto.referencia.Nombre, puesto: proyecto.referencia.Puesto };
    }
    return resultado;
}

/**
 * Propósito: armar el conocimiento del agente para un idioma.
 * Precondiciones: `fuentes` trae los datos de ambos idiomas (ver extraerConocimiento).
 * Parámetros:
 *   - fuentes: { sobreMi, redes, proyectos, estudios, certificados, habilidades, textos }.
 *   - idioma: 'es' o 'en'.
 * Retorna: { perfil, proyectos, estudios, certificados, habilidades, preguntasFijas }.
 */
export function extraerConocimientoIdioma(fuentes, idioma) {
    const perfil = fuentes.sobreMi[idioma];
    const conocimiento = {
        perfil: { titulo: perfil.title, parrafos: perfil.paragraphs, redes: fuentes.redes },
        proyectos: fuentes.proyectos[idioma].map(extraerProyecto),
        estudios: fuentes.estudios[idioma].map((estudio) => elegirCampos(estudio, CAMPOS_ESTUDIO)),
        certificados: fuentes.certificados[idioma].map((certificado) => elegirCampos(certificado, CAMPOS_CERTIFICADO)),
        habilidades: extraerHabilidades(fuentes.habilidades, idioma),
        preguntasFijas: fuentes.textos[idioma].chatbot.opciones.map((opcion) => ({
            texto: opcion.text,
            respuesta: opcion.reply,
        })),
    };
    return conocimiento;
}

/**
 * Propósito: armar el conocimiento del agente en todos los idiomas.
 * Precondiciones: cada fuente tiene las claves 'es' y 'en', salvo `habilidades`, que es un solo arreglo.
 * Parámetros:
 *   - fuentes: { sobreMi, redes, proyectos, estudios, certificados, habilidades, textos }.
 * Retorna: { es: {...}, en: {...} }.
 */
export function extraerConocimiento(fuentes) {
    const conocimiento = {};
    for (const idioma of IDIOMAS) {
        conocimiento[idioma] = extraerConocimientoIdioma(fuentes, idioma);
    }
    return conocimiento;
}

/**
 * Propósito: detectar datos personales que no deben llegar al agente (por ahora, teléfonos).
 * Precondiciones: ninguna.
 * Parámetros:
 *   - texto: el conocimiento ya serializado como texto.
 * Retorna: arreglo con las coincidencias encontradas (vacío si no hay ninguna).
 */
export function buscarDatosSensibles(texto) {
    const coincidencias = texto.match(PATRON_TELEFONO) ?? [];
    return coincidencias;
}
