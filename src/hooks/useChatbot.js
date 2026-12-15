import { useState, useEffect } from 'react';
import { useLanguage } from '../context/LanguageContext';

export const useChatbot = () => {
    const { language, traducir } = useLanguage();
    const [isOpen, setIsOpen] = useState(false);
    const [hasOpened, setHasOpened] = useState(false);
    // Muestra el indicador "escribiendo..." mientras el bot "prepara" la respuesta
    const [isTyping, setIsTyping] = useState(false);

    const [messages, setMessages] = useState(() => [{ sender: 'bot', text: traducir('chatbot.saludo') }]);

    // El saludo inicial se congelaba en el idioma activo al montar el componente
    // (Chatbot está siempre montado en App.jsx). Reiniciamos la conversación al
    // cambiar de idioma para evitar mezclar mensajes en español con botones en inglés.
    // `traducir` solo cambia cuando cambia el idioma (useCallback en el contexto).
    useEffect(() => {
        setMessages([{ sender: 'bot', text: traducir('chatbot.saludo') }]);
    }, [traducir]);

    const handleOptionClick = (option) => {
        setMessages(prev => [...prev, { sender: 'user', text: option.text }]);
        setIsTyping(true);

        setTimeout(() => {
            setIsTyping(false);
            setMessages(prev => [...prev, {
                sender: 'bot',
                text: option.reply,
                actionUrl: option.actionUrl,
                actionText: option.actionText
            }]);
        }, 800);
    };

    // Preguntas y respuestas del chatbot: viven en los diccionarios (src/i18n)
    const opciones = traducir('chatbot.opciones');

    // Retornamos todo lo que el componente visual necesite
    return { language, isOpen, setIsOpen, hasOpened, setHasOpened, messages, isTyping, opciones, handleOptionClick };
};
