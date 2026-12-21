import { useEffect, useState } from 'react';

/**
 * Propósito: saber si el navegador puede avisar cuando un elemento entra o sale de pantalla.
 * Precondiciones: ninguna.
 * Retorna: true si existe IntersectionObserver (no existe en jsdom, por ejemplo).
 * Subtarea reutilizada en: useSeccionVisible.
 */
function puedeObservarVisibilidad() {
    return typeof IntersectionObserver !== 'undefined';
}

/**
 * Propósito: indicar si una sección de la página está (aunque sea en parte) en pantalla.
 * Precondiciones: la sección tiene un id en el DOM cuando se monta el componente que lo usa.
 * Parámetros: idSeccion — id del elemento a observar (ej. 'contacto').
 * Retorna: true mientras la sección se ve en pantalla.
 */
export function useSeccionVisible(idSeccion) {
    const [visible, setVisible] = useState(false);

    useEffect(() => {
        const seccion = document.getElementById(idSeccion);
        let observador = null;
        if (seccion && puedeObservarVisibilidad()) {
            observador = new IntersectionObserver(([entrada]) => setVisible(entrada.isIntersecting));
            observador.observe(seccion);
        }
        return () => observador?.disconnect();
    }, [idSeccion]);

    return visible;
}
