// User interface texts in English.
// Must have exactly the same keys as es.js (checked by i18n.test.js).
// Values may include variables in braces: "Go to project {numero}".
export const en = {
    redes: {
        miLinkedin: 'My LinkedIn',
        miGithub: 'My GitHub',
    },

    header: {
        abrirMenu: 'Open menu',
        menu: 'Menu',
        cerrarMenu: 'Close menu',
        cerrar: 'Close',
        sobreMi: 'About Me',
        educacion: 'Education',
        stack: 'Tech Stack',
        proyectos: 'My Projects',
        contacto: 'Contact Me',
        modoClaro: 'Switch to Light Mode',
        modoOscuro: 'Switch to Dark Mode',
    },

    main: {
        redesTitulo: 'My social networks:',
        verProyectos: 'View Projects',
        verProyectosTitulo: 'View my projects',
        educacion: 'Education',
        constanciaTitulo: 'Degree processing certificate',
        verConstancia: 'View degree processing certificate',
        certificaciones: 'Certifications',
        verCertificado: 'View certificate',
        verCertificadoCompleto: 'View full certificate: {titulo}',
        certificadoAlt: 'Certificate: {titulo}',
        volverAlPortfolio: 'Back to portfolio',
    },

    habilidades: {
        titulo: 'Tech Stack',
        filtrar: 'Filter tech stack',
        categorias: {
            all: 'All',
            Frontend: 'Frontend',
            Backend: 'Backend',
            Tools: 'Tools',
        },
        verMenos: 'Show less',
        verMas: 'Show more ({cantidad})',
    },

    proyectos: {
        titulo: 'My Projects',
        filtros: {
            todos: 'All',
            laboral: 'Work experience',
            personal: 'Personal projects',
        },
        filtrosEtiqueta: 'Filters',
        experienciaLaboral: 'Work Experience',
        personales: 'Full Stack & Academic Projects',
        deslizar: 'Swipe to explore projects',
        verMas: ' See more',
        verMenos: ' See less',
        referencia: 'Reference: ',
        verVideo: 'Watch Video',
        codigo: 'Code',
        visitarWeb: 'Live Demo',
        verDemo: 'Live Demo',
        navegacionCarrusel: 'Project carousel navigation',
        irAlProyecto: 'Go to project {numero}',
    },

    contacto: {
        titulo: 'Contact Me',
        texto: 'You can contact me through the following form or via my social networks:',
        notaSpam: "📩 After submitting the form you'll get an automatic reply confirming your message. If you don't see it in your inbox, check your spam/junk folder.",
        enviarCorreo: 'Send an email',
        nombre: 'Name',
        nombrePlaceholder: 'Your name',
        emailPlaceholder: 'your@email.com',
        mensaje: 'Message',
        mensajePlaceholder: 'Write your message here...',
        enviado: 'Message sent successfully!',
        enviando: 'Sending...',
        enviar: 'Send Message',
        derechos: 'All rights reserved.',
        enlacesPie: 'Footer links',
        pieStack: 'Stack',
        pieProyectos: 'Projects',
        errores: {
            esperar: 'You already sent a message. Please wait {segundos} seconds before sending another one.',
            emailInvalido: 'Please enter a valid email.',
            emailCorto: 'The email username is too short.',
            recaptcha: 'Please complete the reCAPTCHA verification.',
            envio: 'There was an error sending the message.',
            conexion: 'Connection error. Try again later.',
        },
    },

    cv: {
        descargarEtiqueta: 'Download Resume',
        descargar: 'Download CV',
        elegirIdioma: 'Select resume language',
        cerrar: 'Close',
        pregunta: 'Which language would you like to download the resume in?',
        subtitulo: 'You can choose Spanish or English. Your last choice will be remembered.',
        espanol: 'Spanish',
        ingles: 'English',
    },

    volverArriba: {
        etiqueta: 'Back to the previous section',
        titulo: 'Previous Section',
    },

    chatbot: {
        saludoGlobo: 'Hi! I am here 👋',
        abrir: 'Open virtual assistant',
        titulo: 'Virtual Assistant',
        cerrar: 'Close virtual assistant',
        escribiendo: 'The assistant is typing',
        saludo: "Hi! I am Ezequiel's virtual assistant. How can I help you?",
        opciones: [
            {
                text: 'Which technologies does he work with?',
                reply: 'Ezequiel is a software developer. His focus and experience are in Backend development, ' +
                    'but he also has Full Stack and AI development skills:\n\n' +
                    '• Backend: Python (Flask, Django) and Node.js (Express), building REST APIs.\n' +
                    '• Databases: PostgreSQL, MySQL, MongoDB and SQLite (modeling, queries and indexes).\n' +
                    '• Frontend: React, TypeScript and Tailwind CSS.\n' +
                    '• AI: prompting and integration of language models into applications.\n' +
                    '• Tools: Git/GitHub, Docker, Postman, Swagger, Linux and Render.\n\n' +
                    'He has applied all of them in real projects: from APIs and scraping to a complete booking system.',
                actionUrl: '#habilidades',
                actionText: 'View Tech Stack',
            },
            {
                text: 'What is his work experience?',
                reply: '• INTA — Backend Developer (July 2025 – February 2026):\n' +
                    'He built Python and Flask services to process hydrological data from water-level sensors, ' +
                    'modeled MongoDB collections and indexes, automated Raspberry Pi 4 nodes on Linux with scripts and cron jobs, ' +
                    'and created PDF and Excel reports with charts for the Institute\'s engineers.\n\n' +
                    '• Commercial landing page for a client:\n' +
                    'A React site for a professional painter, with a multimedia gallery and spam-protected lead capture via WhatsApp.\n\n' +
                    'Watch the explanatory video of the INTA system:',
                actionUrl: 'https://www.youtube.com/watch?v=bGe9rUW3NF0',
                actionText: 'Watch explanatory video',
            },
            {
                text: 'What projects has he built?',
                reply: 'His most notable projects:\n\n' +
                    '• Appointment & Booking System (Django + React/TypeScript): a product designed to be sold, with 10 documented architecture decisions and 41 test files.\n' +
                    '• BebidasData: scraping of an online catalog, a custom Express API and a React dashboard.\n' +
                    '• University Student Support System: a team capstone project with Scrum, PostgreSQL, Docker and Swagger.\n' +
                    '• Also: a streaming platform and a social network with bots that simulate activity.\n\n' +
                    'In the Projects section you can try the live demos and browse the code of the public repositories.',
                actionUrl: '#proyectos',
                actionText: 'View Projects',
            },
            {
                text: 'What did he study?',
                reply: '• University Technician in Programming — UNAHUR (2022 – 2025): graduated with a 7.94 GPA (degree in process).\n' +
                    '• Bachelor\'s Degree in Computer Science — UNAHUR: in progress since March 2026.\n' +
                    '• Certification: Advanced Database Fundamentals — UTN.BA (45 h, grade: Very Good).',
                actionUrl: '#educacion',
                actionText: 'View Education',
            },
            {
                text: "I want to download Ezequiel's CV",
                reply: 'Sure! You can download it with the button below.',
                actionUrl: 'Ezequiel_Ortiz_CV_English.pdf',
                actionText: 'Download CV',
            },
            {
                text: 'Is he looking for a job?',
                reply: 'Yes, Ezequiel is open to new opportunities such as:\n\n' +
                    '• Backend Developer\n' +
                    '• Full Stack Developer\n' +
                    '• AI Developer\n\n' +
                    'You can reach out directly through the contact form.',
                actionUrl: '#contacto',
                actionText: 'Go to form',
            },
        ],
    },
};
