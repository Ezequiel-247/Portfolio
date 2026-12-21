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
    // Ventana del chatbot: vive acá para que otros componentes puedan abrirla
    // (por ejemplo, el botón "Interactuá con el chat" de la card del asistente).
    const [chatAbierto, setChatAbierto] = useState(false);
    // Si alguna vez se abrió: apaga el globo de saludo y el pulso del botón
    const [chatYaAbierto, setChatYaAbierto] = useState(false);

    /**
     * Propósito: abrir la ventana del chatbot desde cualquier parte de la página.
     * Precondiciones: ninguna.
     * Retorna: nada (marca el chat como abierto y como abierto alguna vez).
     */
    const abrirChat = () => {
        setChatAbierto(true);
        setChatYaAbierto(true);
    };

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
        chatAbierto,
        setChatAbierto,
        chatYaAbierto,
        setChatYaAbierto,
        abrirChat,
    };

    return <PaginaContext.Provider value={valor}>{children}</PaginaContext.Provider>;
};

// eslint-disable-next-line react-refresh/only-export-components
export const usePagina = () => useContext(PaginaContext);
