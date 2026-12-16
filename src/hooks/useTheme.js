import { useState, useEffect } from 'react';

export const useTheme = () => {
    // Inicializar el estado leyendo el localStorage
    const [darkMode, setDarkMode] = useState(() => {
        return localStorage.getItem('theme') !== 'light';
    });

    // Efecto para cambiar la clase del body cuando darkMode cambia
    useEffect(() => {
        if (darkMode) {
            document.body.classList.remove('light-mode');
        } else {
            document.body.classList.add('light-mode');
        }
    }, [darkMode]);

    /**
     * Propósito: poner un tema concreto y recordarlo para la próxima visita.
     * Precondiciones: ninguna.
     * Parámetros:
     *   - oscuro: true para el modo oscuro, false para el claro.
     * Retorna: nada.
     * Subtarea reutilizada en: toggleTheme y en el chatbot (acción cambiar_tema).
     */
    const definirTema = (oscuro) => {
        setDarkMode(oscuro);
        localStorage.setItem('theme', oscuro ? 'dark' : 'light');
    };

    const toggleTheme = () => definirTema(!darkMode);

    return { darkMode, toggleTheme, definirTema };
};
