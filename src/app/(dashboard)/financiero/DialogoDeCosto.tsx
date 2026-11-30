'use client';

/**
 * Agregar o editar un costo adicional.
 *
 * Mismo patrón que el modal de pagos: Escape cierra, pero el fondo NO (hay datos
 * escritos y un clic de más no debería tirarlos), y un error del servidor sale
 * dentro, sin cerrar ni borrar lo escrito.
 *
 * La validación de aquí avisa al instante; la que manda es la del servidor.
 */

import { useEffect, useId, useState } from 'react';
import { adminFetch } from '@/lib/api';
import { todayInBogota } from '@/lib/financiero-date-range';
import {
  borradorDeCosto, borradorVacio, cuerpoDelBorrador, validarBorrador, CONCEPTO_MAX, DESCRIPCION_MAX, FECHA_MINIMA,
  type BorradorDeCosto, type Costo, type ErroresDelBorrador,
} from '@/lib/costosAdicionales';
import { AlertTriangle, Loader2, X } from 'lucide-react';

export default function DialogoDeCosto({
  costo,
  conceptos,
  onClose,
  onGuardado,
}: {
  /** El costo que se edita; sin él, se agrega uno nuevo. */
  costo: Costo | null;
  /** Los conceptos ya usados, para sugerirlos al escribir. */
  conceptos: string[];
  onClose: () => void;
  /** Se llama tras guardar, para que la pantalla vuelva a pedir los costos. */
  onGuardado: () => void;
}) {
  const hoy = todayInBogota();
  const editando = costo !== null;
  const [borrador, setBorrador] = useState<BorradorDeCosto>(() => (costo ? borradorDeCosto(costo) : borradorVacio(hoy)));
  // Los errores de campo no se enseñan hasta que se intenta guardar: un formulario
  // recién abierto no debería nacer en rojo.
  const [intentado, setIntentado] = useState(false);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const idLista = useId();

  const errores: ErroresDelBorrador = validarBorrador(borrador, hoy);
  const verError = (campo: keyof BorradorDeCosto) => (intentado ? errores[campo] : undefined);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape' && !guardando) onClose(); };
    window.addEventListener('keydown', onKey);
    const anterior = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = anterior;
    };
  }, [guardando, onClose]);

  const cambiar = <K extends keyof BorradorDeCosto>(campo: K, valor: BorradorDeCosto[K]) =>
    setBorrador((b) => ({ ...b, [campo]: valor }));

  async function guardar(e: React.FormEvent) {
    e.preventDefault();
    setIntentado(true);
    if (Object.keys(errores).length > 0) return;

    setGuardando(true);
    setError(null);
    try {
      await adminFetch(editando ? `/financial/extra-costs/${costo.id}` : '/financial/extra-costs', {
        method: editando ? 'PATCH' : 'POST',
        body: JSON.stringify(cuerpoDelBorrador(borrador)),
      });
      onGuardado();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo guardar el costo.');
      setGuardando(false);
    }
  }

  const clase = (campo: keyof BorradorDeCosto) =>
    `mt-1 block w-full rounded-lg border bg-white px-3 py-2 text-[13px] text-gray-900 ${
      verError(campo) ? 'border-red-300' : 'border-gray-200'
    }`;

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/40 p-4 backdrop-blur-[1px] print:hidden">
      <form
        role="dialog"
        aria-modal="true"
        aria-labelledby="dialogo-costo-titulo"
        onSubmit={guardar}
        noValidate
        className="flex max-h-[92vh] w-[30rem] max-w-full flex-col overflow-hidden rounded-2xl bg-white shadow-xl"
      >
        <div className="flex items-center gap-3 border-b border-gray-100 px-6 py-4">
          <h2 id="dialogo-costo-titulo" className="grow text-[15px] font-semibold text-gray-900">
            {editando ? 'Editar costo' : 'Agregar costo'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            disabled={guardando}
            aria-label="Cerrar"
            className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-600 disabled:opacity-40"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4 overflow-y-auto px-6 py-5">
          <label className="block text-[12px] font-medium text-gray-600">
            Concepto
            <input
              value={borrador.concept}
              onChange={(e) => cambiar('concept', e.target.value)}
              list={idLista}
              maxLength={CONCEPTO_MAX}
              placeholder="Ej. Licencias de software"
              autoFocus
              aria-invalid={!!verError('concept')}
              className={clase('concept')}
            />
            {/* Los conceptos ya usados, para no escribir «Licencias» de tres maneras. */}
            <datalist id={idLista}>
              {conceptos.map((c) => <option key={c} value={c} />)}
            </datalist>
            {verError('concept') && <span className="mt-1 block text-[12px] font-normal text-red-600">{errores.concept}</span>}
          </label>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <label className="block text-[12px] font-medium text-gray-600">
              Valor (USD)
              <div className="relative">
                <span className="pointer-events-none absolute left-3 top-1/2 mt-0.5 -translate-y-1/2 text-[13px] text-gray-400">$</span>
                <input
                  value={borrador.amount}
                  onChange={(e) => cambiar('amount', e.target.value)}
                  inputMode="decimal"
                  placeholder="0.00"
                  aria-invalid={!!verError('amount')}
                  className={`${clase('amount')} pl-6 tabular-nums`}
                />
              </div>
              {verError('amount') && <span className="mt-1 block text-[12px] font-normal text-red-600">{errores.amount}</span>}
            </label>

            <label className="block text-[12px] font-medium text-gray-600">
              Fecha del costo
              <input
                type="date"
                value={borrador.incurredOn}
                min={FECHA_MINIMA}
                max={hoy}
                onChange={(e) => cambiar('incurredOn', e.target.value)}
                aria-invalid={!!verError('incurredOn')}
                className={clase('incurredOn')}
              />
              {verError('incurredOn') && <span className="mt-1 block text-[12px] font-normal text-red-600">{errores.incurredOn}</span>}
            </label>
          </div>

          <label className="block text-[12px] font-medium text-gray-600">
            Descripción <span className="font-normal text-gray-400">(opcional)</span>
            <textarea
              value={borrador.description}
              onChange={(e) => cambiar('description', e.target.value)}
              rows={3}
              maxLength={DESCRIPCION_MAX}
              placeholder="Qué es, quién lo factura, a qué periodo corresponde…"
              aria-invalid={!!verError('description')}
              className={`${clase('description')} resize-none`}
            />
            <span className="mt-1 flex justify-between text-[11px] font-normal text-gray-400">
              <span>{verError('description') ? <span className="text-red-600">{errores.description}</span> : ''}</span>
              <span className="tabular-nums">{borrador.description.length}/{DESCRIPCION_MAX}</span>
            </span>
          </label>

          {error && (
            <div role="alert" className="flex items-start gap-2 rounded-lg border border-red-100 bg-red-50 px-3 py-2.5 text-[13px] text-red-700">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}
        </div>

        <div className="flex items-center justify-between gap-3 border-t border-gray-100 bg-gray-50/60 px-6 py-4">
          <span className="text-[11px] text-gray-400">
            {editando ? 'Quién lo edita y qué cambió queda registrado.' : 'Queda registrado quién lo apuntó.'}
          </span>
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              disabled={guardando}
              className="rounded-lg border border-gray-200 bg-white px-4 py-2 text-[13px] font-medium text-gray-700 hover:bg-gray-50 disabled:opacity-50"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={guardando}
              className="flex items-center gap-1.5 rounded-lg bg-(--brand) px-4 py-2 text-[13px] font-medium text-white disabled:opacity-60"
            >
              {guardando && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              {editando ? 'Guardar cambios' : 'Agregar costo'}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
