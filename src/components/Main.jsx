import { useEffect, useRef } from 'react';
import perfilImg from '../img/Perfil_1.webp';
import linkedinIcon from '../img/linkedin.svg';
import githubIcon from '../img/github.svg';
import '../style/Main.css';
import { textoSobreMi } from '../data/sobreMi';
import { estudios } from '../data/estudios';
import { certificados } from '../data/certificados';
import { useLanguage } from '../context/LanguageContext';
import { usePagina } from '../context/PaginaContext';
import '../style/Educacion.css';
import DescargarCV from './DescargarCV';
import { useReveal } from '../hooks/useReveal';

const Main = () =>{
    const { language, traducir } = useLanguage();
    // El certificado abierto vive en el contexto de la página (el chatbot también puede abrirlo)
    const { certificadoSeleccionado, setCertificadoSeleccionado } = usePagina();
    const certificadoTriggerRef = useRef(null);
    const certificadoCloseRef = useRef(null);
    // Las cards de estudios y certificados se revelan al entrar en pantalla
    const educacionRef = useReveal('.reveal-item', language);

    const textosActuales = textoSobreMi[language];
    const estudiosActuales = estudios[language] || estudios;
    const certificadosActuales = certificados[language] || certificados;

    const abrirCertificado = (event, imagen, titulo) => {
        certificadoTriggerRef.current = event.currentTarget;
        setCertificadoSeleccionado({ imagen, titulo });
    };

    useEffect(() => {
        if (!certificadoSeleccionado) return undefined;

        const previousOverflow = document.body.style.overflow;
        const certificadoTrigger = certificadoTriggerRef.current;
        const closeOnEscape = (event) => {
            if (event.key === 'Escape') setCertificadoSeleccionado(null);
        };

        document.body.style.overflow = 'hidden';
        document.addEventListener('keydown', closeOnEscape);
        certificadoCloseRef.current?.focus();

        return () => {
            document.body.style.overflow = previousOverflow;
            document.removeEventListener('keydown', closeOnEscape);
            certificadoTrigger?.focus();
        };
    }, [certificadoSeleccionado, setCertificadoSeleccionado]);

    return (
        <div className="main-container" id="inicio">
            <section className="perfil-seccion">
                {/* Columna Izquierda: Foto y redes */}
                <div className="perfil-col-izquierda">
                    <div className="imagen-container group">
                        <img className="perfil-img" src={perfilImg} alt="Ezequiel Ortiz" fetchPriority="high" />
                    </div>
                    <div className="redes-container">
                        <p className="redes-titulo">{traducir('main.redesTitulo')}</p>
                        <div className="redes-sociales-hero">
                            <a href="https://www.linkedin.com/in/eduardo-ezequiel-ortiz-7815a526b" target="_blank" rel="noopener noreferrer" title={traducir('redes.miLinkedin')}>
                                <img className='icono' src={linkedinIcon} alt="LinkedIn"/>
                            </a>
                            <a href="https://github.com/Ezequiel-247" target="_blank" rel="noopener noreferrer" title={traducir('redes.miGithub')}>
                                <img className='icono' src={githubIcon} alt="GitHub"/>
                            </a>
                        </div>
                    </div>
                </div>

                {/* Columna Derecha: Título y descripción */}
                <div className="info-container">
                    <h1 className="nombre text-gradient-primary-to-blue">
                        {textosActuales.title}
                    </h1>
                    <div className="sobre-mi" id="sobre-mi">
                        <p>
                            {textosActuales.paragraphs.map((parrafo, index) => (
                                <span key={index} className="sobre-mi-parrafo">{parrafo}</span>
                            ))}
                        </p>
                    </div>
                    <div className="botones-container">
                        <DescargarCV />
                        <a
                            href="#proyectos"
                            className="btn btn-secondary"
                            title={traducir('main.verProyectosTitulo')}
                        >
                            {traducir('main.verProyectos')}
                        </a>
                    </div>
                </div>
            </section>

            <section className="educacion-seccion" id="educacion" ref={educacionRef}>
                <div className="educacion-container">
                    <h2 className="titulo-seccion">{traducir('main.educacion')}</h2>
                    <div className="education-grid"> {/* Changed to education-grid */}
                        {estudiosActuales.map((estudio, index) => (
                            <div
                                key={index}
                                className="education-card reveal-item"
                                style={{ '--reveal-i': index }}
                            >
                                <h3>{estudio.titulo}</h3>
                                <div className="institucion-container">
                                    {estudio.logo && <img src={estudio.logo} alt={`Logo ${estudio.institucion}`} className="institucion-logo" loading="lazy" />}
                                    <h4>{estudio.institucion}</h4>
                                </div>
                                <div className="education-card-badges">
                                    <span className={`estado ${estudio.estadoId === 'graduado' ? 'badge-graduado' : 'badge-en-curso'}`}>
                                        {estudio.estado}
                                    </span>
                                    {estudio.promedio && <span className="estado badge-graduado">{estudio.promedio}</span>}
                                </div>
                                <p className="education-card-description">{estudio.descripcion}</p>
                                {estudio.certificado && (
                                    <button
                                        type="button"
                                        className="certificate-link education-certificate-link"
                                        aria-haspopup="dialog"
                                        onClick={(event) => abrirCertificado(
                                            event,
                                            estudio.certificado,
                                            traducir('main.constanciaTitulo')
                                        )}
                                    >
                                        {traducir('main.verConstancia')}
                                    </button>
                                )}
                            </div>
                        ))}
                    </div>
                    <div className="certificates-section">
                        <h3 className="certificates-title">
                            {traducir('main.certificaciones')}
                        </h3>
                        <div className="certificate-grid">
                            {certificadosActuales.map((certificado, index) => (
                                <article
                                    className="certificate-card reveal-item"
                                    key={certificado.titulo}
                                    style={{ '--reveal-i': index }}
                                >
                                    <div className="certificate-details">
                                        <h4>{certificado.titulo}</h4>
                                        <p className="certificate-institution">{certificado.institucion}</p>
                                        <div className="education-card-badges">
                                            <span className="estado">{certificado.duracion}</span>
                                            <span className="estado">{certificado.fecha}</span>
                                        </div>
                                        <button
                                            type="button"
                                            className="certificate-link"
                                            aria-haspopup="dialog"
                                            onClick={(event) => abrirCertificado(event, certificado.imagen, certificado.titulo)}
                                        >
                                            {traducir('main.verCertificado')}
                                        </button>
                                    </div>
                                    <button
                                        type="button"
                                        className="certificate-preview"
                                        aria-haspopup="dialog"
                                        aria-label={traducir('main.verCertificadoCompleto', { titulo: certificado.titulo })}
                                        onClick={(event) => abrirCertificado(event, certificado.imagen, certificado.titulo)}
                                    >
                                        <img
                                            src={certificado.miniatura || certificado.imagen}
                                            alt={traducir('main.certificadoAlt', { titulo: certificado.titulo })}
                                            width="940"
                                            height="702"
                                            loading="lazy"
                                            decoding="async"
                                        />
                                    </button>
                                </article>
                            ))}
                        </div>
                    </div>
                </div>
                {certificadoSeleccionado && (
                    <div
                        className="degree-certificate-overlay"
                        role="dialog"
                        aria-modal="true"
                        aria-labelledby="degree-certificate-title"
                        onClick={(event) => {
                            if (event.target === event.currentTarget) setCertificadoSeleccionado(null);
                        }}
                    >
                        <div className="degree-certificate-dialog">
                            <div className="degree-certificate-header">
                                <h2 id="degree-certificate-title">
                                    {certificadoSeleccionado.titulo}
                                </h2>
                                <button
                                    ref={certificadoCloseRef}
                                    type="button"
                                    className="degree-certificate-close"
                                    onClick={() => setCertificadoSeleccionado(null)}
                                >
                                    {traducir('main.volverAlPortfolio')}
                                </button>
                            </div>
                            <img
                                className="degree-certificate-image"
                                src={certificadoSeleccionado.imagen}
                                alt={certificadoSeleccionado.titulo}
                            />
                        </div>
                    </div>
                )}
            </section>
        </div>
    )
};

export default Main;