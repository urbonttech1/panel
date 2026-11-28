import { describe, expect, it } from 'vitest';
import { describirRango, hoyEnLaZona, problemaDelRango, rangoDelAtajo, sumarDias } from './rangoDeFechas';

describe('hoyEnLaZona', () => {
  it('a la 1 de la madrugada UTC todavía es ayer en Miami, vea quien vea el panel', () => {
    expect(hoyEnLaZona(new Date('2026-11-28T01:00:00Z'))).toBe('2026-11-27');
    expect(hoyEnLaZona(new Date('2026-11-28T15:00:00Z'))).toBe('2026-11-28');
  });
});

describe('sumarDias', () => {
  it('cruza fin de mes, de año y bisiesto', () => {
    expect(sumarDias('2026-11-28', -6)).toBe('2026-11-22');
    expect(sumarDias('2026-01-03', -5)).toBe('2025-12-29');
    expect(sumarDias('2028-03-01', -1)).toBe('2028-02-29');
    expect(sumarDias('2026-12-31', 1)).toBe('2027-01-01');
  });
});

describe('rangoDelAtajo', () => {
  const hoy = '2026-11-28';

  it('hoy es sólo hoy', () => {
    expect(rangoDelAtajo('hoy', hoy)).toEqual({ desde: '2026-11-28', hasta: '2026-11-28' });
  });

  it('7 días son siete, contando hoy', () => {
    expect(rangoDelAtajo('7d', hoy)).toEqual({ desde: '2026-11-22', hasta: '2026-11-28' });
  });

  it('30 días son treinta, contando hoy', () => {
    expect(rangoDelAtajo('30d', hoy)).toEqual({ desde: '2026-10-30', hasta: '2026-11-28' });
  });

  it('este mes va del 1 a hoy', () => {
    expect(rangoDelAtajo('mes', hoy)).toEqual({ desde: '2026-11-01', hasta: '2026-11-28' });
  });

  it('mes pasado es el mes anterior entero', () => {
    expect(rangoDelAtajo('mesPasado', hoy)).toEqual({ desde: '2026-10-01', hasta: '2026-10-31' });
  });

  it('mes pasado desde enero cae en diciembre del año anterior', () => {
    expect(rangoDelAtajo('mesPasado', '2027-01-15')).toEqual({ desde: '2026-12-01', hasta: '2026-12-31' });
  });

  it('mes pasado cuando el anterior es febrero bisiesto', () => {
    expect(rangoDelAtajo('mesPasado', '2028-03-10')).toEqual({ desde: '2028-02-01', hasta: '2028-02-29' });
  });

  it('todo no pone cotas', () => {
    expect(rangoDelAtajo('todo', hoy)).toEqual({ desde: '', hasta: '' });
  });
});

describe('problemaDelRango', () => {
  it('«desde» después de «hasta» no sirve; el resto sí', () => {
    expect(problemaDelRango({ desde: '2026-11-12', hasta: '2026-11-10' })).not.toBeNull();
    expect(problemaDelRango({ desde: '2026-11-10', hasta: '2026-11-10' })).toBeNull();
    expect(problemaDelRango({ desde: '', hasta: '2026-11-10' })).toBeNull();
    expect(problemaDelRango({ desde: '2026-11-10', hasta: '' })).toBeNull();
    expect(problemaDelRango({ desde: '', hasta: '' })).toBeNull();
  });
});

describe('describirRango', () => {
  it('lo dice en palabras', () => {
    expect(describirRango({ desde: '', hasta: '' })).toBe('Todas las fechas');
    expect(describirRango({ desde: '2026-11-10', hasta: '2026-11-10' })).toContain('2026');
    expect(describirRango({ desde: '2026-11-10', hasta: '2026-11-12' })).toMatch(/10 nov.* – 12 nov.*2026/);
    expect(describirRango({ desde: '2026-11-10', hasta: '' })).toMatch(/^Desde /);
    expect(describirRango({ desde: '', hasta: '2026-11-10' })).toMatch(/^Hasta /);
  });

  it('si cruza de año enseña el año en los dos extremos', () => {
    const t = describirRango({ desde: '2026-12-28', hasta: '2027-01-03' });
    expect(t).toContain('2026');
    expect(t).toContain('2027');
  });
});
