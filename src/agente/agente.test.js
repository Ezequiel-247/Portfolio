import { describe, it, expect, vi } from 'vitest';
import { consultarAgente, construirCuerpoPedido, interpretarRespuestaAgente } from './clienteAgente.js';
import { construirHistorial } from './historial.js';
import { ejecutarAcciones } from './acciones.js';
import { crearMapaDeEnlaces } from './enlaces.js';
import { debeDesactivarLaIA, elegirAvisoDeFalla } from './respaldo.js';
import { puedeEnviarMensaje } from './mensajes.js';

function crearFetchFalso(estado, cuerpo) {
    return vi.fn(async () => new Response(JSON.stringify(cuerpo), { status: estado }));
}

function crearControlesFalsos(extra = {}) {
    return {
        idsCertificados: ['bases-de-datos-utn'],
        enlaces: { 'https://li.test': 'chatbot.enlaces.linkedin' },
        esPantallaGrande: true,
        definirTema: vi.fn(),
        cambiarIdioma: vi.fn(),
        irASeccion: vi.fn(),
        filtrarProyectos: vi.fn(),
        filtrarHabilidades: vi.fn(),
        abrirCertificado: vi.fn(),
        ...extra,
    };
}

describe('clienteAgente', () => {
    it('las preguntas fijas van sin historial y sin mensaje', () => {
        const cuerpo = construirCuerpoPedido({ idioma: 'es', preguntaFija: 2, historial: [{ rol: 'usuario', texto: 'x' }] });
        expect(cuerpo).toEqual({ idioma: 'es', preguntaFija: 2, historial: [] });
    });

    it('las preguntas escritas van con mensaje e historial', () => {
        const historial = [{ rol: 'usuario', texto: 'a' }, { rol: 'asistente', texto: 'b' }];
        const cuerpo = construirCuerpoPedido({ idioma: 'en', mensaje: 'hola', historial });
        expect(cuerpo).toEqual({ idioma: 'en', mensaje: 'hola', historial });
    });

    it('interpreta una respuesta exitosa y completa lo que falta', () => {
        expect(interpretarRespuestaAgente({ ok: true, texto: ' Hola ' })).toEqual({
            ok: true, texto: 'Hola', acciones: [], fueraDeTema: false,
        });
    });

    it('interpreta una falla con motivo, y un cuerpo raro como error', () => {
        expect(interpretarRespuestaAgente({ ok: false, motivo: 'cupo_agotado' })).toEqual({ ok: false, motivo: 'cupo_agotado' });
        expect(interpretarRespuestaAgente(null)).toEqual({ ok: false, motivo: 'error' });
        expect(interpretarRespuestaAgente({ ok: true, texto: '   ' })).toEqual({ ok: false, motivo: 'error' });
    });

    it('llama a /chat del Worker con POST y JSON', async () => {
        const fetchFalso = crearFetchFalso(200, { ok: true, texto: 'Hola', acciones: [], fueraDeTema: false });
        const resultado = await consultarAgente({ idioma: 'es', mensaje: 'hola', historial: [] }, { url: 'https://agente.test/', fetchImpl: fetchFalso });
        expect(resultado.ok).toBe(true);
        const [url, opciones] = fetchFalso.mock.calls[0];
        expect(url).toBe('https://agente.test/chat');
        expect(opciones.method).toBe('POST');
        expect(JSON.parse(opciones.body)).toEqual({ idioma: 'es', mensaje: 'hola', historial: [] });
    });

    it('devuelve el motivo del Worker cuando responde con error', async () => {
        const resultado = await consultarAgente({ idioma: 'es', mensaje: 'hola', historial: [] }, {
            url: 'https://agente.test', fetchImpl: crearFetchFalso(429, { ok: false, motivo: 'limite_usuario' }),
        });
        expect(resultado).toEqual({ ok: false, motivo: 'limite_usuario' });
    });

    it('sin URL configurada no llama a nadie', async () => {
        const fetchFalso = vi.fn();
        const resultado = await consultarAgente({ idioma: 'es', mensaje: 'hola', historial: [] }, { url: '', fetchImpl: fetchFalso });
        expect(resultado).toEqual({ ok: false, motivo: 'sin_configurar' });
        expect(fetchFalso).not.toHaveBeenCalled();
    });

    it('si falla la red, no lanza: devuelve sin_conexion', async () => {
        const fetchRoto = vi.fn(async () => { throw new TypeError('Failed to fetch'); });
        const resultado = await consultarAgente({ idioma: 'es', mensaje: 'hola', historial: [] }, { url: 'https://agente.test', fetchImpl: fetchRoto });
        expect(resultado).toEqual({ ok: false, motivo: 'sin_conexion' });
    });
});

