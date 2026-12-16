import unahurLogo from '../img/Logo_Unahur.jpg';
import certificadoTitulo from '../img/Certificado.jpg';

export const estudios = {
    es: [
        {
            titulo: "Tecnicatura Universitaria en Programación",
            institucion: "Universidad Nacional de Hurlingham (UNAHUR)",
            logo: unahurLogo,
            certificado: certificadoTitulo,
            // Id fijo de la constancia: lo usa el chatbot para abrirla (acción mostrar_certificado)
            idConstancia: 'constancia-titulo-tecnicatura',
            estado: "Graduado",
            promedio: "Promedio: 7.94 | Titulo: En trámite",
            descripcion: "Durante mi formación adquirí sólidos conocimientos en programación, diseño de algoritmos,"+
            " gestión de bases de datos (relacionales y no relacionales), programación orientada a objetos, estructuras de datos"+
            " y arquitectura de sistemas.",
            estadoId: "graduado"
        },
        {
            titulo: "Licenciatura en Informática",
            institucion: "Universidad Nacional de Hurlingham (UNAHUR)",
            logo: unahurLogo,
            estado: "En Curso",
            descripcion: "Ampliación de conocimientos orientados a la ingeniería de software, " +
            "gestión de proyectos y desarrollo avanzado.",
            estadoId: "en-curso"
        }
    ],
    en: [
        {
            titulo: "University Technician in Programming",
            institucion: "Universidad Nacional de Hurlingham (UNAHUR)",
            logo: unahurLogo,
            certificado: certificadoTitulo,
            // Id fijo de la constancia: lo usa el chatbot para abrirla (acción mostrar_certificado)
            idConstancia: 'constancia-titulo-tecnicatura',
            estado: "Graduated",
            promedio: "GPA: 7.94 | Degree: In process",
            descripcion: "During my training, I acquired solid knowledge in programming, algorithm design, " +
            "database management (relational and non-relational), object-oriented programming, data structures, " +
            "and systems architecture.",
            estadoId: "graduado"
        },
        {
            titulo: "Bachelor's Degree in Computer Science",
            institucion: "Universidad Nacional de Hurlingham (UNAHUR)",
            logo: unahurLogo,
            estado: "In Progress",
            descripcion: "Expansion of knowledge oriented to software engineering, " +
            "project management, and advanced development.",
            estadoId: "en-curso"
        }
    ]
};