// Convierte el conocimiento (generado/conocimiento.json) en texto ordenado para el modelo.
// Los datos son pocos, así que van completos en cada pedido (sin RAG).
import { tieneContenido } from '../utilidades/condiciones.js';

/**
 * Propósito: dar formato a una sección del contexto.
 * Precondiciones: ninguna.
 * Parámetros:
 *   - titulo: título de la sección.
 *   - lineas: arreglo de textos de la sección.
 * Retorna: la sección como texto, con un título Markdown.
 * Subtarea reutilizada en: construirContextoPortfolio (todas las secciones).
 */
export function formatearSeccion(titulo, lineas) {
    const seccion = `## ${titulo}\n${lineas.join('\n')}`;
    return seccion;
}

/**
 * Propósito: listar las tecnologías de un proyecto agrupadas por área.
 * Precondiciones: ninguna (si no hay tecnologías, devuelve texto vacío).
 * Parámetros:
 *   - tecnologias: objeto { area: [nombres] }, por ejemplo { backend: ['Python', 'Flask'] }.
 * Retorna: texto como "backend: Python, Flask; frontend: React".
 * Subtarea reutilizada en: formatearProyecto.
 */
export function formatearTecnologias(tecnologias) {
    const texto = Object.entries(tecnologias ?? {})
        .map(([area, nombres]) => `${area}: ${nombres.join(', ')}`)
        .join('; ');
    return texto;
}

/**
 * Propósito: dar formato a un proyecto.
 * Precondiciones: el proyecto tiene `titulo`, `tipo` y `descripcion`.
 * Parámetros:
 *   - proyecto: { titulo, tipo, descripcion, tecnologias?, demo?, repo?, video? }.
 * Retorna: el proyecto como texto de varias líneas.
 * Subtarea reutilizada en: construirContextoPortfolio.
 */
export function formatearProyecto(proyecto) {
    const lineas = [
        `### ${proyecto.titulo} (tipo: ${proyecto.tipo})`,
        proyecto.descripcion,
        `Tecnologías: ${formatearTecnologias(proyecto.tecnologias)}`,
    ];
    if (tieneContenido(proyecto.demo)) lineas.push(`Demo: ${proyecto.demo}`);
    if (tieneContenido(proyecto.repo)) lineas.push(`Repositorio: ${proyecto.repo}`);
    if (tieneContenido(proyecto.video)) lineas.push(`Video: ${proyecto.video}`);
    const texto = lineas.join('\n');
    return texto;
}

/**
 * Propósito: dar formato a un estudio.
 * Precondiciones: el estudio tiene `titulo`, `institucion`, `estado` y `descripcion`.
 * Parámetros:
 *   - estudio: { titulo, institucion, estado, promedio?, descripcion, idConstancia? }.
 * Retorna: el estudio en una línea.
 * Subtarea reutilizada en: construirContextoPortfolio.
 */
export function formatearEstudio(estudio) {
    const promedio = tieneContenido(estudio.promedio) ? `, ${estudio.promedio}` : '';
    const constancia = tieneContenido(estudio.idConstancia)
        ? ` Tiene una constancia de título en trámite que se puede mostrar [id: ${estudio.idConstancia}].`
        : '';
    const linea = `- ${estudio.titulo} — ${estudio.institucion} (${estudio.estado}${promedio}). ${estudio.descripcion}${constancia}`;
    return linea;
}

/**
 * Propósito: listar las redes públicas de Ezequiel para el contexto.
 * Precondiciones: ninguna (si no hay redes, devuelve una lista vacía).
 * Parámetros:
 *   - redes: { linkedin, github, instagram } o undefined.
 * Retorna: líneas "- LinkedIn: url".
 * Subtarea reutilizada en: construirContextoPortfolio.
 */
export function formatearRedes(redes) {
    const nombres = { linkedin: 'LinkedIn', github: 'GitHub', instagram: 'Instagram' };
    const lineas = Object.entries(redes ?? {}).map(([red, url]) => `- ${nombres[red] ?? red}: ${url}`);
    return lineas;
}

/**
 * Propósito: saber si un proyecto tiene una referencia laboral.
 * Precondiciones: ninguna.
 * Parámetros:
 *   - proyecto: un proyecto del conocimiento.
 * Retorna: true si tiene `referencia`.
 * Subtarea reutilizada en: formatearReferencias.
 */
export function tieneReferencia(proyecto) {
    const conReferencia = tieneContenido(proyecto.referencia);
    return conReferencia;
}

/**
 * Propósito: listar las referencias laborales (nombre, puesto y proyecto, nunca su contacto).
 * Precondiciones: ninguna.
 * Parámetros:
 *   - proyectos: proyectos del conocimiento.
 * Retorna: una línea por referencia.
 * Subtarea reutilizada en: construirContextoPortfolio.
 */
export function formatearReferencias(proyectos) {
    const lineas = proyectos
        .filter(tieneReferencia)
        .map((proyecto) => `- ${proyecto.referencia.nombre} (${proyecto.referencia.puesto}), en el proyecto "${proyecto.titulo}".`);
    return lineas;
}

/**
 * Propósito: armar todo el contexto del portfolio en un idioma.
 * Precondiciones: `conocimiento` es una de las entradas por idioma de generado/conocimiento.json.
 * Parámetros:
 *   - conocimiento: { perfil, proyectos, estudios, certificados, habilidades, preguntasFijas }.
 * Retorna: el contexto como texto.
 */
export function construirContextoPortfolio(conocimiento) {
    const secciones = [
        formatearSeccion('Perfil', [conocimiento.perfil.titulo, ...conocimiento.perfil.parrafos]),
        formatearSeccion('Redes (públicas, se pueden compartir)', formatearRedes(conocimiento.perfil.redes)),
        formatearSeccion(
            'Referencias laborales (nombre y puesto públicos; su contacto NO se comparte)',
            formatearReferencias(conocimiento.proyectos),
        ),
        formatearSeccion(
            'Respuestas aprobadas por Ezequiel (fuente más confiable)',
            conocimiento.preguntasFijas.map((pregunta) => `### ${pregunta.texto}\n${pregunta.respuesta}`),
        ),
        formatearSeccion('Proyectos', conocimiento.proyectos.map(formatearProyecto)),
        formatearSeccion('Estudios', conocimiento.estudios.map(formatearEstudio)),
        formatearSeccion(
            'Certificados',
            conocimiento.certificados.map((certificado) =>
                `- [id: ${certificado.id}] ${certificado.titulo} — ${certificado.institucion}, ${certificado.duracion}, ${certificado.fecha}`),
        ),
        formatearSeccion(
            'Stack tecnológico',
            conocimiento.habilidades.map((habilidad) => `- ${habilidad.nombre} (${habilidad.categoria}): ${habilidad.descripcion}`),
        ),
    ];
    const contexto = secciones.join('\n\n');
    return contexto;
}
