import { describe, expect, it } from 'vitest';
import { revisarCodigo } from '../scripts/revisar-convenciones.mjs';

const CONTRATO = '/**\n * Propósito: prueba.\n */\n';

/**
 * Propósito: obtener solo los textos de los problemas encontrados en un código.
 * Precondiciones: `codigo` es JavaScript válido.
 * Parámetros:
 *   - codigo: el código a revisar.
 * Retorna: arreglo con el texto de cada problema.
 * Subtarea reutilizada en: los tests de este archivo.
 */
function problemasDe(codigo) {
    const problemas = revisarCodigo(codigo).map(({ problema }) => problema);
    return problemas;
}

describe('revisarCodigo', () => {
    it('acepta código que cumple las convenciones', () => {
        const codigo = `${CONTRATO}export function esPar(numero) {
            const par = numero % 2 === 0;
            return par;
        }
        ${CONTRATO}export function describir(numero) {
            let texto = 'impar';
            if (esPar(numero)) texto = 'par';
            const signo = !esPar(numero) ? '-' : '+';
            [1, 2].filter((n) => n > 1);
            return texto + signo;
        }`;
        expect(problemasDe(codigo)).toEqual([]);
    });

    it('detecta funciones con más de un return', () => {
        const codigo = `${CONTRATO}function f(x) {
            if (x) return 1;
            return 2;
        }`;
        expect(problemasDe(codigo)).toEqual(['la función tiene 2 return']);
    });

    it('no cuenta los return de funciones internas', () => {
        const codigo = `${CONTRATO}function f(lista) {
            const dobles = lista.map((x) => { return x * 2; });
            return dobles;
        }`;
        expect(problemasDe(codigo)).toEqual([]);
    });

    it('detecta condiciones sin nombre en if y ternarios', () => {
        const codigo = `${CONTRATO}function f(x) {
            let y = 0;
            if (x > 1) y = 1;
            const z = x === 2 ? 1 : 0;
            return y + z;
        }`;
        expect(problemasDe(codigo)).toEqual([
            'la condición no tiene nombre (extraela a una función predicado)',
            'la condición no tiene nombre (extraela a una función predicado)',
        ]);
    });

    it('detecta funciones declaradas y métodos sin contrato, pero no callbacks', () => {
        const codigo = `function sinContrato() {
            const objeto = { metodo() { const v = 1; return v; } };
            return objeto;
        }
        [1].forEach((n) => n);`;
        expect(problemasDe(codigo)).toEqual([
            'la función no tiene contrato (comentario con "Propósito:")',
            'la función no tiene contrato (comentario con "Propósito:")',
        ]);
    });

    it('un comentario separado por código no cuenta como contrato', () => {
        const codigo = `${CONTRATO}const x = 1;\nfunction f() { return x; }`;
        expect(problemasDe(codigo)).toEqual(['la función no tiene contrato (comentario con "Propósito:")']);
    });
});
