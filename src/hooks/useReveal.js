import { useEffect, useRef } from 'react';

/**
 * Revela elementos al entrar en pantalla: les agrega la clase `reveal`
 * una sola vez, y el CSS de cada sección decide cómo se anima.
 *
 * @param {string} selector - Elementos a observar dentro del contenedor
 *   (ej: '.card-proyecto').
 * @param {string} [clave] - Cambia cuando se renderizan elementos nuevos
 *   (filtro, idioma...) para volver a observarlos.
 * @returns {import('react').RefObject} Ref para el contenedor de la sección.
 */
export function useReveal(selector, clave = '') {
    const contenedorRef = useRef(null);

    useEffect(() => {
        const contenedor = contenedorRef.current;
        if (!contenedor) return undefined;

        const elementos = contenedor.querySelectorAll(selector);

        // Sin IntersectionObserver (navegadores viejos), se muestra todo de una
        if (typeof IntersectionObserver === 'undefined') {
            elementos.forEach((elemento) => elemento.classList.add('reveal'));
            return undefined;
        }

        const observer = new IntersectionObserver((entries) => {
            entries.forEach((entry) => {
                if (entry.isIntersecting) {
                    entry.target.classList.add('reveal');
                    observer.unobserve(entry.target);
                }
            });
        }, { threshold: 0.1 });

        elementos.forEach((elemento) => observer.observe(elemento));
        return () => observer.disconnect();
    }, [selector, clave]);

    return contenedorRef;
}
