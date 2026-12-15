import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
    construirCuerpoGemini,
    consultarModelo,
    extraerTextoDelCandidato,
    interpretarRespuestaGemini,
    interpretarSalidaDelModelo,
} from '../src/proveedor/gemini.js';
import { crearRespuestaGemini } from './ayudantes.js';

const consultaBase = {
    apiKey: 'clave',
    modelo: 'gemini-prueba',
    nivelRazonamiento: 'LOW',
    instruccionSistema: 'Reglas',
    historial: [{ rol: 'usuario', texto: 'hola' }, { rol: 'asistente', texto: '¡Hola!' }],
    mensaje: '¿Sabe Django?',
};

const salidaValida = { texto: 'Sí, sabe Django.', acciones: [], fueraDeTema: false };

/**
 * Propósito: crear un fetch falso que responde siempre lo mismo.
 * Precondiciones: ninguna.
 * Parámetros:
 *   - estado: código HTTP.
 *   - cuerpo: objeto a devolver como JSON.
 * Retorna: función con la firma de fetch, espiada con vi.fn.
 * Subtarea reutilizada en: los tests de consultarModelo de este archivo.
 */
function crearFetchFalso(estado, cuerpo) {
    const fetchFalso = vi.fn(async () => new Response(JSON.stringify(cuerpo), { status: estado }));
    return fetchFalso;
}

beforeEach(() => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
});

afterEach(() => {
    vi.restoreAllMocks();
});

describe('construirCuerpoGemini', () => {
    it('convierte roles, agrega el mensaje al final y pide salida JSON', () => {
        const cuerpo = construirCuerpoGemini(consultaBase);
        expect(cuerpo.systemInstruction.parts[0].text).toBe('Reglas');
        expect(cuerpo.contents.map((item) => item.role)).toEqual(['user', 'model', 'user']);
        expect(cuerpo.contents.at(-1).parts[0].text).toBe('¿Sabe Django?');
        expect(cuerpo.generationConfig.responseMimeType).toBe('application/json');
        expect(cuerpo.generationConfig.thinkingConfig.thinkingLevel).toBe('LOW');
    });
});

describe('extraerTextoDelCandidato', () => {
    it('ignora las partes de razonamiento', () => {
        const candidato = { content: { parts: [{ text: 'pensando...', thought: true }, { text: '{"a":1}' }] } };
        expect(extraerTextoDelCandidato(candidato)).toBe('{"a":1}');
    });

    it('devuelve vacío si no hay partes', () => {
        expect(extraerTextoDelCandidato(undefined)).toBe('');
    });
});

describe('interpretarSalidaDelModelo', () => {
    it('acepta un JSON válido y completa valores por defecto', () => {
        expect(interpretarSalidaDelModelo('{"texto":" Hola "}')).toEqual({ texto: 'Hola', acciones: [], fueraDeTema: false });
    });

    it('rechaza JSON cortado o sin texto', () => {
        expect(interpretarSalidaDelModelo('{"texto": "Ho')).toBeNull();
        expect(interpretarSalidaDelModelo('{"texto": ""}')).toBeNull();
        expect(interpretarSalidaDelModelo('null')).toBeNull();
    });
});

describe('interpretarRespuestaGemini', () => {
    it('detecta bloqueos del prompt y de la respuesta', () => {
        expect(interpretarRespuestaGemini({ promptFeedback: { blockReason: 'SAFETY' } })).toEqual({ ok: false, motivo: 'bloqueado' });
        expect(interpretarRespuestaGemini(crearRespuestaGemini(salidaValida, { finishReason: 'SAFETY' })))
            .toEqual({ ok: false, motivo: 'bloqueado' });
    });

    it('una respuesta cortada por tokens se trata como error', () => {
        const cortada = { candidates: [{ content: { parts: [{ text: '{"texto": "Ho' }] }, finishReason: 'MAX_TOKENS' }] };
        expect(interpretarRespuestaGemini(cortada)).toEqual({ ok: false, motivo: 'error' });
    });
});

describe('consultarModelo', () => {
    it('devuelve la salida del modelo y manda la clave por encabezado', async () => {
        const fetchFalso = crearFetchFalso(200, crearRespuestaGemini(salidaValida));
        const resultado = await consultarModelo(consultaBase, fetchFalso);
        expect(resultado).toEqual({ ok: true, salida: salidaValida });
        const [url, opciones] = fetchFalso.mock.calls[0];
        expect(url).toContain('/models/gemini-prueba:generateContent');
        expect(url).not.toContain('clave');
        expect(opciones.headers['x-goog-api-key']).toBe('clave');
    });

    it('429 se traduce en cupo_agotado', async () => {
        const resultado = await consultarModelo(consultaBase, crearFetchFalso(429, { error: {} }));
        expect(resultado).toEqual({ ok: false, motivo: 'cupo_agotado' });
    });

    it('503 se traduce en sobrecargado', async () => {
        const resultado = await consultarModelo(consultaBase, crearFetchFalso(503, { error: {} }));
        expect(resultado).toEqual({ ok: false, motivo: 'sobrecargado' });
    });

    it('otros errores HTTP se traducen en error', async () => {
        const resultado = await consultarModelo(consultaBase, crearFetchFalso(500, { error: {} }));
        expect(resultado).toEqual({ ok: false, motivo: 'error' });
    });

    it('el tiempo máximo agotado se traduce en demora', async () => {
        const fetchLento = vi.fn(async () => {
            throw new DOMException('timeout', 'TimeoutError');
        });
        expect(await consultarModelo(consultaBase, fetchLento)).toEqual({ ok: false, motivo: 'demora' });
    });

    it('sin API key no llama a la red', async () => {
        const fetchFalso = crearFetchFalso(200, {});
        const resultado = await consultarModelo({ ...consultaBase, apiKey: undefined }, fetchFalso);
        expect(resultado).toEqual({ ok: false, motivo: 'error' });
        expect(fetchFalso).not.toHaveBeenCalled();
    });
});
