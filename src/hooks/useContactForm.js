import { useState } from 'react';
import emailjs from '@emailjs/browser';
import { useLanguage } from '../context/LanguageContext.jsx';

const EMAILJS_SERVICE_ID = 'service_sn5416w';
const EMAILJS_TEMPLATE_ID = 'template_eb4afyr';
const EMAILJS_PUBLIC_KEY = 'bdLrmdJldN-MoeQcl';

// Tiempo mínimo entre envíos exitosos. Se guarda en localStorage para que
// recargar la página no alcance para saltear la espera.
export const COOLDOWN_MS = 60 * 1000;
export const COOLDOWN_STORAGE_KEY = 'contactLastSent';

const leerUltimoEnvio = () => {
    try {
        return Number(localStorage.getItem(COOLDOWN_STORAGE_KEY)) || 0;
    } catch {
        return 0;
    }
};

const guardarUltimoEnvio = () => {
    try {
        localStorage.setItem(COOLDOWN_STORAGE_KEY, String(Date.now()));
    } catch {
        // Modo privado / storage bloqueado: el cooldown simplemente no persiste.
    }
};

export const useContactForm = () => {
    const { language } = useLanguage();
    
    const [estado, setEstado] = useState({
        enviando: false,
        enviado: false,
        error: null
    });

    const handleSubmit = async (e) => {
        e.preventDefault();
        const form = e.target;
        const data = new FormData(form);
        const email = String(data.get('email') || '').trim();

        // 0. Honeypot: un humano nunca ve ni completa este campo. Si viene lleno es un bot:
        //    simulamos éxito para no darle pistas y no enviamos nada.
        if (data.get('_gotcha')) {
            form.reset();
            setEstado({ enviando: false, enviado: true, error: null });
            return;
        }

        // 0b. Cooldown entre envíos para evitar dobles envíos y ráfagas.
        const restante = COOLDOWN_MS - (Date.now() - leerUltimoEnvio());
        if (restante > 0) {
            const segundos = Math.ceil(restante / 1000);
            setEstado({ enviando: false, enviado: false, error: language === 'es' ? `Ya enviaste un mensaje. Esperá ${segundos} segundos para enviar otro.` : `You already sent a message. Please wait ${segundos} seconds before sending another one.` });
            return;
        }

        setEstado(prev => ({ ...prev, enviando: true, error: null }));

        // 1. Validación de formato (permite "+alias", y TLDs modernos de más de 6 caracteres)
        const emailRegex = /^[a-zA-Z0-9._+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,24}$/;
        if (!emailRegex.test(email)) {
            setEstado({ enviando: false, enviado: false, error: language === 'es' ? "Por favor, ingresa un email válido." : "Please enter a valid email." });
            return;
        }

        // 2. Validación de longitud
        if (email.split('@')[0].length < 3) {
            setEstado({ enviando: false, enviado: false, error: language === 'es' ? "El nombre de usuario del correo es muy corto." : "The email username is too short." });
            return;
        }

        // 3. Validación de reCAPTCHA (el token viaja dentro del propio form como g-recaptcha-response)
        if (!window.grecaptcha || !window.grecaptcha.getResponse()) {
            setEstado({ enviando: false, enviado: false, error: language === 'es' ? "Por favor, completa la verificación reCAPTCHA." : "Please complete the reCAPTCHA verification." });
            return;
        }

        try {
            const response = await fetch("https://formspree.io/f/xlgggbbn", {
                method: "POST",
                body: data,
                headers: { 'Accept': 'application/json' }
            });

            if (response.ok) {
                guardarUltimoEnvio();
                form.reset();
                window.grecaptcha.reset();
                setEstado({ enviando: false, enviado: true, error: null });
                setTimeout(() => setEstado(prev => ({ ...prev, enviado: false })), 5000);

                // Auto-reply al visitante: best-effort, si falla no afecta la confirmación ya mostrada.
                // Solo enviamos el email de destino: todo el texto (asunto, saludo, mensaje) está
                // fijo en la plantilla de EmailJS. Cualquier otro parámetro lo podría reescribir
                // un atacante para mandar contenido propio desde nuestra cuenta.
                emailjs.send(EMAILJS_SERVICE_ID, EMAILJS_TEMPLATE_ID, { email }, EMAILJS_PUBLIC_KEY).catch(err => console.error('Error al enviar el auto-reply:', err));
            } else {
                window.grecaptcha.reset();
                setEstado({ enviando: false, enviado: false, error: language === 'es' ? "Hubo un error al enviar el mensaje." : "There was an error sending the message." });
            }
        } catch (error) {
            console.error("Error al enviar el formulario:", error);
            window.grecaptcha?.reset();
            setEstado({ enviando: false, enviado: false, error: language === 'es' ? "Error de conexión. Inténtalo más tarde." : "Connection error. Try again later." });
        }
    };

    return { estado, handleSubmit };
};