import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { LanguageProvider, useLanguage } from '../context/LanguageContext.jsx';
import { PaginaProvider, usePagina } from '../context/PaginaContext.jsx';
import { useChatbot } from './useChatbot.js';

// Combina el toggle de idioma y el estado de la página con el hook del chatbot en un solo render,
// así el test puede cambiar el idioma "desde afuera" y ver qué cambiaron las acciones de la IA.
function useHarness(opciones) {
    const { toggleLanguage } = useLanguage();
    const pagina = usePagina();
    const chatbot = useChatbot(opciones);
    return { toggleLanguage, pagina, ...chatbot };
}

function Proveedores({ children }) {
    return (
        <LanguageProvider>
            <PaginaProvider>{children}</PaginaProvider>
        </LanguageProvider>
    );
}

// Sin IA configurada: el chat funciona solo con las respuestas fijas.
function renderChatbot() {
    return renderHook(() => useHarness({ iaConfigurada: false }), { wrapper: Proveedores });
}

// Con IA: `consultar` reemplaza al Worker real.
function renderChatbotConIA(consultar) {
    return renderHook(() => useHarness({ iaConfigurada: true, consultar }), { wrapper: Proveedores });
}

describe('useChatbot sin IA (respuestas fijas)', () => {
    beforeEach(() => {
        vi.useFakeTimers();
    });

    afterEach(() => {
        vi.useRealTimers();
    });

    it('arranca cerrado, sin haberse abierto, con el saludo inicial en español', () => {
        const { result } = renderChatbot();

        expect(result.current.isOpen).toBe(false);
        expect(result.current.hasOpened).toBe(false);
        expect(result.current.iaDisponible).toBe(false);
        expect(result.current.messages).toHaveLength(1);
        expect(result.current.messages[0].sender).toBe('bot');
        expect(result.current.messages[0].text).toMatch(/Hola/);
    });

    it('se abre desde afuera con abrirChat (botón de la card del asistente)', () => {
        const { result } = renderChatbot();

        act(() => result.current.pagina.abrirChat());

        expect(result.current.isOpen).toBe(true);
        expect(result.current.hasOpened).toBe(true);
    });

    it('expone 6 opciones de conversación en español', () => {
        const { result } = renderChatbot();
        expect(result.current.opciones).toHaveLength(6);
        expect(result.current.opciones[0].text).toBe('¿Qué tecnologías maneja?');
    });

    it('reinicia la conversación con el saludo en inglés al cambiar de idioma', () => {
        const { result } = renderChatbot();

        act(() => {
            result.current.toggleLanguage();
        });

        expect(result.current.language).toBe('en');
        expect(result.current.messages).toHaveLength(1);
        expect(result.current.messages[0].text).toMatch(/Hi!/);
        expect(result.current.opciones[0].text).toBe('Which technologies does he work with?');
    });

    it('al elegir una opción, agrega el mensaje del usuario al toque y la respuesta del bot 800ms después', () => {
        const { result } = renderChatbot();
        const opcion = result.current.opciones[0];

        act(() => {
            result.current.handleOptionClick(opcion, 0);
        });

        // Mensaje del usuario: inmediato
        expect(result.current.messages).toHaveLength(2);
        expect(result.current.messages[1]).toEqual({ sender: 'user', text: opcion.text, botones: [] });

        // Respuesta del bot: todavía no llegó
        act(() => {
            vi.advanceTimersByTime(799);
        });
        expect(result.current.messages).toHaveLength(2);

        // A los 800ms sí
        act(() => {
            vi.advanceTimersByTime(1);
        });
        expect(result.current.messages).toHaveLength(3);
        expect(result.current.messages[2]).toMatchObject({ sender: 'bot', text: opcion.reply });
    });

    it('muestra el indicador "escribiendo" solo mientras el bot prepara la respuesta', () => {
        const { result } = renderChatbot();
        expect(result.current.isTyping).toBe(false);

        act(() => {
            result.current.handleOptionClick(result.current.opciones[0], 0);
        });
        expect(result.current.isTyping).toBe(true);

        act(() => {
            vi.advanceTimersByTime(800);
        });
        expect(result.current.isTyping).toBe(false);
    });

    it('convierte el enlace de la opción en un botón (ej: descargar CV)', () => {
        const { result } = renderChatbot();
        const indiceCv = result.current.opciones.findIndex((o) => o.actionUrl?.includes('.pdf'));
        const opcionCv = result.current.opciones[indiceCv];

        act(() => {
            result.current.handleOptionClick(opcionCv, indiceCv);
        });
        act(() => {
            vi.advanceTimersByTime(800);
        });

        expect(result.current.messages.at(-1).botones).toEqual([
            { texto: opcionCv.actionText, href: opcionCv.actionUrl },
        ]);
    });

    it('sin IA no manda mensajes escritos', () => {
        const { result } = renderChatbot();
        act(() => {
            result.current.enviarMensaje('¿Sabe Docker?');
        });
        expect(result.current.messages).toHaveLength(1);
    });
});

