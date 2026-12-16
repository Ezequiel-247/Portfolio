import { describe, expect, it } from 'vitest';
import {
    crearCatalogoAcciones,
    describirAccionesParaPrompt,
    esAccionValida,
    filtrarAccionesValidas,
} from '../src/acciones.js';

const catalogo = crearCatalogoAcciones(['bases-de-datos-utn'], ['https://li.test']);

describe('esAccionValida', () => {
    it('acepta acciones del catálogo con valores permitidos', () => {
        expect(esAccionValida({ tipo: 'cambiar_tema', valor: 'claro' }, catalogo)).toBe(true);
        expect(esAccionValida({ tipo: 'ir_a_seccion', valor: 'contacto' }, catalogo)).toBe(true);
    });

    it('mostrar_certificado acepta un id existente o ningún valor', () => {
        expect(esAccionValida({ tipo: 'mostrar_certificado', valor: 'bases-de-datos-utn' }, catalogo)).toBe(true);
        expect(esAccionValida({ tipo: 'mostrar_certificado' }, catalogo)).toBe(true);
        expect(esAccionValida({ tipo: 'mostrar_certificado', valor: 'aws' }, catalogo)).toBe(false);
    });

    it('rechaza acciones inexistentes, valores fuera de la lista y basura', () => {
        expect(esAccionValida({ tipo: 'enviar_formulario', valor: 'hola' }, catalogo)).toBe(false);
        expect(esAccionValida({ tipo: 'cambiar_tema', valor: 'rosa' }, catalogo)).toBe(false);
        expect(esAccionValida({ tipo: 'cambiar_tema' }, catalogo)).toBe(false);
        expect(esAccionValida({ tipo: 'toString' }, catalogo)).toBe(false);
        expect(esAccionValida(null, catalogo)).toBe(false);
        expect(esAccionValida('ir_a_seccion', catalogo)).toBe(false);
    });
});

describe('filtrarAccionesValidas', () => {
    it('descarta inválidas, repite un tipo una sola vez y normaliza el valor', () => {
        const resultado = filtrarAccionesValidas([
            { tipo: 'ir_a_seccion', valor: 'proyectos' },
            { tipo: 'ir_a_seccion', valor: 'contacto' },
            { tipo: 'completar_formulario', valor: 'x' },
            { tipo: 'mostrar_certificado', valor: '' },
        ], catalogo);
        expect(resultado).toEqual([
            { tipo: 'ir_a_seccion', valor: 'proyectos' },
            { tipo: 'mostrar_certificado', valor: null },
        ]);
    });

    it('respeta el máximo de 3 acciones', () => {
        const resultado = filtrarAccionesValidas([
            { tipo: 'cambiar_tema', valor: 'claro' },
            { tipo: 'cambiar_idioma', valor: 'en' },
            { tipo: 'ir_a_seccion', valor: 'proyectos' },
            { tipo: 'filtrar_proyectos', valor: 'laboral' },
        ], catalogo);
        expect(resultado).toHaveLength(3);
    });

    it('devuelve un arreglo vacío si el modelo no mandó un arreglo', () => {
        expect(filtrarAccionesValidas('ir_a_seccion', catalogo)).toEqual([]);
        expect(filtrarAccionesValidas(undefined, catalogo)).toEqual([]);
    });
});

describe('describirAccionesParaPrompt', () => {
    it('lista todas las acciones con sus valores y no menciona ninguna sobre el formulario', () => {
        const texto = describirAccionesParaPrompt(catalogo);
        expect(texto).toContain('- cambiar_tema:');
        expect(texto).toContain('"bases-de-datos-utn" (valor opcional)');
        expect(texto).not.toMatch(/enviar_|completar_/);
    });
});

describe('mostrar_enlace', () => {
    it('acepta solo URLs que están en los datos', () => {
        expect(esAccionValida({ tipo: 'mostrar_enlace', valor: 'https://li.test' }, catalogo)).toBe(true);
        expect(esAccionValida({ tipo: 'mostrar_enlace', valor: 'https://sitio-malicioso.test' }, catalogo)).toBe(false);
        expect(esAccionValida({ tipo: 'mostrar_enlace', valor: null }, catalogo)).toBe(false);
    });
});
