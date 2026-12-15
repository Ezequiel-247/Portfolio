// Validación del pedido del chat. Rechaza todo lo que no corresponde antes de gastar cupo del modelo.
import { IDIOMAS_PERMITIDOS, LIMITES } from './config.js';
import { esObjetoPlano, estaDefinido } from './utilidades/condiciones.js';

const ROLES_HISTORIAL = ['usuario', 'asistente'];

/**
 * Propósito: verificar que un valor sea un texto con contenido y de largo acotado.
 * Precondiciones: ninguna.
 * Parámetros:
 *   - valor: lo que se quiere verificar.
 *   - largoMaximo: cantidad máxima de caracteres permitida.
 * Retorna: true si es un string no vacío (sin contar espacios) y no supera el largo máximo.
 * Subtarea reutilizada en: tieneMensajeInvalido y esMensajeDeHistorialValido.
 */
export function esTextoValido(valor, largoMaximo) {
    const valido = typeof valor === 'string' && valor.trim() !== '' && valor.length <= largoMaximo;
    return valido;
}

/**
 * Propósito: verificar un mensaje del historial.
 * Precondiciones: ninguna.
 * Parámetros:
 *   - mensaje: elemento del historial, con la forma { rol, texto }.
 * Retorna: true si el rol es 'usuario' o 'asistente' y el texto es válido.
 * Subtarea reutilizada en: esHistorialValido.
 */
export function esMensajeDeHistorialValido(mensaje) {
    const valido = esObjetoPlano(mensaje)
        && ROLES_HISTORIAL.includes(mensaje.rol)
        && esTextoValido(mensaje.texto, LIMITES.largoMaximoTextoHistorial);
    return valido;
}

/**
 * Propósito: verificar el historial de la conversación.
 * Precondiciones: ninguna.
 * Parámetros:
 *   - historial: arreglo de mensajes previos, o undefined si no se mandó.
 * Retorna: true si no se mandó, o si es un arreglo de hasta `mensajesMaximosHistorial` mensajes válidos.
 * Subtarea reutilizada en: validarPedidoChat.
 */
export function esHistorialValido(historial) {
    const valido = !estaDefinido(historial) || (
        Array.isArray(historial)
        && historial.length <= LIMITES.mensajesMaximosHistorial
        && historial.every(esMensajeDeHistorialValido)
    );
    return valido;
}

/**
 * Propósito: verificar el número de pregunta fija (botón del chatbot).
 * Precondiciones: ninguna.
 * Parámetros:
 *   - preguntaFija: índice de la pregunta.
 *   - cantidadPreguntasFijas: cuántas preguntas fijas existen.
 * Retorna: true si es un entero entre 0 y cantidadPreguntasFijas - 1.
 * Subtarea reutilizada en: tienePreguntaFijaInvalida.
 */
export function esPreguntaFijaValida(preguntaFija, cantidadPreguntasFijas) {
    const valida = Number.isInteger(preguntaFija) && preguntaFija >= 0 && preguntaFija < cantidadPreguntasFijas;
    return valida;
}

/**
 * Propósito: saber si el idioma pedido está soportado.
 * Precondiciones: ninguna.
 * Parámetros:
 *   - idioma: valor recibido en el pedido.
 * Retorna: true si es uno de IDIOMAS_PERMITIDOS.
 * Subtarea reutilizada en: validarPedidoChat.
 */
export function esIdiomaPermitido(idioma) {
    const permitido = IDIOMAS_PERMITIDOS.includes(idioma);
    return permitido;
}

/**
 * Propósito: saber si el pedido trae una sola consulta: `mensaje` o `preguntaFija`, no ambos ni ninguno.
 * Precondiciones: `cuerpo` es un objeto plano.
 * Parámetros:
 *   - cuerpo: el pedido recibido.
 * Retorna: true si trae exactamente uno de los dos campos.
 * Subtarea reutilizada en: validarPedidoChat.
 */
export function traeUnaSolaConsulta(cuerpo) {
    const unaSola = estaDefinido(cuerpo.mensaje) !== estaDefinido(cuerpo.preguntaFija);
    return unaSola;
}