describe('useChatbot con IA', () => {
    beforeEach(() => {
        sessionStorage.clear();
    });

    it('manda la pregunta escrita y muestra la respuesta de la IA', async () => {
        const consultar = vi.fn(async () => ({ ok: true, texto: 'Sí, usa Docker.', acciones: [], fueraDeTema: false }));
        const { result } = renderChatbotConIA(consultar);

        await act(async () => {
            result.current.enviarMensaje('  ¿Sabe Docker?  ');
        });

        expect(consultar).toHaveBeenCalledWith({ mensaje: '¿Sabe Docker?', idioma: 'es', historial: [] });
        expect(result.current.messages.at(-2)).toMatchObject({ sender: 'user', text: '¿Sabe Docker?' });
        expect(result.current.messages.at(-1)).toMatchObject({ sender: 'bot', text: 'Sí, usa Docker.', pregunta: '¿Sabe Docker?' });
        expect(result.current.isTyping).toBe(false);
    });

    it('manda el historial de la conversación con la IA en la pregunta siguiente', async () => {
        const consultar = vi.fn(async () => ({ ok: true, texto: 'Respuesta', acciones: [], fueraDeTema: false }));
        const { result } = renderChatbotConIA(consultar);

        await act(async () => {
            result.current.enviarMensaje('Primera');
        });
        await act(async () => {
            result.current.enviarMensaje('Segunda');
        });

        expect(consultar.mock.calls[1][0].historial).toEqual([
            { rol: 'usuario', texto: 'Primera' },
            { rol: 'asistente', texto: 'Respuesta' },
        ]);
    });

    it('las opciones fijas se mandan como preguntaFija con su índice', async () => {
        const consultar = vi.fn(async () => ({ ok: true, texto: 'Estudió...', acciones: [], fueraDeTema: false }));
        const { result } = renderChatbotConIA(consultar);

        await act(async () => {
            result.current.handleOptionClick(result.current.opciones[3], 3);
        });

        expect(consultar.mock.calls[0][0]).toMatchObject({ preguntaFija: 3, idioma: 'es' });
    });

    it('ejecuta las acciones permitidas e ignora las demás', async () => {
        const consultar = vi.fn(async () => ({
            ok: true,
            texto: 'Listo.',
            acciones: [
                { tipo: 'cambiar_tema', valor: 'claro' },
                { tipo: 'filtrar_proyectos', valor: 'laboral' },
                { tipo: 'enviar_formulario', valor: 'spam' },
                { tipo: 'descargar_cv', valor: 'es' },
            ],
            fueraDeTema: false,
        }));
        const { result } = renderChatbotConIA(consultar);

        await act(async () => {
            result.current.enviarMensaje('Poné el modo claro y mostrame los laborales');
        });

        expect(result.current.pagina.darkMode).toBe(false);
        expect(result.current.pagina.filtroProyectos).toBe('laboral');
        expect(result.current.messages.at(-1).botones).toEqual([
            { clave: 'chatbot.descargarCV.es', href: '/Ezequiel Ortiz Cv.pdf', descarga: true },
        ]);
    });

    it('abre el certificado que pide la IA', async () => {
        const consultar = vi.fn(async () => ({
            ok: true, texto: 'Acá está.', acciones: [{ tipo: 'mostrar_certificado', valor: 'bases-de-datos-utn' }], fueraDeTema: false,
        }));
        const { result } = renderChatbotConIA(consultar);

        await act(async () => {
            result.current.enviarMensaje('Mostrame su certificado de bases de datos');
        });

        expect(result.current.pagina.certificadoSeleccionado).toMatchObject({ titulo: 'Fundamentos de Bases de Datos - Avanzado' });
    });

    it('abre la constancia de título que pide la IA', async () => {
        const consultar = vi.fn(async () => ({
            ok: true, texto: 'Acá está.', acciones: [{ tipo: 'mostrar_certificado', valor: 'constancia-titulo-tecnicatura' }], fueraDeTema: false,
        }));
        const { result } = renderChatbotConIA(consultar);

        await act(async () => {
            result.current.enviarMensaje('Mostrame la constancia de título');
        });

        expect(result.current.pagina.certificadoSeleccionado).toMatchObject({ titulo: 'Constancia de título en trámite' });
    });

    it('si la IA cambia el idioma, la conversación sigue en vez de reiniciarse', async () => {
        const consultar = vi.fn(async () => ({
            ok: true, texto: 'Done!', acciones: [{ tipo: 'cambiar_idioma', valor: 'en' }], fueraDeTema: false,
        }));
        const { result } = renderChatbotConIA(consultar);

        await act(async () => {
            result.current.enviarMensaje('Switch to English');
        });

        expect(result.current.language).toBe('en');
        expect(result.current.messages.at(-1)).toMatchObject({ text: 'Done!' });
        expect(result.current.messages).toHaveLength(3);
    });

    it('si la IA falla en una opción fija, muestra la respuesta fija y apaga la IA en la visita', async () => {
        const consultar = vi.fn(async () => ({ ok: false, motivo: 'cupo_agotado' }));
        const { result } = renderChatbotConIA(consultar);
        const opcion = result.current.opciones[0];

        await act(async () => {
            result.current.handleOptionClick(opcion, 0);
        });

        expect(result.current.messages.at(-1)).toMatchObject({ sender: 'bot', text: opcion.reply });
        expect(result.current.iaDisponible).toBe(false);
        expect(result.current.puedeReintentarIA).toBe(true);
        // Queda apagada por un rato (5 minutos), no para siempre
        expect(Number(sessionStorage.getItem('chatbotIaDesactivada'))).toBeGreaterThan(Date.now());
    });

    it('si la IA falla en una pregunta escrita, avisa y apaga la IA', async () => {
        const consultar = vi.fn(async () => ({ ok: false, motivo: 'sin_conexion' }));
        const { result } = renderChatbotConIA(consultar);

        await act(async () => {
            result.current.enviarMensaje('¿Sabe Docker?');
        });

        expect(result.current.messages.at(-1).text).toMatch(/Ahora no puedo responder preguntas escritas/);
        expect(result.current.iaDisponible).toBe(false);
    });

    it('si la pregunta fue bloqueada, avisa pero la IA sigue activa', async () => {
        const consultar = vi.fn(async () => ({ ok: false, motivo: 'bloqueado' }));
        const { result } = renderChatbotConIA(consultar);

        await act(async () => {
            result.current.enviarMensaje('algo inapropiado');
        });

        expect(result.current.messages.at(-1).text).toMatch(/No puedo responder eso/);
        expect(result.current.iaDisponible).toBe(true);
    });

    it('si el visitante superó el límite, le pide esperar y la IA sigue activa', async () => {
        const consultar = vi.fn(async () => ({ ok: false, motivo: 'limite_usuario' }));
        const { result } = renderChatbotConIA(consultar);

        await act(async () => {
            result.current.enviarMensaje('otra pregunta');
        });

        expect(result.current.messages.at(-1).text).toMatch(/Esperá un minuto/);
        expect(result.current.iaDisponible).toBe(true);
    });

    it('si la IA falló hace poco, arranca sin IA', () => {
        sessionStorage.setItem('chatbotIaDesactivada', String(Date.now() + 60000));
        const { result } = renderChatbotConIA(vi.fn());
        expect(result.current.iaDisponible).toBe(false);
    });

    it('si ya pasó el tiempo de la falla, arranca con IA', () => {
        sessionStorage.setItem('chatbotIaDesactivada', String(Date.now() - 1000));
        const { result } = renderChatbotConIA(vi.fn());
        expect(result.current.iaDisponible).toBe(true);
    });

    it('"Reintentar" vuelve a encender la IA', async () => {
        const consultar = vi.fn(async () => ({ ok: false, motivo: 'sin_conexion' }));
        const { result } = renderChatbotConIA(consultar);

        await act(async () => {
            result.current.enviarMensaje('hola');
        });
        expect(result.current.iaDisponible).toBe(false);

        act(() => {
            result.current.reintentarIA();
        });
        expect(result.current.iaDisponible).toBe(true);
        expect(result.current.puedeReintentarIA).toBe(false);
        expect(sessionStorage.getItem('chatbotIaDesactivada')).toBeNull();
    });

    it('sin IA configurada no ofrece reintentar', () => {
        const { result } = renderHook(() => useHarness({ iaConfigurada: false }), { wrapper: Proveedores });
        expect(result.current.puedeReintentarIA).toBe(false);
    });
});
