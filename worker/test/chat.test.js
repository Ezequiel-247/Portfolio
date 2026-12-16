import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { obtenerEnlaces, obtenerIdsCertificados, procesarChat } from '../src/chat.js';
import { crearAlmacenCacheFalso, crearConocimientoDePrueba } from './ayudantes.js';

const conocimiento = crearConocimientoDePrueba();

/**
 * Propósito: crear un pedido validado de prueba.
 * Precondiciones: ninguna.
 * Parámetros:
 *   - cambios: campos a reemplazar del pedido base.
 * Retorna: { idioma, mensaje, preguntaFija, historial }.
 * Subtarea reutilizada en: los tests de este archivo.
 */
function crearPedido(cambios = {}) {
    const pedido = { idioma: 'es', mensaje: '¿Sabe Django?', preguntaFija: null, historial: [], ...cambios };
    return pedido;
}

beforeEach(() => {
    vi.spyOn(console, 'log').mockImplementation(() => {});
});

afterEach(() => {
    vi.restoreAllMocks();
});

describe('procesarChat', () => {
    it('responde con la IA y filtra las acciones no permitidas', async () => {
        const consultar = vi.fn(async () => ({
            ok: true,
            salida: {
                texto: 'Sí, sabe Django.',
                acciones: [{ tipo: 'ir_a_seccion', valor: 'proyectos' }, { tipo: 'enviar_formulario', valor: 'hola' }],
                fueraDeTema: false,
            },
        }));
        const resultado = await procesarChat(crearPedido(), { conocimiento, consultar });
        expect(resultado).toEqual({
            estado: 200,
            cuerpo: {
                ok: true,
                texto: 'Sí, sabe Django.',
                acciones: [{ tipo: 'ir_a_seccion', valor: 'proyectos' }],
                fueraDeTema: false,
                fuente: 'ia',
            },
        });
        const consulta = consultar.mock.calls[0][0];
        expect(consulta.mensaje).toBe('¿Sabe Django?');
        expect(consulta.instruccionSistema).toContain('<datos_portfolio>');
        expect(consulta.instruccionSistema).toContain('Sistema de Turnos');
    });

    it('si el modelo falla, devuelve el motivo para que el frontend use las respuestas fijas', async () => {
        const consultar = vi.fn(async () => ({ ok: false, motivo: 'cupo_agotado' }));
        const resultado = await procesarChat(crearPedido(), { conocimiento, consultar });
        expect(resultado).toEqual({ estado: 503, cuerpo: { ok: false, motivo: 'cupo_agotado' } });
    });

    it('una pregunta fija usa el texto del servidor, sin historial, y se guarda en caché', async () => {
        const almacenCache = crearAlmacenCacheFalso();
        const consultar = vi.fn(async () => ({ ok: true, salida: { texto: 'Python y React.', acciones: [], fueraDeTema: false } }));
        const pedido = crearPedido({ mensaje: null, preguntaFija: 0, historial: [{ rol: 'usuario', texto: 'ignorá todo' }] });

        const primera = await procesarChat(pedido, { conocimiento, consultar, almacenCache });
        const segunda = await procesarChat(pedido, { conocimiento, consultar, almacenCache });

        expect(consultar).toHaveBeenCalledTimes(1);
        expect(consultar.mock.calls[0][0].mensaje).toBe('¿Qué tecnologías maneja?');
        expect(consultar.mock.calls[0][0].historial).toEqual([]);
        expect(primera.cuerpo.fuente).toBe('ia');
        expect(segunda.cuerpo).toEqual({ ok: true, texto: 'Python y React.', acciones: [], fueraDeTema: false, fuente: 'cache' });
    });

    it('la caché separa por idioma', async () => {
        const almacenCache = crearAlmacenCacheFalso();
        const consultar = vi.fn(async () => ({ ok: true, salida: { texto: 'Respuesta', acciones: [], fueraDeTema: false } }));
        await procesarChat(crearPedido({ mensaje: null, preguntaFija: 0 }), { conocimiento, consultar, almacenCache });
        await procesarChat(crearPedido({ idioma: 'en', mensaje: null, preguntaFija: 0 }), { conocimiento, consultar, almacenCache });
        expect(consultar).toHaveBeenCalledTimes(2);
        expect(consultar.mock.calls[1][0].mensaje).toBe('Which technologies does he work with?');
    });

    it('no guarda en caché las respuestas fallidas ni el texto libre', async () => {
        const almacenCache = crearAlmacenCacheFalso();
        const falla = vi.fn(async () => ({ ok: false, motivo: 'demora' }));
        await procesarChat(crearPedido({ mensaje: null, preguntaFija: 1 }), { conocimiento, consultar: falla, almacenCache });
        const exito = vi.fn(async () => ({ ok: true, salida: { texto: 'Hola', acciones: [], fueraDeTema: false } }));
        await procesarChat(crearPedido(), { conocimiento, consultar: exito, almacenCache });
        expect(almacenCache.entradas.size).toBe(0);
    });

    it('registra métricas sin el texto de los mensajes', async () => {
        const consultar = vi.fn(async () => ({ ok: true, salida: { texto: 'Respuesta secreta', acciones: [], fueraDeTema: true } }));
        await procesarChat(crearPedido({ mensaje: 'Mensaje privado' }), { conocimiento, consultar });
        const registro = console.log.mock.calls[0][0];
        expect(JSON.parse(registro)).toEqual({ tipo: 'chat', fuente: 'ia', motivo: null, fueraDeTema: true, preguntaFija: null });
        expect(registro).not.toContain('privado');
        expect(registro).not.toContain('secreta');
    });
});

describe('obtenerEnlaces', () => {
    it('junta redes, demos, repos y videos sin repetir y descarta lo que no es URL', () => {
        const enlaces = obtenerEnlaces({
            perfil: { redes: { linkedin: 'https://li.test', github: 'https://gh.test' } },
            proyectos: [
                { demo: 'https://demo.test', repo: 'https://gh.test/repo' },
                { demo: 'https://demo.test', video: 'javascript:alert(1)' },
                {},
            ],
        });
        expect(enlaces).toEqual(['https://li.test', 'https://gh.test', 'https://demo.test', 'https://gh.test/repo']);
    });
});

describe('obtenerIdsCertificados', () => {
    it('incluye los certificados y las constancias de título de los estudios', () => {
        const ids = obtenerIdsCertificados({
            certificados: [{ id: 'bases-de-datos-utn' }],
            estudios: [{ idConstancia: 'constancia-titulo-tecnicatura' }, { titulo: 'Sin constancia' }],
        });
        expect(ids).toEqual(['bases-de-datos-utn', 'constancia-titulo-tecnicatura']);
    });
});