describe('historial', () => {
    it('solo incluye las respuestas de la IA, como pares pregunta → respuesta', () => {
        const mensajes = [
            { sender: 'bot', text: '¡Hola!', botones: [] },
            { sender: 'user', text: '¿Sabe Docker?', botones: [] },
            { sender: 'bot', text: 'Sí.', botones: [], pregunta: '¿Sabe Docker?' },
            { sender: 'user', text: 'fija', botones: [] },
            { sender: 'bot', text: 'respuesta fija', botones: [] },
        ];
        expect(construirHistorial(mensajes)).toEqual([
            { rol: 'usuario', texto: '¿Sabe Docker?' },
            { rol: 'asistente', texto: 'Sí.' },
        ]);
    });

    it('manda como mucho 10 mensajes y recorta los textos largos', () => {
        const mensajes = Array.from({ length: 8 }, (_, i) => ({ sender: 'bot', text: 'x'.repeat(3000), botones: [], pregunta: `p${i}` }));
        const historial = construirHistorial(mensajes);
        expect(historial).toHaveLength(10);
        expect(historial[0]).toEqual({ rol: 'usuario', texto: 'p3' });
        expect(historial[1].texto).toHaveLength(2000);
    });
});

describe('acciones', () => {
    it('ejecuta las acciones directas en pantalla grande', () => {
        const controles = crearControlesFalsos();
        const botones = ejecutarAcciones([
            { tipo: 'cambiar_tema', valor: 'oscuro' },
            { tipo: 'cambiar_idioma', valor: 'en' },
            { tipo: 'ir_a_seccion', valor: 'proyectos' },
            { tipo: 'filtrar_habilidades', valor: 'Backend' },
        ], controles);
        expect(controles.definirTema).toHaveBeenCalledWith(true);
        expect(controles.cambiarIdioma).toHaveBeenCalledWith('en');
        expect(controles.irASeccion).toHaveBeenCalledWith('proyectos');
        expect(controles.filtrarHabilidades).toHaveBeenCalledWith('Backend');
        expect(botones).toEqual([]);
    });

    it('en el celular, ir a una sección es un botón (el chat tapa la página)', () => {
        const controles = crearControlesFalsos({ esPantallaGrande: false });
        const botones = ejecutarAcciones([{ tipo: 'ir_a_seccion', valor: 'contacto' }], controles);
        expect(controles.irASeccion).not.toHaveBeenCalled();
        expect(botones).toEqual([{ clave: 'chatbot.irA.contacto', href: '#contacto' }]);
    });

    it('descargar el CV nunca es automático: siempre es un botón', () => {
        const botones = ejecutarAcciones([{ tipo: 'descargar_cv', valor: 'en' }], crearControlesFalsos());
        expect(botones).toEqual([{ clave: 'chatbot.descargarCV.en', href: '/Ezequiel_Ortiz_CV_English.pdf', descarga: true }]);
    });

    it('ignora acciones desconocidas, valores no permitidos y formas raras', () => {
        const controles = crearControlesFalsos();
        const botones = ejecutarAcciones([
            { tipo: 'enviar_formulario', valor: 'hola' },
            { tipo: 'completar_formulario', valor: null },
            { tipo: 'ir_a_seccion', valor: 'https://sitio-malicioso.com' },
            { tipo: 'cambiar_tema', valor: null },
            { tipo: 'toString', valor: null },
            null,
            'cambiar_tema',
        ], controles);
        expect(botones).toEqual([]);
        expect(controles.irASeccion).not.toHaveBeenCalled();
        expect(controles.definirTema).not.toHaveBeenCalled();
    });

    it('mostrar_enlace ofrece un botón solo para URLs de los datos', () => {
        const botones = ejecutarAcciones([
            { tipo: 'mostrar_enlace', valor: 'https://li.test' },
            { tipo: 'mostrar_enlace', valor: 'https://sitio-malicioso.test' },
            { tipo: 'mostrar_enlace', valor: 'javascript:alert(1)' },
        ], crearControlesFalsos());
        expect(botones).toEqual([{ clave: 'chatbot.enlaces.linkedin', href: 'https://li.test' }]);
    });

    it('crearMapaDeEnlaces junta redes y enlaces de proyectos con el texto de su botón', () => {
        const mapa = crearMapaDeEnlaces(
            { linkedin: 'https://li.test', github: 'https://gh.test' },
            [{ demo: 'https://demo.test', repo: 'https://gh.test/repo' }, { video: 'https://yt.test' }, {}],
        );
        expect(mapa).toEqual({
            'https://li.test': 'chatbot.enlaces.linkedin',
            'https://gh.test': 'chatbot.enlaces.github',
            'https://demo.test': 'chatbot.enlaces.demo',
            'https://gh.test/repo': 'chatbot.enlaces.repo',
            'https://yt.test': 'chatbot.enlaces.video',
        });
    });

    describe('mostrar_certificado', () => {
        it('con id, abre ese certificado', () => {
            const controles = crearControlesFalsos();
            ejecutarAcciones([{ tipo: 'mostrar_certificado', valor: 'bases-de-datos-utn' }], controles);
            expect(controles.abrirCertificado).toHaveBeenCalledWith('bases-de-datos-utn');
        });

        it('sin id y con un solo certificado, abre ese', () => {
            const controles = crearControlesFalsos();
            ejecutarAcciones([{ tipo: 'mostrar_certificado' }], controles);
            expect(controles.abrirCertificado).toHaveBeenCalledWith('bases-de-datos-utn');
        });

        it('sin id y con varios certificados, lleva a Educación', () => {
            const controles = crearControlesFalsos({ idsCertificados: ['a', 'b'] });
            ejecutarAcciones([{ tipo: 'mostrar_certificado', valor: null }], controles);
            expect(controles.abrirCertificado).not.toHaveBeenCalled();
            expect(controles.irASeccion).toHaveBeenCalledWith('educacion');
        });

        it('con un id que no existe, no hace nada', () => {
            const controles = crearControlesFalsos();
            ejecutarAcciones([{ tipo: 'mostrar_certificado', valor: 'aws-inventado' }], controles);
            expect(controles.abrirCertificado).not.toHaveBeenCalled();
            expect(controles.irASeccion).not.toHaveBeenCalled();
        });
    });
});