/**
 * Propósito: saber si el pedido trae un mensaje que no se puede aceptar.
 * Precondiciones: `cuerpo` es un objeto plano.
 * Parámetros:
 *   - cuerpo: el pedido recibido.
 * Retorna: true si trae `mensaje` y está vacío o supera el largo máximo.
 * Subtarea reutilizada en: validarPedidoChat.
 */
export function tieneMensajeInvalido(cuerpo) {
    const invalido = estaDefinido(cuerpo.mensaje) && !esTextoValido(cuerpo.mensaje, LIMITES.largoMaximoMensaje);
    return invalido;
}

/**
 * Propósito: saber si el pedido trae una pregunta fija que no existe.
 * Precondiciones: `cuerpo` es un objeto plano.
 * Parámetros:
 *   - cuerpo: el pedido recibido.
 *   - cantidadPreguntasFijas: cuántas preguntas fijas existen.
 * Retorna: true si trae `preguntaFija` y no es un índice válido.
 * Subtarea reutilizada en: validarPedidoChat.
 */
export function tienePreguntaFijaInvalida(cuerpo, cantidadPreguntasFijas) {
    const invalida = estaDefinido(cuerpo.preguntaFija)
        && !esPreguntaFijaValida(cuerpo.preguntaFija, cantidadPreguntasFijas);
    return invalida;
}

/**
 * Propósito: dejar el pedido ya validado con una forma fija.
 * Precondiciones: el cuerpo pasó todas las validaciones de validarPedidoChat.
 * Parámetros:
 *   - cuerpo: el pedido recibido.
 * Retorna: { idioma, mensaje, preguntaFija, historial }, con null en la consulta que no vino.
 * Subtarea reutilizada en: validarPedidoChat.
 */
export function normalizarPedido(cuerpo) {
    const pedido = {
        idioma: cuerpo.idioma,
        mensaje: estaDefinido(cuerpo.mensaje) ? cuerpo.mensaje.trim() : null,
        preguntaFija: estaDefinido(cuerpo.preguntaFija) ? cuerpo.preguntaFija : null,
        historial: cuerpo.historial ?? [],
    };
    return pedido;
}

/**
 * Propósito: validar el cuerpo del pedido y normalizarlo.
 * Precondiciones: `cuerpo` es el resultado de parsear el JSON del pedido (puede ser cualquier valor).
 * Parámetros:
 *   - cuerpo: { idioma, mensaje?, preguntaFija?, historial? }. Debe traer `mensaje` o `preguntaFija`, no ambos.
 *   - cantidadPreguntasFijas: cuántas preguntas fijas existen.
 * Retorna: { valido: true, pedido } con el pedido normalizado, o { valido: false, error } con la causa.
 */
export function validarPedidoChat(cuerpo, cantidadPreguntasFijas) {
    let resultado;
    if (!esObjetoPlano(cuerpo)) {
        resultado = { valido: false, error: 'El cuerpo debe ser un objeto JSON.' };
    } else if (!esIdiomaPermitido(cuerpo.idioma)) {
        resultado = { valido: false, error: `El idioma debe ser uno de: ${IDIOMAS_PERMITIDOS.join(', ')}.` };
    } else if (!traeUnaSolaConsulta(cuerpo)) {
        resultado = { valido: false, error: 'Se debe enviar "mensaje" o "preguntaFija", uno de los dos.' };
    } else if (tieneMensajeInvalido(cuerpo)) {
        resultado = { valido: false, error: `El mensaje no puede estar vacío ni superar ${LIMITES.largoMaximoMensaje} caracteres.` };
    } else if (tienePreguntaFijaInvalida(cuerpo, cantidadPreguntasFijas)) {
        resultado = { valido: false, error: 'La pregunta fija no existe.' };
    } else if (!esHistorialValido(cuerpo.historial)) {
        resultado = { valido: false, error: `El historial admite hasta ${LIMITES.mensajesMaximosHistorial} mensajes con rol y texto válidos.` };
    } else {
        resultado = { valido: true, pedido: normalizarPedido(cuerpo) };
    }
    return resultado;
}
