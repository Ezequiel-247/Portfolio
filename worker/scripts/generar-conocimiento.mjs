// Genera worker/generado/conocimiento.json a partir de los datos del portfolio.
// Usa Vite para cargar los archivos de src/data, porque importan imágenes
// (Vite las convierte en rutas de texto). Uso: npm run conocimiento
import { createHash } from 'node:crypto';
import { mkdir, writeFile } from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createServer } from 'vite';
import { hayElementos } from '../src/utilidades/condiciones.js';
import { buscarDatosSensibles, extraerConocimiento } from './extraerConocimiento.js';

const CARPETA_WORKER = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const RAIZ_PORTFOLIO = resolve(CARPETA_WORKER, '..');
const ARCHIVO_SALIDA = resolve(CARPETA_WORKER, 'generado', 'conocimiento.json');

/**
 * Propósito: cargar los módulos de datos del portfolio con Vite.
 * Precondiciones: Vite está instalado en la raíz del portfolio.
 * Parámetros: ninguno.
 * Retorna: Promise con { sobreMi, redes, proyectos, estudios, certificados, habilidades, textos }.
 */
async function cargarFuentes() {
    const servidor = await createServer({
        root: RAIZ_PORTFOLIO,
        configFile: false,
        logLevel: 'error',
        appType: 'custom',
        server: { middlewareMode: true, hmr: false },
    });
    let fuentes;
    try {
        const [sobreMi, proyectos, estudios, certificados, es, en] = await Promise.all([
            servidor.ssrLoadModule('/src/data/sobreMi.js'),
            servidor.ssrLoadModule('/src/data/proyectos.js'),
            servidor.ssrLoadModule('/src/data/estudios.js'),
            servidor.ssrLoadModule('/src/data/certificados.js'),
            servidor.ssrLoadModule('/src/i18n/es.js'),
            servidor.ssrLoadModule('/src/i18n/en.js'),
        ]);
        fuentes = {
            sobreMi: sobreMi.textoSobreMi,
            redes: sobreMi.redes,
            proyectos: proyectos.listaProyectos,
            estudios: estudios.estudios,
            certificados: certificados.certificados,
            habilidades: proyectos.allSkills,
            textos: { es: es.es, en: en.en },
        };
    } finally {
        await servidor.close();
    }
    return fuentes;
}

/**
 * Propósito: calcular una versión corta que cambia cada vez que cambia el conocimiento.
 * Precondiciones: ninguna.
 * Parámetros:
 *   - texto: el conocimiento serializado.
 * Retorna: los primeros 16 caracteres del hash SHA-256 en hexadecimal.
 */
function calcularVersion(texto) {
    const version = createHash('sha256').update(texto).digest('hex').slice(0, 16);
    return version;
}

/**
 * Propósito: generar y guardar el archivo de conocimiento.
 * Precondiciones: se ejecuta desde Node con acceso de escritura a worker/generado.
 * Parámetros: ninguno.
 * Retorna: Promise con el código de salida del proceso (0 si salió bien, 1 si encontró datos sensibles).
 */
async function generar() {
    const conocimiento = extraerConocimiento(await cargarFuentes());
    const texto = JSON.stringify(conocimiento);
    const sensibles = buscarDatosSensibles(texto);
    let codigoSalida = 0;
    if (hayElementos(sensibles)) {
        console.error(`Se encontraron posibles datos personales en el conocimiento: ${sensibles.join(', ')}`);
        codigoSalida = 1;
    } else {
        const archivo = { version: calcularVersion(texto), ...conocimiento };
        await mkdir(dirname(ARCHIVO_SALIDA), { recursive: true });
        await writeFile(ARCHIVO_SALIDA, JSON.stringify(archivo, null, 2), 'utf-8');
        console.log(`Conocimiento generado (versión ${archivo.version}).`);
    }
    return codigoSalida;
}

process.exitCode = await generar();
