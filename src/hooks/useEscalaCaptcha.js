import { useEffect, useRef, useState } from 'react';

// Medidas fijas del widget de Google reCAPTCHA en tamaño normal: Google no lo hace adaptable.
export const ANCHO_CAPTCHA = 304;
export const ALTO_CAPTCHA = 78;

/**
 * Propósito: calcular cuánto hay que achicar el captcha para que entre en el ancho disponible.
 * Precondiciones: anchoDisponible es un número mayor o igual a 0.
 * Parámetros: anchoDisponible — ancho en px del contenedor del captcha.
 * Retorna: un número entre 0 y 1 (1 = tamaño original, nunca se agranda).
 * Subtarea reutilizada en: useEscalaCaptcha.
 */
export function calcularEscalaCaptcha(anchoDisponible) {
    return Math.min(1, anchoDisponible / ANCHO_CAPTCHA);
}

/**
 * Propósito: saber si el navegador puede avisar cuando cambia el tamaño de un elemento.
 * Precondiciones: ninguna.
 * Retorna: true si existe ResizeObserver (no existe en jsdom, por ejemplo).
 * Subtarea reutilizada en: useEscalaCaptcha.
 */
function puedeObservarTamanio() {
    return typeof ResizeObserver !== 'undefined';
}

/**
 * Propósito: escalar el widget de reCAPTCHA para que no se desborde del formulario
 *   en tablets angostas y celulares.
 * Precondiciones: contenedorRef se asigna al div que envuelve al captcha.
 * Retorna: { contenedorRef, estiloContenedor, estiloCaptcha } para aplicar en el JSX.
 */
export function useEscalaCaptcha() {
    const contenedorRef = useRef(null);
    const [escala, setEscala] = useState(1);

    useEffect(() => {
        const contenedor = contenedorRef.current;
        let observador = null;
        if (contenedor && puedeObservarTamanio()) {
            observador = new ResizeObserver(([entrada]) => {
                setEscala(calcularEscalaCaptcha(entrada.contentRect.width));
            });
            observador.observe(contenedor);
        }
        return () => observador?.disconnect();
    }, []);

    // El captcha va en posición absoluta para que sus 304px no le impongan un ancho mínimo
    // al formulario: si no, la grilla de contacto se estira y el formulario se sale de la pantalla.
    const estiloContenedor = { position: 'relative', width: '100%', height: `${ALTO_CAPTCHA * escala}px` };
    const estiloCaptcha = {
        position: 'absolute',
        top: 0,
        left: 0,
        width: `${ANCHO_CAPTCHA}px`,
        transform: `scale(${escala})`,
        transformOrigin: 'left top'
    };

    return { contenedorRef, estiloContenedor, estiloCaptcha };
}
