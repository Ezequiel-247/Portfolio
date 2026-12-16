import { createContext, useState, useContext, useEffect, useCallback } from 'react';
import { es } from '../i18n/es';
import { en } from '../i18n/en';
import { buscarTraduccion } from '../i18n/buscarTraduccion';

const diccionarios = { es, en };

const LanguageContext = createContext();

export const LanguageProvider = ({ children }) => {
    const [language, setLanguage] = useState('es'); // Español por defecto

    useEffect(() => {
        document.documentElement.lang = language;
    }, [language]);

    const toggleLanguage = () => {
        setLanguage(prev => (prev === 'es' ? 'en' : 'es'));
    };

    // Pone un idioma concreto (lo usa el chatbot con la acción cambiar_idioma).
    const cambiarIdioma = useCallback((idioma) => setLanguage(idioma), []);

    // useCallback: la función solo cambia al cambiar de idioma, así los efectos
    // que la usan como dependencia no se vuelven a ejecutar en cada render.
    const traducir = useCallback(
        (clave, variables) => buscarTraduccion(diccionarios[language], clave, variables),
        [language]
    );

    return (
        <LanguageContext.Provider value={{ language, toggleLanguage, cambiarIdioma, traducir }}>
            {children}
        </LanguageContext.Provider>
    );
};

// eslint-disable-next-line react-refresh/only-export-components
export const useLanguage = () => useContext(LanguageContext);
