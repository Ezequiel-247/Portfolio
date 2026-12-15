import { describe, it, expect, vi, afterEach } from 'vitest';
import { render } from '@testing-library/react';
import { useReveal } from './useReveal.js';

// Componente mínimo que usa el hook como lo haría una sección real
function Seccion({ clave = '' }) {
    const ref = useReveal('.item', clave);
    return (
        <section ref={ref}>
            <div className="item" data-testid="a" />
            <div className="item" data-testid="b" />
            <div className="otro" data-testid="c" />
        </section>
    );
}

// IntersectionObserver falso: guarda los elementos observados y permite
// simular desde el test que entran en pantalla.
function instalarObserverFalso() {
    const instancias = [];
    class ObserverFalso {
        constructor(callback) {
            this.callback = callback;
            this.observados = new Set();
            instancias.push(this);
        }
        observe(elemento) { this.observados.add(elemento); }
        unobserve(elemento) { this.observados.delete(elemento); }
        disconnect() { this.observados.clear(); }
        entrar(elemento) {
            this.callback([{ target: elemento, isIntersecting: true }]);
        }
    }
    vi.stubGlobal('IntersectionObserver', ObserverFalso);
    return instancias;
}

describe('useReveal', () => {
    afterEach(() => {
        vi.unstubAllGlobals();
    });

    it('observa solo los elementos del selector y no los revela antes de tiempo', () => {
        const instancias = instalarObserverFalso();
        const { getByTestId } = render(<Seccion />);

        const observer = instancias.at(-1);
        expect(observer.observados.has(getByTestId('a'))).toBe(true);
        expect(observer.observados.has(getByTestId('c'))).toBe(false);
        expect(getByTestId('a')).not.toHaveClass('reveal');
    });

    it('agrega "reveal" al entrar en pantalla y deja de observar ese elemento', () => {
        const instancias = instalarObserverFalso();
        const { getByTestId } = render(<Seccion />);
        const observer = instancias.at(-1);
        const elemento = getByTestId('a');

        observer.entrar(elemento);

        expect(elemento).toHaveClass('reveal');
        expect(getByTestId('b')).not.toHaveClass('reveal');
        expect(observer.observados.has(elemento)).toBe(false);
    });

    it('sin IntersectionObserver muestra todo de una', () => {
        vi.stubGlobal('IntersectionObserver', undefined);
        const { getByTestId } = render(<Seccion />);

        expect(getByTestId('a')).toHaveClass('reveal');
        expect(getByTestId('b')).toHaveClass('reveal');
        expect(getByTestId('c')).not.toHaveClass('reveal');
    });

    it('al cambiar la clave vuelve a observar (ej: después de filtrar)', () => {
        const instancias = instalarObserverFalso();
        const { rerender } = render(<Seccion clave="todos" />);
        const cantidadInicial = instancias.length;

        rerender(<Seccion clave="laboral" />);

        expect(instancias.length).toBe(cantidadInicial + 1);
    });
});
