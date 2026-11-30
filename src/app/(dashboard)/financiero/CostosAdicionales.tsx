'use client';

/**
 * Pestaña «Costos adicionales» del Financiero: lo que se gasta y no pasa por Twilio ni AWS.
 *
 * Los datos los pide la página (el Resumen también los necesita para su total) y llegan
 * por props; aquí sólo se pintan y se abre el formulario. Los botones de agregar y editar
 * sólo se pintan si el rol puede, pero eso es cosmético: el servidor responde 403 a quien
 * no puede, llame como llame.
 */

import { useState } from 'react';
import { Skeleton } from '@/components/ui/skeleton';
import { formatDate } from '@/lib/utils';
import type { Costo, RespuestaDeCostos } from '@/lib/costosAdicionales';
import { AlertTriangle, Lock, Pencil, Plus } from 'lucide-react';
import DialogoDeCosto from './DialogoDeCosto';

const usd = (cents: number) =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(cents / 100);

/** `2026-11-28` → «28 nov 2026». Es un día, no un instante: se formatea sin pasar por una zona. */
function dia(d: string): string {
  const [y, m, n] = d.split('-').map(Number);
  return new Intl.DateTimeFormat('es', { timeZone: 'UTC', day: 'numeric', month: 'short', year: 'numeric' })
    .format(new Date(Date.UTC(y, m - 1, n))).replace('.', '');
}

export default function CostosAdicionales({
  datos,
  cargando,
  error,
  puedeEditar,
  periodo,
  onCambio,
  onReintentar,
}: {
  datos: RespuestaDeCostos | null;
  cargando: boolean;
  error: string | null;
  puedeEditar: boolean;
  periodo: { start: string; end: string };
  /** Tras agregar o editar: la página vuelve a pedir los costos. */
  onCambio: () => void;
  onReintentar: () => void;
}) {
  // `undefined` = cerrado, `null` = agregando uno nuevo, un costo = editándolo.
  const [abierto, setAbierto] = useState<Costo | null | undefined>(undefined);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-[15px] font-semibold text-gray-900">Costos adicionales</h2>
          <p className="text-[12.5px] text-gray-500">
            Gastos que no pasan por Twilio ni AWS · {periodo.start} → {periodo.end}
          </p>
        </div>

        {puedeEditar ? (
          <button
            onClick={() => setAbierto(null)}
            className="btn-primary flex items-center gap-1.5 print:hidden"
          >
            <Plus className="h-4 w-4" /> Agregar costo
          </button>
        ) : (
          <span className="flex items-center gap-1.5 text-[12px] text-gray-400 print:hidden">
            <Lock className="h-3.5 w-3.5" /> Sólo lectura: tu rol puede verlos, no modificarlos.
          </span>
        )}
      </div>

      {error && (
        <div className="flex items-start gap-2.5 rounded-lg border border-red-200 bg-red-50 px-4 py-3">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
          <p className="flex-1 text-[13px] text-red-800">{error}</p>
          <button onClick={onReintentar} className="shrink-0 text-[12.5px] font-medium text-red-700 hover:underline">
            Reintentar
          </button>
        </div>
      )}

      {cargando && !datos ? (
        <Skeleton className="h-48 w-full rounded-xl" />
      ) : datos && datos.costos.length === 0 ? (
        <div className="stat-card py-10 text-center">
          <p className="text-[13.5px] text-gray-600">No hay costos adicionales en este periodo.</p>
          {puedeEditar && (
            <p className="mt-1 text-[12.5px] text-gray-400">Usa «Agregar costo» para apuntar el primero.</p>
          )}
        </div>
      ) : datos ? (
        <div className={`stat-card overflow-x-auto transition-opacity ${cargando ? 'opacity-60' : ''}`}>
          <table className="w-full text-[13px]">
            <thead>
              <tr className="border-b border-gray-100 text-left text-[11.5px] uppercase tracking-wide text-gray-400">
                <th className="pb-2 pr-4 font-medium">Fecha</th>
                <th className="pb-2 pr-4 font-medium">Concepto</th>
                <th className="pb-2 pr-4 font-medium">Descripción</th>
                <th className="pb-2 pr-6 text-right font-medium">Valor</th>
                <th className="pb-2 font-medium">Registrado por</th>
                {puedeEditar && <th className="pb-2 print:hidden"><span className="sr-only">Editar</span></th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {datos.costos.map((c) => (
                <tr key={c.id} className="table-row-hover align-top">
                  <td className="whitespace-nowrap py-2.5 pr-4 text-gray-600">{dia(c.incurredOn)}</td>
                  <td className="py-2.5 pr-4 font-medium text-gray-900">{c.concept}</td>
                  <td className="max-w-[22rem] py-2.5 pr-4 text-gray-500">{c.description || <span className="text-gray-300">—</span>}</td>
                  <td className="whitespace-nowrap py-2.5 pr-6 text-right font-medium tabular-nums text-gray-900">{usd(c.amountCents)}</td>
                  <td className="py-2.5 text-[12px] text-gray-500">
                    {c.createdBy}
                    {c.updatedAt && (
                      <span className="block text-[11px] text-gray-400" title={c.updatedAt}>
                        editado por {c.updatedBy ?? '—'} · {formatDate(c.updatedAt)}
                      </span>
                    )}
                  </td>
                  {puedeEditar && (
                    <td className="py-2.5 text-right print:hidden">
                      <button
                        onClick={() => setAbierto(c)}
                        aria-label={`Editar ${c.concept}`}
                        className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-700"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr className="border-t border-gray-200">
                <td colSpan={3} className="pt-3 text-[12.5px] text-gray-500">
                  {datos.total} costo{datos.total === 1 ? '' : 's'} en el periodo
                  {datos.truncado && ` · se muestran los ${datos.costos.length} más recientes; el total es el de todos`}
                </td>
                <td className="pt-3 pr-6 text-right text-[14px] font-semibold tabular-nums text-gray-900">{usd(datos.totalCents)}</td>
                <td colSpan={puedeEditar ? 2 : 1} />
              </tr>
            </tfoot>
          </table>
        </div>
      ) : null}

      {abierto !== undefined && (
        <DialogoDeCosto
          costo={abierto}
          conceptos={datos?.conceptos ?? []}
          onClose={() => setAbierto(undefined)}
          onGuardado={onCambio}
        />
      )}
    </div>
  );
}
