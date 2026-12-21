import { useEffect, useRef, useState } from 'react';
import '../style/Chatbot.css';
import { useChatbot } from '../hooks/useChatbot';
import { useSeccionVisible } from '../hooks/useSeccionVisible';
import { useLanguage } from '../context/LanguageContext';
import { AGENTE } from '../agente/config';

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
        handleOptionClick,
        enviarMensaje,
        iaDisponible,
        conversacionIniciada,
        puedeReintentarIA,
        reintentarIA
    } = useChatbot();
    // En Contacto el globo de saludo taparía el botón "Enviar Mensaje" (sobre todo en celular)
    const contactoVisible = useSeccionVisible('contacto');
    const mostrarGlobo = !hasOpened && !contactoVisible;
    // Lo que el usuario está escribiendo en el campo de texto
    const [texto, setTexto] = useState('');
    // Panel de preguntas sugeridas, plegado una vez que empieza la conversación
    const [sugerenciasAbiertas, setSugerenciasAbiertas] = useState(false);
    // Sin IA las opciones son la única forma de seguir: entonces nunca se pliegan
    const puedePlegarOpciones = conversacionIniciada && iaDisponible;
    const mostrarOpciones = !puedePlegarOpciones || sugerenciasAbiertas;

    const enviar = (event) => {
        event.preventDefault();
        enviarMensaje(texto);
        setTexto('');
        setSugerenciasAbiertas(false);
    };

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
                    {mostrarGlobo && (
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
                                {/* Botones de la respuesta: enlaces de las respuestas fijas o acciones de la IA
                                    que necesitan un clic (descargar el CV, ir a una sección en el celular) */}
                                {msg.botones.map((boton) => (
                                    <a
                                        key={boton.href}
                                        href={boton.href}
                                        // Si el link tiene ".pdf", le indicamos al navegador que lo descargue en lugar de redireccionar
                                        download={boton.href.includes('.pdf') ? true : undefined}
                                        target={boton.href.startsWith('http') ? '_blank' : undefined}
                                        rel={boton.href.startsWith('http') ? 'noopener noreferrer' : undefined}
                                        onClick={() => setIsOpen(false)}
                                        className="chatbot-message-action"
                                    >
                                        {boton.texto ?? traducir(boton.clave)}
                                    </a>
                                ))}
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

                    {/* Con la conversación empezada (y la IA activa), las opciones se pliegan
                        detrás de un botón para dejarle el lugar a los mensajes */}
                    {puedePlegarOpciones && (
                        <button
                            type="button"
                            className="chatbot-sugerencias-toggle"
                            onClick={() => setSugerenciasAbiertas((abiertas) => !abiertas)}
                            aria-expanded={sugerenciasAbiertas}
                            aria-controls="chatbot-opciones"
                        >
                            <span className="material-symbols-outlined" aria-hidden="true">lightbulb</span>
                            {traducir('chatbot.sugerencias')}
                            <span
                                className={`material-symbols-outlined chatbot-sugerencias-flecha ${sugerenciasAbiertas ? 'chatbot-sugerencias-flecha--abierta' : ''}`}
                                aria-hidden="true"
                            >
                                expand_more
                            </span>
                        </button>
                    )}
                    {mostrarOpciones && (
                    <div className="chatbot-options" id="chatbot-opciones">
                        {opciones.map((opt, idx) => (
                            <button
                                key={idx}
                                onClick={() => { setSugerenciasAbiertas(false); handleOptionClick(opt, idx); }}
                                disabled={isTyping}
                                className="chatbot-option-btn"
                                // --i escalona la entrada de cada opción (efecto cascada)
                                style={{ '--i': idx }}
                            >
                                {opt.text}
                            </button>
                        ))}
                    </div>
                    )}

                    <form className="chatbot-form" onSubmit={enviar}>
                        <input
                            type="text"
                            className="chatbot-input"
                            value={texto}
                            onChange={(event) => setTexto(event.target.value)}
                            maxLength={AGENTE.largoMaximoMensaje}
                            disabled={!iaDisponible}
                            placeholder={traducir(iaDisponible ? 'chatbot.placeholder' : 'chatbot.placeholderSinIA')}
                            aria-label={traducir('chatbot.placeholder')}
                            // Al pasar el cursor por el campo bloqueado, explica por qué
                            title={iaDisponible ? undefined : traducir('chatbot.iaNoDisponible')}
                        />
                        <button
                            type="submit"
                            className="chatbot-send-btn"
                            disabled={!iaDisponible || isTyping}
                            aria-label={traducir('chatbot.enviar')}
                            title={traducir('chatbot.enviar')}
                        >
                            <span className="material-symbols-outlined" aria-hidden="true">send</span>
                        </button>
                    </form>
                    {iaDisponible && <p className="chatbot-aviso-ia">{traducir('chatbot.avisoIA')}</p>}
                    {/* La IA se apagó por una falla: se explica por qué y se puede volver a intentar */}
                    {puedeReintentarIA && (
                        <p className="chatbot-aviso-ia chatbot-aviso-ia--sin-ia" role="status">
                            {traducir('chatbot.iaNoDisponible')}{' '}
                            <button type="button" className="chatbot-reintentar-btn" onClick={reintentarIA}>
                                {traducir('chatbot.reintentar')}
                            </button>
                        </p>
                    )}
                </div>
            )}
        </div>
    );
};
export default Chatbot;