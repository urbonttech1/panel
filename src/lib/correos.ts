/**
 * Los correos adicionales que reciben copia del aviso de pago.
 *
 * Misma regla que `normalizarCopias` en la API, que es la que manda: aquí se
 * valida para avisar al momento y no esperar a la respuesta del servidor.
 */

export const MAX_COPIAS = 3;

/** Lo bastante estricta para atrapar un error de tecleo; no pretende ser RFC 5322. */
const CORREO = /^[^\s@<>"',;]+@[^\s@<>"',;]+\.[^\s@<>"',;]{2,}$/;

export type ResultadoDeCorreo = { ok: true; correo: string } | { ok: false; error: string };

/**
 * Comprueba un correo escrito a mano contra los que ya hay.
 *
 * `delCobrador` es el correo al que ya le llega el aviso: repetirlo como copia
 * mandaría dos correos iguales a la misma persona.
 */
export function validarCopia(
  valor: string,
  yaAgregados: string[],
  delCobrador?: string | null,
): ResultadoDeCorreo {
  const correo = valor.trim().toLowerCase();
  if (!CORREO.test(correo) || correo.length > 254) {
    return { ok: false, error: 'Escribe un correo válido, por ejemplo nombre@dominio.com.' };
  }
  if (delCobrador && correo === delCobrador.trim().toLowerCase()) {
    return { ok: false, error: 'Ese es el correo al que ya le llega el aviso.' };
  }
  if (yaAgregados.includes(correo)) {
    return { ok: false, error: 'Ese correo ya está en la lista.' };
  }
  if (yaAgregados.length >= MAX_COPIAS) {
    return { ok: false, error: `Como máximo ${MAX_COPIAS} correos adicionales.` };
  }
  return { ok: true, correo };
}
