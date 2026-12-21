import { useState, useEffect, useRef } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { usePagina } from '../context/PaginaContext';
import { certificados } from '../data/certificados';
import { estudios } from '../data/estudios';
import { listaProyectos } from '../data/proyectos';
import { redes } from '../data/sobreMi';
import { crearMapaDeEnlaces } from '../agente/enlaces';
import { ejecutarAcciones } from '../agente/acciones';
import { consultarAgente } from '../agente/clienteAgente';
import { tieneContenido } from '../agente/condiciones';
import { AGENTE, URL_AGENTE } from '../agente/config';
import { construirHistorial } from '../agente/historial';
import {
    crearMensajeDelBot,
    crearMensajeDelUsuario,
    crearRespuestaDeLaIA,
    crearRespuestaFija,
    puedeEnviarMensaje,
} from '../agente/mensajes';
import { buscarCertificado, crearListaDeDocumentos, desplazarASeccion, esPantallaGrande } from '../agente/pagina';
import {
    debeDesactivarLaIA,
    desactivarLaIA,
    elegirAvisoDeFalla,
    laIaFueDesactivada,
    reactivarLaIA,
} from '../agente/respaldo';

/**
 * Propósito: manejar la conversación del chatbot. Usa el agente de IA si está disponible
 *   y, si no, las respuestas fijas de src/i18n (worker/REGLAS_AGENTE.md, sección 9).
 * Precondiciones: se usa dentro de LanguageProvider y PaginaProvider.
 * Parámetros:
 *   - opciones: { consultar, iaConfigurada } (se reemplazan en los tests).
 * Retorna: el estado y las funciones que necesita Chatbot.jsx.
 */
