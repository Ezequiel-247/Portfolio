import { describe, expect, it } from 'vitest';
import { esObjetoPlano, estaDefinido, hayElementos, tieneContenido } from '../src/utilidades/condiciones.js';

describe('condiciones', () => {
    it('estaDefinido solo es false con undefined', () => {
        expect(estaDefinido(undefined)).toBe(false);
        expect([null, '', 0, false].every(estaDefinido)).toBe(true);
    });

    it('tieneContenido descarta undefined, null y texto vacío', () => {
        expect([undefined, null, ''].some(tieneContenido)).toBe(false);
        expect([0, false, 'a', []].every(tieneContenido)).toBe(true);
    });

    it('esObjetoPlano descarta null, arreglos y primitivos', () => {
        expect(esObjetoPlano({})).toBe(true);
        expect([null, [], 'x', 1, undefined].some(esObjetoPlano)).toBe(false);
    });

    it('hayElementos', () => {
        expect(hayElementos([1])).toBe(true);
        expect(hayElementos([])).toBe(false);
    });
});
