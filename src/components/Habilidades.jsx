import { useEffect, useMemo, useState } from 'react';
import { iconos, iconosMaterialSymbols, allSkills } from '../data/proyectos';
import '../style/Habilidades.css';
import { useLanguage } from '../context/LanguageContext';
import { usePagina } from '../context/PaginaContext';
import { useReveal } from '../hooks/useReveal';

const Habilidades = () => {
    const { language, traducir } = useLanguage();
    // El filtro vive en el contexto de la página (el chatbot también puede cambiarlo)
    const { categoriaHabilidades: categoriaActiva, setCategoriaHabilidades: setCategoriaActiva } = usePagina();
    const [categoriasExpandidas, setCategoriasExpandidas] = useState({});
    // Las columnas se revelan al entrar en pantalla; al filtrar aparecen columnas nuevas
    const seccionRef = useReveal('.reveal-item', `${categoriaActiva}-${language}`);

    // Agrupamos las habilidades por categoría para crear las columnas
    const skillsByCategory = useMemo(() => {
        const categories = {};
        // "Tools" (la categoría más corta) va en el medio, flanqueada por Frontend y Backend
        // (las más largas y de altura más pareja) para que el desnivel entre columnas se note menos.
        const categoryOrder = ["Frontend", "Tools", "Backend"];
        
        categoryOrder.forEach(cat => {
            const skills = allSkills.filter(skill => skill.category === cat);
            if (skills.length > 0) {
                categories[cat] = skills;
            }
        });

        return categories;
    }, []);

    // Los nombres visibles de cada categoría salen de habilidades.categorias en el diccionario
    const categoriasFiltro = ['all', 'Frontend', 'Backend', 'Tools'];

    const categoriasVisibles = categoriaActiva === 'all'
        ? Object.entries(skillsByCategory)
        : Object.entries(skillsByCategory).filter(([category]) => category === categoriaActiva);

    const toggleCategoria = (category) => {
        setCategoriasExpandidas(prev => ({ ...prev, [category]: !prev[category] }));
    };

    useEffect(() => {
        setCategoriaActiva('all');
    }, [language, setCategoriaActiva]);

    return (
        <section className="habilidades-seccion" id="habilidades" aria-labelledby="habilidades-titulo" ref={seccionRef}>
            <div className="habilidades-container">
                <h2 id="habilidades-titulo" className="titulo-seccion">{traducir('habilidades.titulo')}</h2>

                <div className="filtros-stack" role="group" aria-label={traducir('habilidades.filtrar')}>
                    {categoriasFiltro.map((filtro) => (
                        <button
                            key={filtro}
                            type="button"
                            className={`filtro-stack ${categoriaActiva === filtro ? 'activo' : ''}`}
                            aria-pressed={categoriaActiva === filtro}
                            onClick={() => setCategoriaActiva(filtro)}
                        >
                            {traducir(`habilidades.categorias.${filtro}`)}
                        </button>
                    ))}
                </div>
                
                <ul className="tech-stack-grid">
                    {categoriasVisibles.map(([category, skills], index) => (
                        <li
                            key={category}
                            className="tech-category-group reveal-item"
                            // --reveal-i escalona la entrada de cada columna
                            style={{ '--reveal-i': index }}
                        >
                            <div className="tech-category-header">
                                <h3 className="tech-category-title">
                                    {traducir(`habilidades.categorias.${category}`)}
                                </h3>
                            </div>
                            
                            <ul className="tech-cards-container">
                                {(categoriasExpandidas[category] ? skills : skills.slice(0, 4)).map((skill, skillIndex) => {
                                    const iconoValor = iconos[skill.name] || 'code';
                                    const esImagen = !iconosMaterialSymbols.has(iconoValor);
                                    return (
                                        <li key={skillIndex} className={`tech-card ${skill.colorClass}`}>
                                            {esImagen ? (
                                                <img src={iconoValor} alt={`${skill.name} logo`} className="tech-card-logo" aria-hidden="true" />
                                            ) : (
                                                <span className="material-symbols-outlined tech-card-icon" aria-hidden="true">{iconoValor}</span>
                                            )}
                                            <div className="tech-card-content">
                                                <h4 className="tech-card-name">{skill.name}</h4>
                                                <div className="tech-card-tags">
                                                    {skill.subTags && skill.subTags.length > 0 ? (
                                                        skill.subTags.map((tag, i) => (
                                                            <span key={i} className="tech-tag-pill">{tag}</span>
                                                        ))
                                                    ) : (
                                                        <span className="tech-tag-pill">{skill.category}</span>
                                                    )}
                                                </div>
                                            </div>
                                        </li>
                                    );
                                })}
                            </ul>
                            {skills.length > 4 && (
                                <button
                                    type="button"
                                    className="toggle-skills-btn"
                                    onClick={() => toggleCategoria(category)}
                                    aria-expanded={Boolean(categoriasExpandidas[category])}
                                >
                                    {categoriasExpandidas[category]
                                        ? traducir('habilidades.verMenos')
                                        : traducir('habilidades.verMas', { cantidad: skills.length - 4 })}
                                    <span aria-hidden="true">{categoriasExpandidas[category] ? '↑' : '↓'}</span>
                                </button>
                            )}
                        </li>
                    ))}
                </ul>
            </div>
        </section>
    );
};

export default Habilidades;