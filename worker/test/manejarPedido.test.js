import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { manejarPedido } from '../src/http/manejarPedido.js';
import { estaDefinido, tieneContenido } from '../src/utilidades/condiciones.js';
import { crearConocimientoDePrueba } from './ayudantes.js';

const ORIGEN = 'https://portfolio.ejemplo';
const env = { ORIGENES_PERMITIDOS: `${ORIGEN}, http://localhost:5173/` };

/**
 * Propósito: saber si el cuerpo de prueba ya es texto (por ejemplo, un JSON roto a propósito).
 * Precondiciones: ninguna.
 * Parámetros:
 *   - cuerpo: cualquier valor.
 * Retorna: true si es un string.
 * Subtarea reutilizada en: serializarCuerpo.
 */
function esCuerpoYaArmado(cuerpo) {
    const armado = typeof cuerpo === 'string';
    return armado;
}

/**
 * Propósito: convertir el cuerpo de prueba en el texto que se envía.
 * Precondiciones: ninguna.
 * Parámetros:
 *   - cuerpo: texto ya armado, objeto a serializar o undefined (sin cuerpo).
 * Retorna: el texto del cuerpo, o undefined si no hay.
 * Subtarea reutilizada en: crearRequest.
 */
function serializarCuerpo(cuerpo) {
    let texto;
    if (esCuerpoYaArmado(cuerpo)) {
        texto = cuerpo;
    } else if (estaDefinido(cuerpo)) {
        texto = JSON.stringify(cuerpo);
    }
    return texto;
}

/**
 * Propósito: crear un pedido HTTP de prueba.
 * Precondiciones: ninguna.
 * Parámetros:
 *   - opciones: { ruta, metodo, origen, cuerpo } (todas opcionales).
 * Retorna: un Request.
 * Subtarea reutilizada en: los tests de este archivo.
 */
function crearRequest({ ruta = '/chat', metodo = 'POST', origen = ORIGEN, cuerpo } = {}) {
    const headers = { 'Content-Type': 'application/json', 'CF-Connecting-IP': '1.2.3.4' };
    if (tieneContenido(origen)) headers.Origin = origen;
    const request = new Request(`https://agente.ejemplo${ruta}`, {
        method: metodo,
        headers,
        body: serializarCuerpo(cuerpo),
    });
    return request;
}

/**
 * Propósito: crear dependencias de prueba con un modelo que siempre responde bien.
 * Precondiciones: ninguna.
 * Parámetros:
 *   - cambios: dependencias a reemplazar.
 * Retorna: { conocimiento, consultar, limitador }.
 * Subtarea reutilizada en: los tests de este archivo.
 */
function crearDependencias(cambios = {}) {
    const dependencias = {
        conocimiento: crearConocimientoDePrueba(),
        consultar: vi.fn(async () => ({ ok: true, salida: { texto: 'Hola', acciones: [], fueraDeTema: false } })),
        limitador: { limit: vi.fn(async () => ({ success: true })) },
        ...cambios,
    };
    return dependencias;
}

beforeEach(() => {
    vi.spyOn(console, 'log').mockImplementation(() => {});
    vi.spyOn(console, 'error').mockImplementation(() => {});
});

afterEach(() => {
    vi.restoreAllMocks();
});

describe('manejarPedido', () => {
    it('responde el chat con encabezados CORS del origen', async () => {
        const respuesta = await manejarPedido(crearRequest({ cuerpo: { idioma: 'es', mensaje: 'hola' } }), env, crearDependencias());
        expect(respuesta.status).toBe(200);
        expect(respuesta.headers.get('Access-Control-Allow-Origin')).toBe(ORIGEN);
        expect(await respuesta.json()).toEqual({ ok: true, texto: 'Hola', acciones: [], fueraDeTema: false, fuente: 'ia' });
    });

    it('acepta el origen aunque en la configuración tenga barra final', async () => {
        const request = crearRequest({ origen: 'http://localhost:5173', cuerpo: { idioma: 'es', mensaje: 'hola' } });
        expect((await manejarPedido(request, env, crearDependencias())).status).toBe(200);
    });

    it('responde el preflight', async () => {
        const respuesta = await manejarPedido(crearRequest({ metodo: 'OPTIONS' }), env, crearDependencias());
        expect(respuesta.status).toBe(204);
        expect(respuesta.headers.get('Access-Control-Allow-Methods')).toContain('POST');
    });

    it('rechaza rutas inexistentes', async () => {
        const respuesta = await manejarPedido(crearRequest({ ruta: '/otra' }), env, crearDependencias());
        expect(respuesta.status).toBe(404);
    });

    it('rechaza orígenes no permitidos sin encabezados CORS y sin llamar al modelo', async () => {
        const dependencias = crearDependencias();
        const respuesta = await manejarPedido(
            crearRequest({ origen: 'https://otro-sitio.com', cuerpo: { idioma: 'es', mensaje: 'hola' } }), env, dependencias,
        );
        expect(respuesta.status).toBe(403);
        expect(respuesta.headers.get('Access-Control-Allow-Origin')).toBeNull();
        expect(dependencias.consultar).not.toHaveBeenCalled();
    });

    it('rechaza pedidos sin origen', async () => {
        const respuesta = await manejarPedido(crearRequest({ origen: null, cuerpo: { idioma: 'es', mensaje: 'hola' } }), env, crearDependencias());
        expect(respuesta.status).toBe(403);
    });

    it('rechaza métodos que no son POST', async () => {
        const respuesta = await manejarPedido(crearRequest({ metodo: 'GET' }), env, crearDependencias());
        expect(respuesta.status).toBe(405);
    });

    it.each([
        ['JSON inválido', '{no es json'],
        ['cuerpo demasiado grande', JSON.stringify({ idioma: 'es', mensaje: 'a'.repeat(40000) })],
        ['pedido que no pasa la validación', { idioma: 'fr', mensaje: 'hola' }],
    ])('responde 400 ante %s', async (_, cuerpo) => {
        const dependencias = crearDependencias();
        const respuesta = await manejarPedido(crearRequest({ cuerpo }), env, dependencias);
        expect(respuesta.status).toBe(400);
        expect((await respuesta.json()).motivo).toBe('pedido_invalido');
        expect(dependencias.consultar).not.toHaveBeenCalled();
    });

    it('responde 429 cuando el visitante superó el límite, usando su IP como clave', async () => {
        const limitador = { limit: vi.fn(async () => ({ success: false })) };
        const dependencias = crearDependencias({ limitador });
        const respuesta = await manejarPedido(crearRequest({ cuerpo: { idioma: 'es', mensaje: 'hola' } }), env, dependencias);
        expect(respuesta.status).toBe(429);
        expect(await respuesta.json()).toEqual({ ok: false, motivo: 'limite_usuario' });
        expect(limitador.limit).toHaveBeenCalledWith({ key: '1.2.3.4' });
        expect(dependencias.consultar).not.toHaveBeenCalled();
    });

    it('responde 503 con el motivo cuando el modelo falla', async () => {
        const dependencias = crearDependencias({ consultar: vi.fn(async () => ({ ok: false, motivo: 'demora' })) });
        const respuesta = await manejarPedido(crearRequest({ cuerpo: { idioma: 'es', mensaje: 'hola' } }), env, dependencias);
        expect(respuesta.status).toBe(503);
        expect(await respuesta.json()).toEqual({ ok: false, motivo: 'demora' });
    });
});