describe('respaldo', () => {
    it.each(['cupo_agotado', 'sobrecargado', 'demora', 'error', 'sin_conexion', 'sin_configurar'])(
        '%s apaga la IA en la visita', (motivo) => {
            expect(debeDesactivarLaIA(motivo)).toBe(true);
        },
    );

    it.each(['bloqueado', 'limite_usuario', 'pedido_invalido'])('%s deja la IA activa', (motivo) => {
        expect(debeDesactivarLaIA(motivo)).toBe(false);
    });

    it('elige el aviso según el motivo', () => {
        expect(elegirAvisoDeFalla('bloqueado')).toBe('chatbot.avisoBloqueado');
        expect(elegirAvisoDeFalla('limite_usuario')).toBe('chatbot.avisoLimite');
        expect(elegirAvisoDeFalla('demora')).toBe('chatbot.avisoSinIA');
    });
});

describe('puedeEnviarMensaje', () => {
    it('solo con IA disponible, sin otra respuesta en curso y con texto', () => {
        expect(puedeEnviarMensaje({ iaDisponible: true, escribiendo: false, mensaje: 'hola' })).toBe(true);
        expect(puedeEnviarMensaje({ iaDisponible: false, escribiendo: false, mensaje: 'hola' })).toBe(false);
        expect(puedeEnviarMensaje({ iaDisponible: true, escribiendo: true, mensaje: 'hola' })).toBe(false);
        expect(puedeEnviarMensaje({ iaDisponible: true, escribiendo: false, mensaje: '' })).toBe(false);
    });
});
