import { useEffect, useRef } from 'react';
import '../style/Contactame.css';
import linkedinIcon from '../img/linkedin.svg';
import githubIcon from '../img/github.svg';
import { useLanguage } from '../context/LanguageContext.jsx';
import { useContactForm } from '../hooks/useContactForm.js';
import { useEscalaCaptcha } from '../hooks/useEscalaCaptcha.js';
import { redes } from '../data/sobreMi';
import DescargarCV from './DescargarCV';

const RECAPTCHA_SITE_KEY = '6LdnikEtAAAAAPTI05U-5NLBOYgESy9Ezosd6lQk';

const Contactame = () =>{
    const { traducir } = useLanguage();

    // Consumimos la lógica desde nuestro Custom Hook
    const { estado, handleSubmit } = useContactForm();
    const { contenedorRef: contenedorCaptchaRef, estiloContenedor, estiloCaptcha } = useEscalaCaptcha();

    // Renderizamos el widget a mano en vez de confiar en el escaneo automático de Google:
    // ese escaneo corre una sola vez apenas carga el script, y si el div todavía no está
    // montado en ese instante (carrera con React), el captcha nunca aparece.
    const recaptchaRef = useRef(null);
    // Sección completa: la observamos para recién pedir el script de reCAPTCHA cuando
    // el usuario se está por acercar a Contacto, no en cada carga de página. El script
    // de Google pesa ~1.1MB y consume >1s de hilo principal — no vale la pena pagarlo
    // si el visitante nunca llega hasta acá.
    const footerRef = useRef(null);

    useEffect(() => {
        const footer = footerRef.current;
        if (!footer) return;

        let intervalId;

        const renderRecaptcha = () => {
            if (window.grecaptcha?.render && recaptchaRef.current && recaptchaRef.current.childElementCount === 0) {
                window.grecaptcha.render(recaptchaRef.current, { sitekey: RECAPTCHA_SITE_KEY });
                return true;
            }
            return false;
        };

        const startPolling = () => {
            if (!renderRecaptcha()) {
                intervalId = setInterval(() => {
                    if (renderRecaptcha()) clearInterval(intervalId);
                }, 200);
            }
        };

        const loadRecaptchaScript = () => {
            if (document.getElementById('recaptcha-script')) {
                startPolling();
                return;
            }
            const script = document.createElement('script');
            script.id = 'recaptcha-script';
            script.src = 'https://www.google.com/recaptcha/api.js?render=explicit';
            script.async = true;
            script.defer = true;
            script.onload = startPolling;
            document.head.appendChild(script);
        };

        // rootMargin generoso: empieza a pedir el script ~600px antes de que la sección
        // entre en pantalla, para que ya esté listo cuando el usuario llegue al formulario.
        const observer = new IntersectionObserver(
            (entries) => {
                if (entries[0].isIntersecting) {
                    loadRecaptchaScript();
                    observer.disconnect();
                }
            },
            { rootMargin: '600px 0px' }
        );
        observer.observe(footer);

        return () => {
            observer.disconnect();
            clearInterval(intervalId);
        };
    }, []);

    return(
        <footer id="contacto" className="contacto-seccion" ref={footerRef}>
            <div className="contacto-container">
                <div className="contacto-info">
                    <h2 className='contactame-titulo'>{traducir('contacto.titulo')}</h2>
                    <p className="contacto-texto">
                        {traducir('contacto.texto')}
                    </p>
                    <p className="contacto-nota-spam">
                        {traducir('contacto.notaSpam')}
                    </p>
                    <div className="redes-sociales-contacto">
                        <a href={redes.linkedin} target="_blank" rel="noopener noreferrer">
                            <img className='icono' src={linkedinIcon} alt="LinkedIn" title={traducir('redes.miLinkedin')}/>
                        </a>
                        <a href={redes.github} target="_blank" rel="noopener noreferrer">
                            <img className='icono' src={githubIcon} alt="GitHub" title={traducir('redes.miGithub')}/>
                        </a>
                        <a
                            className="correo-contacto"
                            href="mailto:ezeortiz267@gmail.com"
                            title={traducir('contacto.enviarCorreo')}
                        >
                            <span className="material-symbols-outlined" aria-hidden="true">mail</span>
                            <span>ezeortiz267@gmail.com</span>
                        </a>
                    </div>
                    <div className="contacto-cv">
                        <DescargarCV />
                    </div>
                </div>

                <form className="formulario-contacto" onSubmit={handleSubmit}>
                    {/* --- SEGURIDAD Y CONFIGURACIÓN --- */}
                    {/* Honeypot: campo trampa anti-spam. Se saca de la pantalla en vez de usar
                        display:none (muchos bots saltean los campos con display:none). Los humanos
                        no lo ven ni llegan con Tab, y los lectores de pantalla lo ignoran. */}
                    <div className="campo-trampa" aria-hidden="true">
                        <label htmlFor="_gotcha">No completar este campo</label>
                        <input type="text" id="_gotcha" name="_gotcha" tabIndex={-1} autoComplete="off" />
                    </div>
                    {/* Asunto predefinido para que identifiques rápido el correo */}
                    <input type="hidden" name="_subject" value="Nuevo contacto desde tu Portafolio Web" />

                    <div className="campo">
                        <label htmlFor="nombre">{traducir('contacto.nombre')}</label>
                        <input type="text" id="nombre" name="nombre" required maxLength={100} autoComplete="name" placeholder={traducir('contacto.nombrePlaceholder')} />
                    </div>
                    <div className="campo">
                        <label htmlFor="email">Email</label>
                        <input type="email" id="email" name="email" required maxLength={254} autoComplete="email" placeholder={traducir('contacto.emailPlaceholder')} />
                    </div>
                    <div className="campo">
                        <label htmlFor="mensaje">{traducir('contacto.mensaje')}</label>
                        <textarea id="mensaje" name="mensaje" rows="5" required minLength={10} maxLength={3000} placeholder={traducir('contacto.mensajePlaceholder')}></textarea>
                    </div>

                    {/* Verificación Anti-Robot: Google reCAPTCHA (validado por Formspree del lado del servidor) */}
                    {/* El widget mide 304px fijos: en pantallas angostas se escala para no desbordarse */}
                    <div ref={contenedorCaptchaRef} style={estiloContenedor}>
                        <div ref={recaptchaRef} style={estiloCaptcha}></div>
                    </div>

                    {estado.error && <p className="mensaje-error">{estado.error}</p>}
                    {estado.enviado && <p className="mensaje-exito">{traducir('contacto.enviado')}</p>}

                    <button type="submit" className="btn-enviar" disabled={estado.enviando}>
                        {traducir(estado.enviando ? 'contacto.enviando' : 'contacto.enviar')}
                    </button>
                </form>
            </div>
            {/* La parte inferior del footer con el logo, copyright y enlaces sociales */}
            <div className="footer-bottom">
                <div className="footer-brand-block">
                    <span className="footer-brand">Eduardo Ezequiel Ortiz</span>
                    <p className="footer-copyright">&copy; {new Date().getFullYear()} {traducir('contacto.derechos')}</p>
                </div>
                <nav className="footer-links" aria-label={traducir('contacto.enlacesPie')}>
                    <a href="#habilidades">{traducir('contacto.pieStack')}</a>
                    <a href="#proyectos">{traducir('contacto.pieProyectos')}</a>
                    <a href={redes.github} target="_blank" rel="noopener noreferrer">GitHub</a>
                    <a href={redes.linkedin} target="_blank" rel="noopener noreferrer">LinkedIn</a>
                </nav>
            </div>
        </footer>
    )
};

export default Contactame;