import React, { useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import { useAppStore } from '../../store/useAppStore';
import { exportToCSV } from '../../utils/formatters';
import {
  InlineCallout,
  MetricTile,
  Modal,
  PageHeader,
  PrimaryButton,
  StatusLabel,
} from '../ui/Primitives';

export function P04NomencladorDiff() {
  const {
    state,
    activeRole,
    resolveNomencladorDiff,
    approveNomencladorVersion,
    returnNomencladorVersion,
  } = useAppStore();

  const [changeFilter, setChangeFilter] = useState<'todos' | 'Unidades' | 'Alta' | 'Baja' | 'Descripción'>('todos');
  const [onlyLinkedMs, setOnlyLinkedMs] = useState(false);
  const [resolveModalDiff, setResolveModalDiff] = useState<string | null>(null);
  const [resolutionText, setResolutionText] = useState('Se reemplaza por B-1210 en el Medical Service afectado desde 01/05/2027.');
  const [returnModalOpen, setReturnModalOpen] = useState(false);
  const [returnNote, setReturnNote] = useState('');

  const nom = state.nomencladores.find((n) => n.id === 'nom-bio') || state.nomencladores[0];
  const pendingNotices = nom.diferencias.filter((d) => d.aviso && !d.resuelto);

  const filteredDiffs = useMemo(() => {
    return nom.diferencias.filter((d) => {
      if (changeFilter !== 'todos' && d.cambio !== changeFilter) return false;
      if (onlyLinkedMs && !d.impactoMs) return false;
      return true;
    });
  }, [nom.diferencias, changeFilter, onlyLinkedMs]);

  const handleExport = () => {
    exportToCSV(
      'comparacion_nomenclador_bioquimico_2027.csv',
      ['Código', 'Práctica', '2024', '2027', 'Cambio', 'Impacto', 'Estado'],
      filteredDiffs.map((d) => [
        d.codigo,
        d.practica,
        d.valor2024 || '—',
        d.valor2027 || '—',
        d.variacionPct ? `${d.cambio} ${d.variacionPct}` : d.cambio,
        d.impactoTexto,
        d.aviso && !d.resuelto ? 'Aviso pendiente' : 'OK',
      ])
    );
  };

  const canApprove = activeRole.canApproveConvenios || activeRole.canValidateGo;

  return (
    <div>
      <PageHeader
        title={`${nom.nombre} · ${nom.edicionActual}`}
        subtitle={`Comparación contra ${nom.edicionComparada || 'edición anterior'}. Fuente oficial: ${nom.fuenteAdjunta}`}
        actions={
          <StatusLabel tone={nom.estado === 'Vigente' ? 'green' : 'amber'}>
            {nom.estado}
          </StatusLabel>
        }
      />

      {/* 5-step process bar (P-04) */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 mb-5">
        {[
          '1. Fuente oficial',
          '2. Carga y controles',
          '3. Diferencias',
          '4. Aprobación y vigencia',
          '5. Convenios alcanzados',
        ].map((step, idx) => {
          const isCurrent = nom.estado === 'Vigente' ? idx === 4 : idx === 2;
          const isDone = nom.estado === 'Vigente' ? idx < 4 : idx < 2;
          return (
            <div
              key={step}
              className={`rounded-md border px-3 py-2 text-[12px] font-medium ${
                isCurrent
                  ? 'border-[#0b6e75] bg-[#eaf4f4] text-[#0b5c63] font-semibold'
                  : isDone
                  ? 'border-[#c4e3d0] bg-[#f1faf4] text-[#17623a]'
                  : 'border-[#dce3e6] bg-white text-[#677b85]'
              }`}
            >
              {step}
            </div>
          );
        })}
      </div>

      {/* 5 metric tiles */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 mb-5">
        <MetricTile value={nom.resumenCambios?.altas ?? 0} label="Altas" onClick={() => setChangeFilter('Alta')} active={changeFilter === 'Alta'} />
        <MetricTile value={nom.resumenCambios?.bajas ?? 0} label="Bajas" onClick={() => setChangeFilter('Baja')} active={changeFilter === 'Baja'} />
        <MetricTile value={nom.resumenCambios?.cambianUnidades ?? 0} label="Cambian unidades" onClick={() => setChangeFilter('Unidades')} active={changeFilter === 'Unidades'} />
        <MetricTile value={nom.resumenCambios?.cambianDescripcion ?? 0} label="Cambian descripción" onClick={() => setChangeFilter('Descripción')} active={changeFilter === 'Descripción'} />
        <MetricTile value={nom.resumenCambios?.bloqueantes ?? 0} label="Controles bloqueantes" />
      </div>

      {/* Filters toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
        <div className="flex flex-wrap items-center gap-3">
          <select
            value={changeFilter}
            onChange={(e) => setChangeFilter(e.target.value as typeof changeFilter)}
            className="text-[12.5px] bg-white border border-[#cbd5da] rounded-md px-3 py-1.5 cursor-pointer"
          >
            <option value="todos">Tipo de cambio: todos</option>
            <option value="Unidades">Unidades</option>
            <option value="Alta">Alta</option>
            <option value="Baja">Baja</option>
            <option value="Descripción">Descripción</option>
          </select>
          <label className="inline-flex items-center gap-2 text-[12.5px] text-[#3a4f59] cursor-pointer">
            <input
              type="checkbox"
              checked={onlyLinkedMs}
              onChange={(e) => setOnlyLinkedMs(e.target.checked)}
              className="rounded border-[#cbd5da] accent-[#0b6e75]"
            />
            Con Medical Service vinculado
          </label>
        </div>
        <PrimaryButton variant="secondary" className="py-1.5 px-3 text-[12.5px]" onClick={handleExport}>
          <Download className="w-3.5 h-3.5" />
          Exportar informe
        </PrimaryButton>
      </div>

      {/* Diff table */}
      <div className="bg-white rounded-lg border border-[#dce3e6] overflow-hidden mb-5">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#e4eaed] bg-[#f8fafb] text-[11.5px] font-semibold text-[#566b75]">
                <th className="py-2.5 px-4">Código</th>
                <th className="py-2.5 px-4">Práctica</th>
                <th className="py-2.5 px-4 text-right whitespace-nowrap">2024</th>
                <th className="py-2.5 px-4 text-right whitespace-nowrap">2027</th>
                <th className="py-2.5 px-4">Cambio</th>
                <th className="py-2.5 px-4">Impacto</th>
                <th className="py-2.5 px-4 text-right">Aviso</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#edf1f3] text-[13px]">
              {filteredDiffs.map((d) => (
                <tr key={d.id} className="hover:bg-[#f7fafb]">
                  <td className="py-2.5 px-4 font-mono text-[12px] font-medium text-[#0e2a34] whitespace-nowrap">
                    {d.codigo}
                  </td>
                  <td className="py-2.5 px-4 text-[#0e2a34]">
                    {d.practica}
                    {d.resolucion && (
                      <div className="text-[11.5px] text-[#17623a] mt-0.5">
                        Resuelto: {d.resolucion}
                      </div>
                    )}
                  </td>
                  <td className="py-2.5 px-4 text-right font-mono text-[12px] text-[#5c707a] tabular-nums whitespace-nowrap">
                    {d.valor2024 || '—'}
                  </td>
                  <td className="py-2.5 px-4 text-right font-mono text-[12px] text-[#0e2a34] tabular-nums whitespace-nowrap">
                    {d.valor2027 || '—'}
                  </td>
                  <td className="py-2.5 px-4 whitespace-nowrap">
                    <StatusLabel
                      tone={
                        d.cambio === 'Alta'
                          ? 'green'
                          : d.cambio === 'Baja'
                          ? 'red'
                          : d.cambio === 'Unidades'
                          ? 'amber'
                          : 'slate'
                      }
                    >
                      {d.cambio}
                      {d.variacionPct ? ` ${d.variacionPct}` : ''}
                    </StatusLabel>
                  </td>
                  <td className="py-2.5 px-4 text-[#4c616b] whitespace-nowrap">{d.impactoTexto}</td>
                  <td className="py-2.5 px-4 text-right whitespace-nowrap">
                    {d.aviso && !d.resuelto ? (
                      <PrimaryButton
                        variant="secondary"
                        className="py-1 px-2.5 text-[11.5px]"
                        onClick={() => {
                          setResolveModalDiff(d.id);
                          setResolutionText(
                            d.codigo === 'B-0318'
                              ? 'Reemplazo asignado en el Medical Service afectado.'
                              : 'Descripción confirmada para sincronización a los 7 HIS.'
                          );
                        }}
                      >
                        Resolver
                      </PrimaryButton>
                    ) : (
                      <span className="text-[12px] text-[#17623a] font-medium">OK</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Warning banner matching P-04 */}
      {nom.estado !== 'Vigente' && pendingNotices.length > 0 && (
        <div className="mb-4">
          <InlineCallout tone="warning" title={`${pendingNotices.length} ${pendingNotices.length === 1 ? 'aviso sin resolver.' : 'avisos sin resolver.'}`}>
            {pendingNotices[0].aviso}
          </InlineCallout>
        </div>
      )}

      {nom.estado === 'Vigente' && (
        <div className="mb-4">
          <InlineCallout tone="success" title="Edición 2027 aprobada.">
            Coexiste con la Edición 2024: cada convenio y el simulador indican qué edición utilizaron.
          </InlineCallout>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-end gap-2.5">
        {nom.estado !== 'Vigente' && (
          <>
            <PrimaryButton variant="secondary" onClick={() => setReturnModalOpen(true)}>
              Devolver con observaciones
            </PrimaryButton>
            <PrimaryButton
              disabled={pendingNotices.length > 0 || !canApprove}
              onClick={() => approveNomencladorVersion(nom.id)}
            >
              Aprobar versión
            </PrimaryButton>
          </>
        )}
      </div>
      {nom.estado !== 'Vigente' && !canApprove && (
        <p className="text-right text-[12px] text-[#6d8089] mt-1.5">
          Cambiá el rol a Responsable de Convenios o Gerencia GO para habilitar la aprobación.
        </p>
      )}

      {/* Resolve notice modal */}
      <Modal
        open={Boolean(resolveModalDiff)}
        onClose={() => setResolveModalDiff(null)}
        title="Resolver aviso de diferencia"
        subtitle="La decisión queda registrada con usuario, fecha y valor anterior/nuevo."
        footer={
          <>
            <PrimaryButton variant="secondary" onClick={() => setResolveModalDiff(null)}>Cancelar</PrimaryButton>
            <PrimaryButton
              onClick={() => {
                if (resolveModalDiff) resolveNomencladorDiff(nom.id, resolveModalDiff, resolutionText);
                setResolveModalDiff(null);
              }}
            >
              Guardar resolución
            </PrimaryButton>
          </>
        }
      >
        <label className="block text-[13px]">
          <span className="text-[12px] font-medium text-[#4c616b]">Acción o reemplazo documentado</span>
          <textarea
            rows={3}
            value={resolutionText}
            onChange={(e) => setResolutionText(e.target.value)}
            className="mt-1.5 w-full border border-[#cbd5da] rounded-md px-3 py-2 text-[13px]"
          />
        </label>
      </Modal>

      <Modal
        open={returnModalOpen}
        onClose={() => setReturnModalOpen(false)}
        title="Devolver versión con observaciones"
        footer={
          <>
            <PrimaryButton variant="secondary" onClick={() => setReturnModalOpen(false)}>Cancelar</PrimaryButton>
            <PrimaryButton
              onClick={() => {
                returnNomencladorVersion(nom.id, returnNote);
                setReturnModalOpen(false);
                setReturnNote('');
              }}
            >
              Enviar observaciones
            </PrimaryButton>
          </>
        }
      >
        <textarea
          rows={3}
          placeholder="Describí qué diferencias deben revisarse antes de aprobar..."
          value={returnNote}
          onChange={(e) => setReturnNote(e.target.value)}
          className="w-full border border-[#cbd5da] rounded-md px-3 py-2 text-[13px]"
        />
      </Modal>
    </div>
  );
}
