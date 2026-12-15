import { describe, expect, it, vi } from 'vitest';
import { consultarConRespaldo, convieneUsarRespaldo } from '../src/proveedor/consultarConRespaldo.js';

const consulta = { instruccionSistema: 'reglas', historial: [], mensaje: 'hola' };
const exito = { ok: true, salida: { texto: 'Hola', acciones: [], fueraDeTema: false } };

describe('convieneUsarRespaldo', () => {
    it.each(['cupo_agotado', 'sobrecargado'])('usa el respaldo ante %s', (motivo) => {
        expect(convieneUsarRespaldo({ ok: false, motivo })).toBe(true);
    });

    it.each(['bloqueado', 'demora', 'error'])('no usa el respaldo ante %s', (motivo) => {
        expect(convieneUsarRespaldo({ ok: false, motivo })).toBe(false);
    });

    it('no usa el respaldo si el principal respondió bien', () => {
        expect(convieneUsarRespaldo(exito)).toBe(false);
    });
});

describe('consultarConRespaldo', () => {
    it('si el principal responde, no consulta al respaldo', async () => {
        const principal = vi.fn(async () => exito);
        const respaldo = vi.fn();
        const resultado = await consultarConRespaldo(consulta, principal, respaldo);
        expect(resultado).toEqual(exito);
        expect(respaldo).not.toHaveBeenCalled();
    });

    it('si el principal no tiene cupo, devuelve la respuesta del respaldo', async () => {
        vi.spyOn(console, 'warn').mockImplementation(() => {});
        const principal = vi.fn(async () => ({ ok: false, motivo: 'cupo_agotado' }));
        const respaldo = vi.fn(async () => exito);
        const resultado = await consultarConRespaldo(consulta, principal, respaldo);
        expect(resultado).toEqual(exito);
        expect(respaldo).toHaveBeenCalledWith(consulta);
    });

    it('si los dos fallan, devuelve la falla del respaldo', async () => {
        vi.spyOn(console, 'warn').mockImplementation(() => {});
        const principal = vi.fn(async () => ({ ok: false, motivo: 'sobrecargado' }));
        const respaldo = vi.fn(async () => ({ ok: false, motivo: 'cupo_agotado' }));
        const resultado = await consultarConRespaldo(consulta, principal, respaldo);
        expect(resultado).toEqual({ ok: false, motivo: 'cupo_agotado' });
    });

    it('si la pregunta fue bloqueada, no insiste con el respaldo', async () => {
        const principal = vi.fn(async () => ({ ok: false, motivo: 'bloqueado' }));
        const respaldo = vi.fn();
        const resultado = await consultarConRespaldo(consulta, principal, respaldo);
        expect(resultado).toEqual({ ok: false, motivo: 'bloqueado' });
        expect(respaldo).not.toHaveBeenCalled();
    });
});
