// Configuración del cliente del agente de IA (el Worker de worker/).
// Los límites copian los del Worker (worker/src/config.js): si se cambian allá, cambiarlos acá.

// URL del Worker. Sale de .env.development (local) o .env.production (Render).
// Si está vacía, el chat funciona solo con las respuestas fijas.
export const URL_AGENTE = import.meta.env.VITE_URL_AGENTE ?? '';

export const AGENTE = {
    // El Worker puede tardar hasta 8 s por modelo y prueba con dos: 20 s cubre los dos intentos.
    tiempoMaximoMs: 20000,
    largoMaximoMensaje: 500,
    largoMaximoTextoHistorial: 2000,
    // Preguntas y respuestas previas que se mandan (10 mensajes = 5 pares).
    paresMaximosHistorial: 5,
    // Clave de sessionStorage que recuerda hasta cuándo la IA queda apagada después de fallar.
    claveIaDesactivada: 'chatbotIaDesactivada',
    // Cuánto tiempo queda apagada: evita esperar en cada mensaje si la IA está caída,
    // sin dejar el chat sin IA toda la visita por una falla pasajera.
    duracionDesactivadaMs: 5 * 60 * 1000,
};
