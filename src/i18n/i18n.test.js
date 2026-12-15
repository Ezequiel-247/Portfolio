import { describe, it, expect } from 'vitest';
import { es } from './es.js';
import { en } from './en.js';
import { buscarTraduccion } from './buscarTraduccion.js';

// Lista todas las rutas de un diccionario: 'proyectos.titulo',
// 'chatbot.opciones.0.reply'... Así se comparan ambos idiomas de una vez.
function rutasDe(valor, prefijo = '') {
    if (valor === null || typeof valor !== 'object') return [prefijo];
    return Object.entries(valor).flatMap(([clave, hijo]) =>
        rutasDe(hijo, prefijo ? `${prefijo}.${clave}` : clave)
    );
}

// Variables {entre llaves} que usa cada texto
function variablesDe(texto) {
    return [...String(texto).matchAll(/\{(\w+)\}/g)].map(([, nombre]) => nombre).sort();
}

describe('diccionarios de traducción', () => {
    it('español e inglés tienen exactamente las mismas claves', () => {
        const rutasEs = rutasDe(es).sort();
        const rutasEn = rutasDe(en).sort();

        // Si falla, el diff muestra qué clave falta y en qué idioma
        expect(rutasEn).toEqual(rutasEs);
    });

    it('ningún texto quedó vacío', () => {
        const vacias = rutasDe(es)
            .flatMap((ruta) => [['es', ruta], ['en', ruta]])
            .filter(([idioma, ruta]) => {
                const valor = buscarTraduccion(idioma === 'es' ? es : en, ruta);
                return typeof valor === 'string' && valor.trim() === '';
            });

        expect(vacias).toEqual([]);
    });

    it('cada texto usa las mismas variables en ambos idiomas', () => {
        const distintas = rutasDe(es).filter((ruta) =>
            variablesDe(buscarTraduccion(es, ruta)).join() !==
            variablesDe(buscarTraduccion(en, ruta)).join()
        );

        expect(distintas).toEqual([]);
    });
});

describe('buscarTraduccion', () => {
    const diccionario = {
        saludo: 'Hola',
        proyectos: { irA: 'Ir al proyecto {numero}' },
        opciones: [{ text: 'A' }],
    };

    it('encuentra textos anidados con una ruta de puntos', () => {
        expect(buscarTraduccion(diccionario, 'saludo')).toBe('Hola');
        expect(buscarTraduccion(diccionario, 'proyectos.irA', { numero: 3 })).toBe('Ir al proyecto 3');
    });

    it('devuelve listas tal cual (ej: las opciones del chatbot)', () => {
        expect(buscarTraduccion(diccionario, 'opciones')).toEqual([{ text: 'A' }]);
    });

    it('si falta una variable deja la marca a la vista en vez de "undefined"', () => {
        expect(buscarTraduccion(diccionario, 'proyectos.irA')).toBe('Ir al proyecto {numero}');
    });

    it('si la clave no existe devuelve la clave, para detectarla fácil en pantalla', () => {
        expect(buscarTraduccion(diccionario, 'no.existe')).toBe('no.existe');
    });
});
