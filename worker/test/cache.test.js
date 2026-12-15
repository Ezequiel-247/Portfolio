import { describe, expect, it, vi } from 'vitest';
import { buscarEnCache, crearClaveCache, guardarEnCache } from '../src/cache.js';
import { crearAlmacenCacheFalso } from './ayudantes.js';

describe('crearClaveCache', () => {
    it('incluye versión de datos, idioma y pregunta', () => {
        expect(crearClaveCache('abc123', 'es', 2)).toBe('https://cache.agente-portfolio.interno/v1/abc123/es/2');
    });

    it('cambia cuando cambia la versión de los datos', () => {
        expect(crearClaveCache('v1', 'es', 0)).not.toBe(crearClaveCache('v2', 'es', 0));
    });
});

describe('buscarEnCache y guardarEnCache', () => {
    it('guarda y recupera el contenido', async () => {
        const almacen = crearAlmacenCacheFalso();
        const contenido = { texto: 'Hola', acciones: [], fueraDeTema: false };
        expect(await guardarEnCache(almacen, 'https://x/1', contenido)).toBe(true);
        expect(await buscarEnCache(almacen, 'https://x/1')).toEqual(contenido);
    });

    it('devuelve null si no hay nada guardado', async () => {
        expect(await buscarEnCache(crearAlmacenCacheFalso(), 'https://x/2')).toBeNull();
    });

    it('funciona sin caché disponible', async () => {
        expect(await buscarEnCache(undefined, 'https://x/3')).toBeNull();
        expect(await guardarEnCache(undefined, 'https://x/3', {})).toBe(false);
    });

    it('si la caché falla, no rompe el chat', async () => {
        vi.spyOn(console, 'error').mockImplementation(() => {});
        const almacenRoto = {
            match: () => Promise.reject(new Error('falla')),
            put: () => Promise.reject(new Error('falla')),
        };
        expect(await buscarEnCache(almacenRoto, 'https://x/4')).toBeNull();
        expect(await guardarEnCache(almacenRoto, 'https://x/4', {})).toBe(false);
        vi.restoreAllMocks();
    });
});
