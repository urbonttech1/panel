import { describe, expect, it } from 'vitest';
import { MAX_COPIAS, validarCopia } from './correos';

describe('validarCopia', () => {
  it('acepta un correo y lo devuelve limpio, en minúsculas', () => {
    expect(validarCopia('  Contable@Empresa.COM ', [])).toEqual({ ok: true, correo: 'contable@empresa.com' });
  });

  it('rechaza lo que no parece un correo', () => {
    for (const malo of ['', '   ', 'sin-arroba', 'a@b', 'a b@c.com', 'a@x.co, b@x.co', 'a@x.co;b@x.co']) {
      expect(validarCopia(malo, []).ok, malo).toBe(false);
    }
  });

  it('no deja repetir el del cobrador, aunque cambie de mayúsculas', () => {
    const r = validarCopia('felipe@urbont.com', [], 'Felipe@Urbont.com');
    expect(r.ok).toBe(false);
    expect(!r.ok && r.error).toContain('ya le llega');
  });

  it('no deja repetir uno ya agregado', () => {
    expect(validarCopia('a@x.co', ['a@x.co']).ok).toBe(false);
  });

  it('acota cuántos se pueden agregar', () => {
    const llenos = Array.from({ length: MAX_COPIAS }, (_, i) => `u${i}@x.co`);
    expect(validarCopia('otro@x.co', llenos).ok).toBe(false);
    expect(validarCopia('otro@x.co', llenos.slice(1)).ok).toBe(true);
  });

  it('sin correo del cobrador (perfil sin correo) cualquier copia válida vale', () => {
    expect(validarCopia('a@x.co', [], null).ok).toBe(true);
    expect(validarCopia('a@x.co', [], undefined).ok).toBe(true);
  });
});
