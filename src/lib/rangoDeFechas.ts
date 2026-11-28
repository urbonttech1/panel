/**
 * Los atajos de fechas del historial de pagos («7 días», «Este mes»…).
 *
 * Todo se calcula con el «hoy» de la zona de operación, no con el del navegador:
 * quien mira el panel desde otra zona tiene que ver los mismos pagos bajo «Hoy»
 * que quien lo mira desde Miami. Las fechas son `AAAA-MM-DD` y las convierte en
 * instantes el backend, con esa misma zona.
 */

import { ZONA } from './utils';

export type Atajo = 'hoy' | '7d' | '30d' | 'mes' | 'mesPasado' | 'todo' | 'personalizado';

export const ATAJOS: Array<{ clave: Atajo; etiqueta: string }> = [
  { clave: 'hoy', etiqueta: 'Hoy' },
  { clave: '7d', etiqueta: '7 días' },
  { clave: '30d', etiqueta: '30 días' },
  { clave: 'mes', etiqueta: 'Este mes' },
  { clave: 'mesPasado', etiqueta: 'Mes pasado' },
  { clave: 'todo', etiqueta: 'Todo' },
  { clave: 'personalizado', etiqueta: 'Personalizado' },
];

export interface RangoDeDias {
  /** Primer día, inclusive. Vacío: sin cota. */
  desde: string;
  /** Último día, inclusive. Vacío: sin cota. */
  hasta: string;
}

/** El día de hoy en la zona de operación, como `AAAA-MM-DD`. */
export function hoyEnLaZona(ahora = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: ZONA, year: 'numeric', month: '2-digit', day: '2-digit',
  }).format(ahora);
}

function aFecha(dia: string): Date {
  const [y, m, d] = dia.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d));
}

function aDia(fecha: Date): string {
  return fecha.toISOString().slice(0, 10);
}

export function sumarDias(dia: string, dias: number): string {
  const f = aFecha(dia);
  f.setUTCDate(f.getUTCDate() + dias);
  return aDia(f);
}

/** El rango de un atajo. `personalizado` no tiene uno propio: lo escribe quien filtra. */
export function rangoDelAtajo(atajo: Exclude<Atajo, 'personalizado'>, hoy = hoyEnLaZona()): RangoDeDias {
  switch (atajo) {
    case 'hoy':
      return { desde: hoy, hasta: hoy };
    case '7d':
      // Hoy y los seis días anteriores: siete días en total, no ocho.
      return { desde: sumarDias(hoy, -6), hasta: hoy };
    case '30d':
      return { desde: sumarDias(hoy, -29), hasta: hoy };
    case 'mes':
      return { desde: `${hoy.slice(0, 8)}01`, hasta: hoy };
    case 'mesPasado': {
      const primeroDeEsteMes = `${hoy.slice(0, 8)}01`;
      const ultimoDelPasado = sumarDias(primeroDeEsteMes, -1);
      return { desde: `${ultimoDelPasado.slice(0, 8)}01`, hasta: ultimoDelPasado };
    }
    case 'todo':
      return { desde: '', hasta: '' };
  }
}

/** Por qué un rango escrito a mano no sirve, o `null` si sirve. */
export function problemaDelRango({ desde, hasta }: RangoDeDias): string | null {
  if (desde && hasta && desde > hasta) return '«Desde» no puede ser posterior a «Hasta».';
  return null;
}

/** El rango dicho en palabras para el resumen: «10 nov – 12 nov 2026». */
export function describirRango({ desde, hasta }: RangoDeDias): string {
  const f = (dia: string, conAnio: boolean) =>
    new Intl.DateTimeFormat('es', {
      timeZone: 'UTC', day: 'numeric', month: 'short', ...(conAnio ? { year: 'numeric' } : {}),
    }).format(aFecha(dia)).replace('.', '');
  if (!desde && !hasta) return 'Todas las fechas';
  if (desde && hasta) {
    if (desde === hasta) return f(desde, true);
    const mismoAnio = desde.slice(0, 4) === hasta.slice(0, 4);
    return `${f(desde, !mismoAnio)} – ${f(hasta, true)}`;
  }
  return desde ? `Desde ${f(desde, true)}` : `Hasta ${f(hasta, true)}`;
}
