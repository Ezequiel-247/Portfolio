// Textos de la interfaz en español.
// en.js debe tener exactamente las mismas claves (lo verifica i18n.test.js).
// Los valores pueden llevar variables entre llaves: "Ir al proyecto {numero}".
export const es = {
    redes: {
        miLinkedin: 'Mi LinkedIn',
        miGithub: 'Mi GitHub',
        miInstagram: 'Mi Instagram',
    },

    header: {
        abrirMenu: 'Abrir menú',
        menu: 'Menú',
        cerrarMenu: 'Cerrar menú',
        cerrar: 'Cerrar',
        sobreMi: 'Sobre Mi',
        educacion: 'Educación',
        stack: 'Stack Tecnológico',
        proyectos: 'Mis Proyectos',
        contacto: 'Contáctame',
        modoClaro: 'Cambiar a Modo Claro',
        modoOscuro: 'Cambiar a Modo Oscuro',
    },

    main: {
        redesTitulo: 'Mis redes sociales:',
        verProyectos: 'Ver Proyectos',
        verProyectosTitulo: 'Ver mis proyectos',
        educacion: 'Educación',
        constanciaTitulo: 'Constancia de título en trámite',
        verConstancia: 'Ver constancia de título en trámite',
        certificaciones: 'Certificaciones',
        verCertificado: 'Ver certificado',
        verCertificadoCompleto: 'Ver certificado completo: {titulo}',
        certificadoAlt: 'Certificado: {titulo}',
        volverAlPortfolio: 'Volver al portfolio',
    },

    habilidades: {
        titulo: 'Stack Tecnológico',
        filtrar: 'Filtrar stack tecnológico',
        categorias: {
            all: 'Todas',
            Frontend: 'Frontend',
            Backend: 'Backend',
            Tools: 'Herramientas',
        },
        verMenos: 'Ver menos',
        verMas: 'Ver más ({cantidad})',
    },

    proyectos: {
        titulo: 'Mis Proyectos',
        filtros: {
            todos: 'Todos',
            laboral: 'Experiencia laboral',
            personal: 'Proyectos personales',
        },
        filtrosEtiqueta: 'Filtros',
        experienciaLaboral: 'Experiencia Laboral',
        personales: 'Desarrollo Full Stack & Académicos',
        deslizar: 'Deslizá para explorar los proyectos',
        verMas: ' Ver más',
        verMenos: ' Ver menos',
        referencia: 'Referencia: ',
        verVideo: 'Ver Video',
        codigo: 'Código',
        visitarWeb: 'Visitar Web',
        verDemo: 'Ver Demo',
        interactuarChat: 'Interactuá con el chat',
        navegacionCarrusel: 'Navegación del carrusel de proyectos',
        irAlProyecto: 'Ir al proyecto {numero}',
    },

    contacto: {
        titulo: 'Contáctame',
        texto: 'Puedes contactarme a través del siguiente formulario o mediante mis redes sociales:',
        notaSpam: '📩 Al enviar el formulario vas a recibir una respuesta automática confirmando tu mensaje. Si no la ves en tu bandeja de entrada, revisá spam o correo no deseado.',
        nombre: 'Nombre',
        nombrePlaceholder: 'Tu nombre',
        emailPlaceholder: 'tu@email.com',
        mensaje: 'Mensaje',
        mensajePlaceholder: 'Escribe tu mensaje aquí...',
        enviado: '¡Mensaje enviado con éxito!',
        enviando: 'Enviando...',
        enviar: 'Enviar Mensaje',
        derechos: 'Todos los derechos reservados.',
        enlacesPie: 'Enlaces del pie de página',
        pieStack: 'Stack',
        pieProyectos: 'Proyectos',
        errores: {
            esperar: 'Ya enviaste un mensaje. Esperá {segundos} segundos para enviar otro.',
            emailInvalido: 'Por favor, ingresa un email válido.',
            emailCorto: 'El nombre de usuario del correo es muy corto.',
            recaptcha: 'Por favor, completa la verificación reCAPTCHA.',
            envio: 'Hubo un error al enviar el mensaje.',
            conexion: 'Error de conexión. Inténtalo más tarde.',
        },
    },

    cv: {
        descargarEtiqueta: 'Descargar Curriculum',
        descargar: 'Descargar CV',
        elegirIdioma: 'Seleccionar idioma de CV',
        cerrar: 'Cerrar',
        pregunta: '¿En qué idioma quieres descargar mi curriculum?',
        subtitulo: 'Puedes elegir Español o Inglés. Tu última elección será recordada.',
        espanol: 'Español',
        ingles: 'Inglés',
    },

    volverArriba: {
        etiqueta: 'Volver a la sección anterior',
        titulo: 'Sección Anterior',
    },

    chatbot: {
        saludoGlobo: '¡Hola! Estoy aquí 👋',
        abrir: 'Abrir asistente virtual',
        titulo: 'Asistente Virtual',
        cerrar: 'Cerrar asistente virtual',
        escribiendo: 'El asistente está escribiendo',
        saludo: '¡Hola! Soy el asistente virtual de Ezequiel. ¿En qué te puedo ayudar?',
        // Campo de texto y avisos del agente de IA (worker/REGLAS_AGENTE.md)
        placeholder: 'Escribí tu pregunta…',
        placeholderSinIA: 'Elegí una de las preguntas',
        sugerencias: 'Preguntas sugeridas',
        iaNoDisponible: 'El asistente con IA no está disponible en este momento. Podés usar las preguntas de arriba.',
        reintentar: 'Reintentar',
        enviar: 'Enviar pregunta',
        avisoIA: 'Las respuestas se generan con IA (Gemini) y pueden tener errores.',
        avisoBloqueado: 'No puedo responder eso, pero podés preguntarme sobre la experiencia, los proyectos o los estudios de Ezequiel.',
        avisoLimite: 'Mandaste muchos mensajes seguidos. Esperá un minuto y probá de nuevo.',
        avisoSinIA: 'Ahora no puedo responder preguntas escritas. Elegí una de estas preguntas y te respondo al instante.',
        // Botones que agregan las acciones de la IA
        irA: {
            inicio: 'Ir al inicio',
            'sobre-mi': 'Ver Sobre mí',
            educacion: 'Ver Educación',
            habilidades: 'Ver Stack Tecnológico',
            proyectos: 'Ver Proyectos',
            contacto: 'Ir a Contacto',
        },
        enlaces: {
            linkedin: 'Ver LinkedIn',
            github: 'Ver GitHub',
            instagram: 'Ver Instagram',
            demo: 'Ver demo',
            repo: 'Ver repositorio',
            video: 'Ver video',
        },
        descargarCV: {
            es: 'Descargar CV (español)',
            en: 'Descargar CV (inglés)',
        },
        opciones: [
            {
                text: '¿Qué tecnologías maneja?',
                reply: 'Ezequiel es desarrollador de software. Su foco y su experiencia están en el Backend, ' +
                    'pero también tiene conocimientos Full Stack y de desarrollo con IA:\n\n' +
                    '• Backend: Python (Flask, Django) y Node.js (Express), construyendo APIs REST.\n' +
                    '• Bases de datos: PostgreSQL, MySQL, MongoDB y SQLite (modelado, consultas e índices).\n' +
                    '• Frontend: React, TypeScript y Tailwind CSS.\n' +
                    '• IA: prompting e integración de modelos de lenguaje en aplicaciones.\n' +
                    '• Herramientas: Git/GitHub, Docker, Postman, Swagger, Linux y Render.\n\n' +
                    'Todas las aplicó en proyectos reales: desde APIs y scraping hasta un sistema de reservas completo.',
                actionUrl: '#habilidades',
                actionText: 'Ver Stack Tecnológico',
            },
            {
                text: '¿Qué experiencia laboral tiene?',
                reply: '• INTA — Desarrollador Backend (julio 2025 – febrero 2026):\n' +
                    'Desarrolló servicios en Python y Flask para procesar datos hidrológicos de freatígrafos y limnígrafos, ' +
                    'modeló colecciones e índices en MongoDB, automatizó nodos Raspberry Pi 4 sobre Linux con scripts y cron jobs, ' +
                    'y creó reportes en PDF y Excel con gráficos para los ingenieros del Instituto.\n\n' +
                    '• Landing comercial para un cliente:\n' +
                    'Sitio en React para un maestro pintor, con galería multimedia y captación de clientes por WhatsApp protegida contra spam.\n\n' +
                    'Mirá el video explicativo del sistema del INTA:',
                actionUrl: 'https://www.youtube.com/watch?v=bGe9rUW3NF0',
                actionText: 'Ver video explicativo',
            },
            {
                text: '¿Qué proyectos hizo?',
                reply: 'Sus proyectos más destacados:\n\n' +
                    '• Sistema de Turnos y Reservas (Django + React/TypeScript): un producto pensado para comercializar, con 10 decisiones de arquitectura documentadas y 41 archivos de tests.\n' +
                    '• BebidasData: scraping de un catálogo online, API propia en Express y dashboard en React.\n' +
                    '• Sistema de Acompañamiento de Alumnos: proyecto integrador en equipo con Scrum, PostgreSQL, Docker y Swagger.\n' +
                    '• Además: una plataforma de streaming y una red social con bots que simulan actividad.\n\n' +
                    'En la sección Proyectos podés probar las demos en vivo y ver el código de los repositorios públicos.',
                actionUrl: '#proyectos',
                actionText: 'Ver Proyectos',
            },
            {
                text: '¿Qué estudió?',
                reply: '• Tecnicatura Universitaria en Programación — UNAHUR (2022 – 2025): graduado con promedio 7,94 (título en trámite).\n' +
                    '• Licenciatura en Informática — UNAHUR: en curso desde marzo de 2026.\n' +
                    '• Certificación: Fundamentos de Bases de Datos – Avanzado — UTN.BA (45 h, nota: Muy Bueno).',
                actionUrl: '#educacion',
                actionText: 'Ver Educación',
            },
            {
                text: 'Quiero descargar el CV de Ezequiel',
                reply: '¡Claro! Podés descargarlo con el botón de abajo.',
                actionUrl: 'Ezequiel Ortiz Cv.pdf',
                actionText: 'Descargar CV',
            },
            {
                text: '¿Está buscando trabajo?',
                reply: 'Sí, Ezequiel está abierto a nuevas oportunidades como:\n\n' +
                    '• Desarrollador Backend\n' +
                    '• Desarrollador Full Stack\n' +
                    '• Desarrollador de IA (AI Developer)\n\n' +
                    'Podés escribirle directamente desde el formulario de contacto.',
                actionUrl: '#contacto',
                actionText: 'Ir al formulario',
            },
        ],
    },
};
