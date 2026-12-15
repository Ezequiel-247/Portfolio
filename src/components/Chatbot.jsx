import { useEffect, useRef } from 'react';
import '../style/Chatbot.css';
import { useChatbot } from '../hooks/useChatbot';
import { useLanguage } from '../context/LanguageContext';

const Chatbot = () => {
    const { traducir } = useLanguage();
    // Consumimos el estado de la conversación desde nuestro hook personalizado
    const {
        isOpen, 
        setIsOpen, 
        hasOpened, 
        setHasOpened, 
        messages,
        isTyping,
        opciones,
        handleOptionClick 
    } = useChatbot();

    // Ref para apuntar al final del contenedor de mensajes
    const messagesEndRef = useRef(null);
    // Ref al contenedor flotante, para poder "empujarlo" hacia arriba cuando el footer aparece
    const containerRef = useRef(null);

    useEffect(() => {
        // Scrollea automáticamente hacia el último mensaje cuando la lista cambia
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages, isTyping]);

    useEffect(() => {
        const container = containerRef.current;
        if (!container) return;

        // Con el chat abierto, la ventana en mobile es fullscreen (position: fixed; inset: 0).
        // Cualquier transform en el contenedor padre la rompe (pasa a posicionarse relativa
        // al padre en vez de al viewport), así que mientras esté abierto no la tocamos.
        if (isOpen) {
            container.style.transform = '';
            return;
        }

        let frameId = null;

        const updatePosition = () => {
            // Apuntamos solo a la franja final del footer (marca + links), no a toda
            // la sección de Contacto, que arranca mucho antes en la página.
            const footerBottom = document.querySelector('.footer-bottom');
            if (!footerBottom) return;
            const overlap = window.innerHeight - footerBottom.getBoundingClientRect().top;
            container.style.transform = overlap > 0 ? `translateY(-${overlap}px)` : '';
        };

        const onScroll = () => {
            if (frameId) return;
            frameId = requestAnimationFrame(() => {
                updatePosition();
                frameId = null;
            });
        };

        updatePosition();
        window.addEventListener('scroll', onScroll, { passive: true });
        window.addEventListener('resize', onScroll);

        return () => {
            window.removeEventListener('scroll', onScroll);
            window.removeEventListener('resize', onScroll);
            if (frameId) cancelAnimationFrame(frameId);
        };
    }, [isOpen]);

    return (
        <div className="chatbot-container" ref={containerRef}>
            {!isOpen ? (
                <>
                    {!hasOpened && (
                        <div className="chatbot-tooltip">
                            {traducir('chatbot.saludoGlobo')}
                        </div>
                    )}
                    <button
                        // Mientras nunca se abrió, el botón "invita" con un pulso
                        className={`btn-primary chatbot-toggle-btn ${!hasOpened ? 'chatbot-toggle-btn--invite' : ''}`}
                        aria-label={traducir('chatbot.abrir')}
                        onClick={() => { setIsOpen(true); setHasOpened(true); }}
                    >
                        💬
                    </button>
                </>
            ) : (
                <div className="chatbot-window">
                    <div className="chatbot-header">
                        <div className="chatbot-header-left">
                            <span className="material-symbols-outlined chatbot-header-icon">
                                smart_toy
                            </span>
                            <p className="chatbot-header-title">{traducir('chatbot.titulo')}</p>
                        </div>
                        <button
                            onClick={() => setIsOpen(false)}
                            className="chatbot-close-btn"
                            aria-label={traducir('chatbot.cerrar')}
                        >
                            ✖
                        </button>
                    </div>

                    <div className="chatbot-messages" aria-live="polite">
                        {messages.map((msg, idx) => (
                            <div
                                key={idx}
                                className={`chatbot-message ${msg.sender === 'user' ? 'chatbot-message--user' : 'chatbot-message--bot'}`}
                            >
                                {msg.text}
                                {msg.actionUrl && (
                                    <a
                                        href={msg.actionUrl}
                                        // Si el link tiene ".pdf", le indicamos al navegador que lo descargue en lugar de redireccionar
                                        download={msg.actionUrl.includes('.pdf') ? true : undefined}
                                        target={msg.actionUrl.startsWith('http') ? '_blank' : undefined}
                                        rel={msg.actionUrl.startsWith('http') ? 'noopener noreferrer' : undefined}
                                        onClick={() => setIsOpen(false)}
                                        className="chatbot-message-action"
                                    >
                                        {msg.actionText}
                                    </a>
                                )}
                            </div>
                        ))}
                        {isTyping && (
                            <div
                                className="chatbot-message chatbot-message--bot chatbot-typing"
                                role="img"
                                aria-label={traducir('chatbot.escribiendo')}
                            >
                                <span /><span /><span />
                            </div>
                        )}
                        {/* Este div invisible siempre estará al final para que el auto-scroll apunte aquí */}
                        <div ref={messagesEndRef} />
                    </div>

                    <div className="chatbot-options">
                        {opciones.map((opt, idx) => (
                            <button 
                                key={idx}
                                onClick={() => handleOptionClick(opt)}
                                className="chatbot-option-btn"
                                // --i escalona la entrada de cada opción (efecto cascada)
                                style={{ '--i': idx }}
                            >
                                {opt.text}
                            </button>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
};
export default Chatbot;