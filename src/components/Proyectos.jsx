import { useState, useEffect, useRef } from "react";
import "../style/Proyectos.css";
import githubIcon from '../img/github.svg';
import { listaProyectos, iconos, iconosMaterialSymbols, notaTecnica } from "../data/proyectos";
import youtubeIcon from '../img/youtube.svg';
import { useLanguage } from '../context/LanguageContext';
import { usePagina } from '../context/PaginaContext';
import { useReveal } from '../hooks/useReveal';

const Proyectos = () => {
    const [expandidos, setExpandidos] = useState({});
    // El filtro vive en el contexto de la página (el chatbot también puede cambiarlo)
    const { filtroProyectos: filtroActivo, setFiltroProyectos: setFiltroActivo, abrirChat } = usePagina();
    const [activeSlide, setActiveSlide] = useState(0);
    const { language, traducir } = useLanguage();
    // Las cards se revelan al entrar en pantalla; se vuelven a observar al filtrar o cambiar idioma
    const sectionRef = useReveal('.card-proyecto', `${filtroActivo}-${language}`);
    const carruselRef = useRef(null);
    const cardRefsMobile = useRef([]);

    const proyectosActuales = listaProyectos[language];
    const textoNota = notaTecnica[language];

    const proyectosLaborales = proyectosActuales.filter(p => p.tipo === 'laboral');
    const proyectosPersonales = proyectosActuales.filter(p => p.tipo === 'personal');
    const proyectosFiltrados = filtroActivo === 'todos' 
        ? proyectosActuales 
        : proyectosActuales.filter(p => p.tipo === filtroActivo);

    const filtros = ['todos', 'laboral', 'personal'];

    const toggleLeerMas = (proyectoId) => {
        setExpandidos(prev => ({ ...prev, [proyectoId]: !prev[proyectoId] }));
    };

    // Lleva el carrusel mobile hasta la card del índice indicado (usado por los dots)
    const irASlide = (index) => {
        const card = cardRefsMobile.current[index];
        if (card) {
            card.scrollIntoView({ behavior: 'smooth', inline: 'start', block: 'nearest' });
        }
    };

    // Detecta qué card está visible en el carrusel mobile para resaltar el dot activo
    useEffect(() => {
        const contenedor = carruselRef.current;
        const cards = cardRefsMobile.current.filter(Boolean);
        if (!contenedor || cards.length === 0) return;

        const observer = new IntersectionObserver(
            (entries) => {
                let maxRatio = 0;
                let maxIndex = null;
                entries.forEach((entry) => {
                    if (entry.intersectionRatio > maxRatio) {
                        maxRatio = entry.intersectionRatio;
                        maxIndex = Number(entry.target.dataset.index);
                    }
                });
                if (maxIndex !== null) setActiveSlide(maxIndex);
            },
            { root: contenedor, threshold: [0.5, 0.75, 1] }
        );

        cards.forEach((card) => observer.observe(card));
        return () => observer.disconnect();
    }, [filtroActivo, language]);

    // Reinicia el carrusel al cambiar de filtro o idioma
    useEffect(() => {
        setActiveSlide(0);
        if (carruselRef.current) {
            carruselRef.current.scrollTo({ left: 0, behavior: 'auto' });
        }
    }, [filtroActivo, language]);

    const renderTechTags = (proyecto) => {
        const allTechs = [
            ...(proyecto.tecnologias.frontend || []),
            ...(proyecto.tecnologias.backend || []),
            ...(proyecto.tecnologias.herramientas || [])
        ];

        return (
            <div className="tags-compact">
                {allTechs.map((tech, i) => {
                    const iconoValor = iconos[tech];
                    const esImagen = iconoValor && !iconosMaterialSymbols.has(iconoValor);
                    return (
                        <span key={i} className="tag-pill" title={tech}>
                            {esImagen ? (
                                <img src={iconoValor} alt="" className="tech-icon-img" aria-hidden="true" />
                            ) : iconoValor ? (
                                <span className="material-symbols-outlined tech-icon" aria-hidden="true">{iconoValor}</span>
                            ) : null}
                            <span className="tag-text">{tech}</span>
                        </span>
                    );
                })}
            </div>
        );
    };

    const renderCard = (proyecto, isFeatured = false, extraProps = {}) => {
        const limiteCaracteres = isFeatured ? 220 : 120;
        const esTextoLargo = proyecto.descripcion.length > limiteCaracteres;
        const mostrarTodo = expandidos[proyecto.titulo];
        // En trabajos para clientes el enlace es al sitio real, no a una demo
        const textoDemo = traducir(proyecto.tipo === 'laboral' ? 'proyectos.visitarWeb' : 'proyectos.verDemo');

        return (
            <div 
                className={`card-proyecto ${isFeatured ? 'card-destacada-horizontal' : 'card-grid-compacta'}`} 
                key={proyecto.titulo}
                {...extraProps}
            >
                <div className="proyecto-imagen-wrapper">
                    <img
                        src={proyecto.imagen}
                        alt={proyecto.titulo}
                        className={`proyecto-imagen ${proyecto.esLogo ? 'imagen-logo' : ''} ${proyecto.esFoto ? 'imagen-foto' : ''}`}
                        loading="lazy"
                    />
                    {proyecto.tipo === "laboral" && (
                        <span className="badge-laboral">💼 {traducir('proyectos.experienciaLaboral')}</span>
                    )}
                </div>

                <div className="card-content">
                    <div className="card-header">
                        <h3>{proyecto.titulo}</h3>
                    </div>

                    <div className="card-body">
                        <p className={`descripcion-texto ${!mostrarTodo && !isFeatured ? 'line-clamp' : ''}`}>
                            {esTextoLargo && !mostrarTodo 
                                ? proyecto.descripcion.substring(0, limiteCaracteres) + "..." 
                                : proyecto.descripcion
                            }
                            {esTextoLargo && (
                                <button className="btn-leer-mas" onClick={() => toggleLeerMas(proyecto.titulo)}>
                                    {traducir(mostrarTodo ? 'proyectos.verMenos' : 'proyectos.verMas')}
                                </button>
                            )}
                        </p>

                        <div className="tech-wrapper">
                            {renderTechTags(proyecto)}
                        </div>

                        {proyecto.referencia && (
                            <p className="card-referencia">
                                {traducir('proyectos.referencia')}
                                <strong>{proyecto.referencia.Nombre}</strong> ({proyecto.referencia.Puesto})
                            </p>
                        )}
                    </div>

                    <div className="card-footer">
                        {proyecto.video && (
                            <a href={proyecto.video} target="_blank" rel="noopener noreferrer" className="btn-action btn-video">
                                {traducir('proyectos.verVideo')}
                                <img src={youtubeIcon} alt="YouTube" className="tech-icon-cta" />
                            </a>
                        )}
                        {proyecto.repo && (
                            <a href={proyecto.repo} target="_blank" rel="noopener noreferrer" className="btn-action btn-repo">
                                {traducir('proyectos.codigo')}
                                <img src={githubIcon} alt="GitHub" className="tech-icon-cta" />
                            </a>
                        )}
                        {/* Card del asistente: en vez de demo externa, abre el chatbot de esta misma página */}
                        {proyecto.abrirChat && (
                            <button type="button" className="btn-action btn-demo" onClick={abrirChat}>
                                {traducir('proyectos.interactuarChat')}
                                <span className="material-symbols-outlined tech-icon-cta" aria-hidden="true">chat</span>
                            </button>
                        )}
                        {proyecto.demo && (
                            <a
                                href={proyecto.demo}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="btn-action btn-demo"
                                aria-label={`${textoDemo}: ${proyecto.titulo}`}
                            >
                                {textoDemo}
                                <svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" fill="currentColor" viewBox="0 0 16 16">
                                    <path fillRule="evenodd" d="M8.636 3.5a.5.5 0 0 0-.5-.5H1.5A1.5 1.5 0 0 0 0 4.5v10A1.5 1.5 0 0 0 1.5 16h10a1.5 1.5 0 0 0 1.5-1.5V7.864a.5.5 0 0 0-1 0V14.5a.5.5 0 0 1-.5.5h-10a.5.5 0 0 1-.5-.5v-10a.5.5 0 0 1 .5-.5h6.636a.5.5 0 0 0 .5-.5z"/>
                                    <path fillRule="evenodd" d="M16 .5a.5.5 0 0 0-.5-.5h-5a.5.5 0 0 0 0 1h3.793L6.146 9.146a.5.5 0 1 0 .708.708L15 1.707V5.5a.5.5 0 0 0 1 0v-5z"/>
                                </svg>
                            </a>
                        )}
                    </div>
                </div>
            </div>
        );
    };

    // Resetea el array de refs antes de repoblarlo en cada render del carrusel mobile
    cardRefsMobile.current = [];

    return (
        <section className="proyectos-seccion" id="proyectos" ref={sectionRef}>
            <div className="proyectos-container">
                <h2 className="titulo-proyectos">{traducir('proyectos.titulo')}</h2>
                
                <div className="descripcion-seccion">
                    <div className="nota-tecnica">
                        <p>{textoNota}</p>
                    </div>
                </div>

                <div className="filtros-proyectos" role="group" aria-label={traducir('proyectos.filtrosEtiqueta')}>
                    {filtros.map((filtro) => (
                        <button
                            key={filtro}
                            type="button"
                            className={`filtro-proyecto ${filtroActivo === filtro ? 'activo' : ''}`}
                            onClick={() => setFiltroActivo(filtro)}
                        >
                            {traducir(`proyectos.filtros.${filtro}`)}
                            <span className="filtro-contador">
                                {filtro === 'todos'
                                    ? proyectosActuales.length
                                    : proyectosActuales.filter((p) => p.tipo === filtro).length}
                            </span>
                        </button>
                    ))}
                </div>

                {/* AVISO DE SWIPE EXCLUSIVO PARA MOBILE */}
                <div className="carousel-hint" role="status">
                    <span>{traducir('proyectos.deslizar')}</span>
                    <span className="carousel-hint-icon" aria-hidden="true">→</span>
                </div>

                {/* ── 1. VISTA DESKTOP (Estructura de 2 bloques jerárquicos) ── */}
                <div className="contenedor-desktop">
                    {(filtroActivo === 'todos' || filtroActivo === 'laboral') && proyectosLaborales.length > 0 && (
                        <div className="categoria-bloque">
                            {filtroActivo === 'todos' && (
                                <div className="categoria-header">
                                    <span className="categoria-subtitulo">💼 {traducir('proyectos.experienciaLaboral')}</span>
                                </div>
                            )}
                            <div className="grid-destacados-horizontal">
                                {proyectosLaborales.map(p => renderCard(p, true))}
                            </div>
                        </div>
                    )}

                    {(filtroActivo === 'todos' || filtroActivo === 'personal') && proyectosPersonales.length > 0 && (
                        <div className="categoria-bloque">
                            {filtroActivo === 'todos' && (
                                <div className="categoria-header">
                                    <span className="categoria-subtitulo">🛠️ {traducir('proyectos.personales')}</span>
                                </div>
                            )}
                            <div className="grid-secundaria-tres-columnas">
                                {proyectosPersonales.map(p => renderCard(p, false))}
                            </div>
                        </div>
                    )}
                </div>

                {/* ── 2. VISTA MOBILE (Un único carrusel continuo gobernado por el filtro) ── */}
                <div className="contenedor-mobile-carrusel" ref={carruselRef}>
                    {proyectosFiltrados.map((p, i) =>
                        renderCard(p, p.tipo === 'laboral', {
                            ref: (el) => (cardRefsMobile.current[i] = el),
                            'data-index': i,
                        })
                    )}
                </div>

                {proyectosFiltrados.length > 1 && (
                    <div
                        className="carousel-dots"
                        role="tablist"
                        aria-label={traducir('proyectos.navegacionCarrusel')}
                    >
                        {proyectosFiltrados.map((_, i) => (
                            <button
                                key={i}
                                type="button"
                                role="tab"
                                aria-selected={activeSlide === i}
                                aria-label={traducir('proyectos.irAlProyecto', { numero: i + 1 })}
                                className={`carousel-dot ${activeSlide === i ? 'activo' : ''}`}
                                onClick={() => irASlide(i)}
                            />
                        ))}
                    </div>
                )}

            </div>
        </section>
    );
};

export default Proyectos;