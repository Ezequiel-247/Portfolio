// Datos y dobles de prueba compartidos por los tests del Worker.
import { estaDefinido } from '../src/utilidades/condiciones.js';

/**
 * Propósito: crear un conocimiento mínimo con la misma forma que generado/conocimiento.json.
 * Precondiciones: ninguna.
 * Parámetros: ninguno.
 * Retorna: { version, es, en }.
 * Subtarea reutilizada en: chat.test.js, manejarPedido.test.js y conocimiento.test.js.
 */
export function crearConocimientoDePrueba() {
    const idioma = (pregunta) => ({
        perfil: { titulo: 'Ezequiel Ortiz — Desarrollador Full Stack', parrafos: ['• Backend con Python.'] },
        proyectos: [{
            titulo: 'Sistema de Turnos',
            tipo: 'personal',
            descripcion: 'Producto SaaS.',
            tecnologias: { backend: ['Django'], frontend: ['React'] },
            demo: 'https://demo.ejemplo',
        }],
        estudios: [{ titulo: 'Tecnicatura', institucion: 'UNAHUR', estado: 'Graduado', descripcion: 'Programación.' }],
        certificados: [{ id: 'bases-de-datos-utn', titulo: 'Bases de Datos', institucion: 'UTN', duracion: '45 h', fecha: '2026' }],
        habilidades: [{ nombre: 'Python', categoria: 'Backend', descripcion: 'APIs.' }],
        preguntasFijas: [
            { texto: pregunta, respuesta: 'Python y React.' },
            { texto: '¿Qué estudió?', respuesta: 'Tecnicatura.' },
        ],
    });
    const conocimiento = {
        version: 'v-prueba',
        es: idioma('¿Qué tecnologías maneja?'),
        en: idioma('Which technologies does he work with?'),
    };
    return conocimiento;
}

/**
 * Propósito: simular la Cache API de Cloudflare con un Map.
 * Precondiciones: ninguna.
 * Parámetros: ninguno.
 * Retorna: objeto con match, put y el Map interno `entradas`.
 * Subtarea reutilizada en: cache.test.js, chat.test.js y manejarPedido.test.js.
 */
export function crearAlmacenCacheFalso() {
    const entradas = new Map();
    const almacen = {
        entradas,
        /**
         * Propósito: buscar una respuesta guardada, como caches.default.match.
         * Precondiciones: ninguna.
         * Parámetros:
         *   - clave: URL usada como clave.
         * Retorna: Promise con un Response, o undefined si no hay nada guardado.
         */
        async match(clave) {
            const texto = entradas.get(clave);
            const respuesta = estaDefinido(texto) ? new Response(texto) : undefined;
            return respuesta;
        },
        /**
         * Propósito: guardar una respuesta, como caches.default.put.
         * Precondiciones: `respuesta` es un Response cuyo cuerpo todavía no se leyó.
         * Parámetros:
         *   - clave: URL usada como clave.
         *   - respuesta: el Response a guardar.
         * Retorna: Promise sin valor.
         */
        async put(clave, respuesta) {
            entradas.set(clave, await respuesta.text());
        },
    };
    return almacen;
}

/**
 * Propósito: crear una respuesta de Gemini con el JSON de salida indicado.
 * Precondiciones: ninguna.
 * Parámetros:
 *   - salida: objeto que el modelo "escribió" ({ texto, acciones, fueraDeTema }).
 *   - extra: campos extra del candidato (por ejemplo finishReason).
 * Retorna: el JSON de respuesta de generateContent.
 * Subtarea reutilizada en: gemini.test.js.
 */
export function crearRespuestaGemini(salida, extra = {}) {
    const respuesta = {
        candidates: [{
            content: { role: 'model', parts: [{ text: JSON.stringify(salida) }] },
            finishReason: 'STOP',
            ...extra,
        }],
    };
    return respuesta;
}
