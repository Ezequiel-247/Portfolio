import { createContext, useContext, useState } from 'react';
import { useTheme } from '../hooks/useTheme';

// Estado de la página que el chatbot también puede cambiar (acciones de la IA):
// tema, filtros de proyectos y habilidades, y el certificado abierto.
// Antes vivía dentro de cada componente; acá lo comparten los componentes y el chatbot.
const PaginaContext = createContext();

export const PaginaProvider = ({ children }) => {
    const { darkMode, toggleTheme, definirTema } = useTheme();
    const [filtroProyectos, setFiltroProyectos] = useState('todos');
    const [categoriaHabilidades, setCategoriaHabilidades] = useState('all');
    // { imagen, titulo } del certificado abierto en el modal, o null
    const [certificadoSeleccionado, setCertificadoSeleccionado] = useState(null);

    const valor = {
        darkMode,
        toggleTheme,
        definirTema,
        filtroProyectos,
        setFiltroProyectos,
        categoriaHabilidades,
        setCategoriaHabilidades,
        certificadoSeleccionado,
        setCertificadoSeleccionado,
    };

    return <PaginaContext.Provider value={valor}>{children}</PaginaContext.Provider>;
};

// eslint-disable-next-line react-refresh/only-export-components
export const usePagina = () => useContext(PaginaContext);