export const useChatbot = ({ consultar = consultarAgente, iaConfigurada = tieneContenido(URL_AGENTE) } = {}) => {
    const { language, traducir, cambiarIdioma } = useLanguage();
    const {
        definirTema, setFiltroProyectos, setCategoriaHabilidades, setCertificadoSeleccionado,
        // El estado de la ventana vive en PaginaContext para que otros componentes puedan abrirla
        chatAbierto: isOpen, setChatAbierto: setIsOpen, chatYaAbierto: hasOpened, setChatYaAbierto: setHasOpened,
    } = usePagina();
    // Muestra el indicador "escribiendo..." mientras el bot prepara la respuesta
    const [isTyping, setIsTyping] = useState(false);
    // Se apaga por el resto de la visita si la IA falla (sin cupo, caída, sin conexión...)
    const [iaDisponible, setIaDisponible] = useState(() => iaConfigurada && !laIaFueDesactivada());
    const [messages, setMessages] = useState(() => [crearMensajeDelBot(traducir('chatbot.saludo'))]);
    // Si el idioma lo cambió la IA (acción cambiar_idioma), la conversación sigue en vez de reiniciarse
    const idiomaCambiadoPorElChat = useRef(false);

    // El saludo inicial se congelaba en el idioma activo al montar el componente
    // (Chatbot está siempre montado en App.jsx). Reiniciamos la conversación al
    // cambiar de idioma para evitar mezclar mensajes en español con botones en inglés.
    // `traducir` solo cambia cuando cambia el idioma (useCallback en el contexto).
    useEffect(() => {
        if (idiomaCambiadoPorElChat.current) {
            idiomaCambiadoPorElChat.current = false;
        } else {
            setMessages([crearMensajeDelBot(traducir('chatbot.saludo'))]);
        }
    }, [traducir]);

    /**
     * Propósito: crear las operaciones sobre la página que pueden ejecutar las acciones de la IA.
     * Precondiciones: ninguna.
     * Parámetros: ninguno.
     * Retorna: los controles que recibe ejecutarAcciones (src/agente/acciones.js).
     * Subtarea reutilizada en: consultarIA.
     */
    const crearControles = () => {
        // Certificados y constancias de título: todo lo que abre el modal
        const documentos = crearListaDeDocumentos(certificados[language], estudios[language], traducir('main.constanciaTitulo'));
        const controles = {
            idsCertificados: documentos.map((documento) => documento.id),
            enlaces: crearMapaDeEnlaces(redes, listaProyectos[language]),
            esPantallaGrande: esPantallaGrande(),
            definirTema,
            cambiarIdioma: (idioma) => {
                idiomaCambiadoPorElChat.current = idioma !== language;
                cambiarIdioma(idioma);
            },
            irASeccion: desplazarASeccion,
            filtrarProyectos: setFiltroProyectos,
            filtrarHabilidades: setCategoriaHabilidades,
            abrirCertificado: (id) => setCertificadoSeleccionado(buscarCertificado(documentos, id)),
        };
        return controles;
    };

    /**
     * Propósito: mandar una pregunta a la IA y mostrar su respuesta, o el respaldo si falla.
     * Precondiciones: la IA está disponible y no hay otra respuesta en curso.
     * Parámetros:
     *   - pregunta: el texto que se muestra como mensaje del usuario.
     *   - consulta: { mensaje } o { preguntaFija }.
     *   - opcion: la opción fija elegida (su respuesta es el respaldo), o null si fue texto libre.
     * Retorna: Promise que termina cuando se muestra la respuesta.
     * Subtarea reutilizada en: handleOptionClick y enviarMensaje.
     */
    const consultarIA = async (pregunta, consulta, opcion) => {
        const historial = construirHistorial(messages);
        setMessages((previos) => [...previos, crearMensajeDelUsuario(pregunta)]);
        setIsTyping(true);
        const resultado = await consultar({ ...consulta, idioma: language, historial });
        let respuesta;
        if (resultado.ok) {
            respuesta = crearRespuestaDeLaIA(resultado.texto, ejecutarAcciones(resultado.acciones, crearControles()), pregunta);
        } else {
            if (debeDesactivarLaIA(resultado.motivo)) {
                desactivarLaIA();
                setIaDisponible(false);
            }
            respuesta = opcion ? crearRespuestaFija(opcion) : crearMensajeDelBot(traducir(elegirAvisoDeFalla(resultado.motivo)));
        }
        setIsTyping(false);
        setMessages((previos) => [...previos, respuesta]);
    };

    /**
     * Propósito: responder una opción con su respuesta fija (sin IA), con una pausa breve
     *   para que se vea el indicador "escribiendo".
     * Precondiciones: ninguna.
     * Parámetros:
     *   - opcion: { text, reply, actionUrl?, actionText? }.
     * Retorna: nada.
     * Subtarea reutilizada en: handleOptionClick.
     */
    const responderConRespuestaFija = (opcion) => {
        setMessages((previos) => [...previos, crearMensajeDelUsuario(opcion.text)]);
        setIsTyping(true);
        setTimeout(() => {
            setIsTyping(false);
            setMessages((previos) => [...previos, crearRespuestaFija(opcion)]);
        }, 800);
    };

    /**
     * Propósito: atender el clic en una de las preguntas fijas.
     * Precondiciones: no hay otra respuesta en curso (el componente deshabilita los botones).
     * Parámetros:
     *   - opcion: la opción elegida.
     *   - indice: su posición en chatbot.opciones (es el número de pregunta fija del Worker).
     * Retorna: nada.
     */
    const handleOptionClick = (opcion, indice) => {
        if (iaDisponible) {
            consultarIA(opcion.text, { preguntaFija: indice }, opcion);
        } else {
            responderConRespuestaFija(opcion);
        }
    };

    /**
     * Propósito: mandar a la IA una pregunta escrita por el usuario.
     * Precondiciones: ninguna (si no se puede enviar, no hace nada).
     * Parámetros:
     *   - texto: lo que escribió el usuario.
     * Retorna: nada.
     */
    const enviarMensaje = (texto) => {
        const mensaje = texto.trim().slice(0, AGENTE.largoMaximoMensaje);
        if (puedeEnviarMensaje({ iaDisponible, escribiendo: isTyping, mensaje })) {
            consultarIA(mensaje, { mensaje }, null);
        }
    };

    /**
     * Propósito: volver a encender la IA cuando el visitante toca "Reintentar".
     * Precondiciones: la IA está configurada (si no, el botón no se muestra).
     * Parámetros: ninguno.
     * Retorna: nada. Si la IA sigue caída, el próximo mensaje la vuelve a apagar.
     */
    const reintentarIA = () => {
        reactivarLaIA();
        setIaDisponible(true);
    };

    // Preguntas y respuestas del chatbot: viven en los diccionarios (src/i18n)
    const opciones = traducir('chatbot.opciones');
    // Con la conversación empezada, las opciones se pliegan detrás de "Preguntas sugeridas"
    const conversacionIniciada = messages.length > 1;
    // La IA se apagó por una falla: se muestra el aviso con el botón "Reintentar"
    const puedeReintentarIA = iaConfigurada && !iaDisponible;

    // Retornamos todo lo que el componente visual necesite
    return {
        language, isOpen, setIsOpen, hasOpened, setHasOpened, messages, isTyping, opciones,
        handleOptionClick, enviarMensaje, iaDisponible, conversacionIniciada, puedeReintentarIA, reintentarIA,
    };
};
