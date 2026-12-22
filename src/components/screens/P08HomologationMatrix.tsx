import React, { useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import { useAppStore } from '../../store/useAppStore';
import type { CategoriaMs } from '../../types/domain';
import { exportToCSV, normalizeText } from '../../utils/formatters';
import {
  InlineCallout,
  Modal,
  PageHeader,
  PrimaryButton,
  StatusLabel,
} from '../ui/Primitives';

export function P08HomologationMatrix() {
  const { state, activeRole, getEfectorName, updateMsHomologacion, resolveAlert } = useAppStore();

  const [faseFilter, setFaseFilter] = useState<'todas' | '1' | '2'>('todas');
  const [catFilter, setCatFilter] = useState<'Todas' | CategoriaMs>(
    state.matrixFilter?.categoria || 'Todas'
  );
  const [soloPendientes, setSoloPendientes] = useState(Boolean(state.matrixFilter?.soloPendientes));
  const [query, setQuery] = useState('');
  const [editing, setEditing] = useState<{
    msId: string;
    msNombre: string;
    efectorId: string;
    estado: 'Homologado' | 'No realiza' | 'Pendiente';
    codigoLocal: string;
    descripcionLocal: string;
    informe: 'PACS' | 'HIS' | 'Informe externo' | '—';
    turnos: 'Web' | 'Telefónico' | 'Presencial' | '—';
  } | null>(null);

  const visibleEfectores = state.efectores.slice(0, 5);
  const canEditEfector = (efId: string) =>
    activeRole.canEditMasters || activeRole.efectorId === efId;

  const bajaItem = useMemo(() => {
    for (const ms of state.medicalServices) {
      for (const op of ms.operativaPorEfector) {
        if (op.bajaEnHis) return { ms, op };
      }
    }
    return null;
  }, [state.medicalServices]);

  const rows = useMemo(() => {
    const q = normalizeText(query);
    return state.medicalServices.filter((ms) => {
      if (faseFilter !== 'todas' && String(ms.fase) !== faseFilter) return false;
      if (catFilter !== 'Todas' && ms.categoria !== catFilter) return false;
      if (q && !normalizeText(`${ms.codigo} ${ms.nombre} ${ms.categoria}`).includes(q)) return false;
      if (soloPendientes) {
        const targetEf = state.matrixFilter?.efectorId || activeRole.efectorId;
        if (targetEf) {
          return ms.operativaPorEfector.find((o) => o.efectorId === targetEf)?.estadoHomologacion === 'Pendiente';
        }
        return ms.operativaPorEfector.some((o) => o.estadoHomologacion === 'Pendiente');
      }
      return true;
    });
  }, [state.medicalServices, faseFilter, catFilter, query, soloPendientes, state.matrixFilter?.efectorId, activeRole.efectorId]);

  const handleExport = () => {
    exportToCSV(
      'matriz_homologaciones_ms.csv',
      ['Código', 'Categoría', 'Descripción', ...visibleEfectores.map((e) => e.nombre)],
      rows.map((ms) => [
        ms.codigo,
        ms.categoria,
        ms.nombre,
        ...visibleEfectores.map((ef) => {
          const op = ms.operativaPorEfector.find((o) => o.efectorId === ef.id);
          return op?.estadoHomologacion === 'Homologado' ? op.codigoLocal || 'Homologado' : op?.estadoHomologacion || '—';
        }),
      ])
    );
  };

  return (
    <div>
      <PageHeader
        title="Matriz de homologaciones (Medical Services)"
        subtitle="Maestro en filas y efectores en columnas. Cada usuario edita únicamente su columna y consulta las demás."
        actions={
          <PrimaryButton variant="secondary" onClick={handleExport}>
            <Download className="w-3.5 h-3.5" />
            CSV
          </PrimaryButton>
        }
      />

      {/* Alert for RX-0442 discontinued in HIS (CU-02) */}
      {bajaItem && (
        <div className="mb-4">
          <InlineCallout
            tone="error"
            title="Alerta crítica de baja en HIS:"
            action={
              canEditEfector(bajaItem.op.efectorId) ? (
                <PrimaryButton
                  variant="secondary"
                  className="py-1.5 px-3 text-[12px]"
                  onClick={() => {
                    updateMsHomologacion(
                      bajaItem.ms.id,
                      bajaItem.op.efectorId,
                      {
                        codigoLocal: 'RX-0442-N',
                        descripcionLocal: 'RX TORAX FRENTE DIGITAL',
                        bajaEnHis: false,
                      },
                      'Alerta de baja resuelta: RX-0442 reemplazado por RX-0442-N.'
                    );
                    resolveAlert('al-1');
                  }}
                >
                  Reemplazar por RX-0442-N
                </PrimaryButton>
              ) : (
                <span className="text-[12px] font-medium">
                  Cambiá a rol C. Médico Sur o Responsable GO para resolver.
                </span>
              )
            }
          >
            {getEfectorName(bajaItem.op.efectorId)} dio de baja el código <strong className="font-mono">{bajaItem.op.codigoLocal}</strong>, homologado con «{bajaItem.ms.nombre}».
          </InlineCallout>
        </div>
      )}

      {/* Filter toolbar */}
      <div className="flex flex-wrap items-center gap-2.5 mb-4">
        <select
          value={faseFilter}
          onChange={(e) => setFaseFilter(e.target.value as typeof faseFilter)}
          className="text-[13px] bg-white border border-[#cbd5da] rounded-md px-3 py-1.5 cursor-pointer"
        >
          <option value="todas">Todas las fases</option>
          <option value="1">Fase 1</option>
          <option value="2">Fase 2</option>
        </select>
        <select
          value={catFilter}
          onChange={(e) => setCatFilter(e.target.value as typeof catFilter)}
          className="text-[13px] bg-white border border-[#cbd5da] rounded-md px-3 py-1.5 cursor-pointer"
        >
          <option value="Todas">Todas las categorías</option>
          <option value="Radiografías">Radiografías</option>
          <option value="Ecografías">Ecografías</option>
          <option value="Tomografías">Tomografías</option>
          <option value="Resonancias">Resonancias</option>
          <option value="Cardiología">Cardiología</option>
        </select>
        <label className="inline-flex items-center gap-2 text-[12.5px] text-[#3a4f59] px-2 cursor-pointer">
          <input
            type="checkbox"
            checked={soloPendientes}
            onChange={(e) => setSoloPendientes(e.target.checked)}
            className="accent-[#0b6e75]"
          />
          Solo pendientes
        </label>
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Buscar código o descripción..."
          className="flex-1 min-w-[200px] text-[13px] bg-white border border-[#cbd5da] rounded-md px-3 py-1.5"
        />
        <span className="text-[12px] text-[#5e737d] tabular-nums">{rows.length} prácticas</span>
      </div>

      {/* Matrix */}
      <div className="bg-white rounded-lg border border-[#dce3e6] overflow-hidden mb-4">
        <div className="overflow-x-auto matrix-scroll">
          <table className="w-full text-left border-collapse min-w-[920px]">
            <thead>
              <tr className="border-b border-[#e4eaed] bg-[#f8fafb] text-[11.5px] font-semibold text-[#566b75]">
                <th className="py-2.5 px-3 sticky left-0 bg-[#f8fafb] z-10">Código</th>
                <th className="py-2.5 px-3">Categoría</th>
                <th className="py-2.5 px-3 border-r border-[#edf1f3]">Descripción del maestro</th>
                {visibleEfectores.map((ef) => (
                  <th key={ef.id} className="py-2.5 px-3 whitespace-nowrap">
                    {ef.nombreCorto}
                    {canEditEfector(ef.id) && (
                      <span className="ml-1 text-[10px] text-[#0b6e75] font-normal">✎</span>
                    )}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#edf1f3] text-[12.5px]">
              {rows.map((ms) => (
                <tr key={ms.id} className="hover:bg-[#fafcfc]">
                  <td className="py-2.5 px-3 font-mono text-[11.5px] font-semibold text-[#992222] sticky left-0 bg-white z-10">
                    {ms.codigo}
                  </td>
                  <td className="py-2.5 px-3 whitespace-nowrap">
                    <StatusLabel tone="blue">{ms.categoria}</StatusLabel>
                  </td>
                  <td className="py-2.5 px-3 font-medium text-[#0e2a34] border-r border-[#edf1f3] max-w-[260px]">
                    {ms.nombre}
                  </td>
                  {visibleEfectores.map((ef) => {
                    const op = ms.operativaPorEfector.find((o) => o.efectorId === ef.id);
                    const editable = canEditEfector(ef.id);
                    return (
                      <td
                        key={ef.id}
                        className={`py-2 px-3 border-l border-[#f2f5f7] ${
                          editable ? 'hover:bg-[#eaf4f4]/60 cursor-pointer' : ''
                        }`}
                        onClick={() => {
                          if (!editable || !op) return;
                          setEditing({
                            msId: ms.id,
                            msNombre: ms.nombre,
                            efectorId: ef.id,
                            estado: op.estadoHomologacion,
                            codigoLocal: op.codigoLocal || '',
                            descripcionLocal: op.descripcionLocal || '',
                            informe: op.informe,
                            turnos: op.turnos,
                          });
                        }}
                      >
                        {!op || op.estadoHomologacion === 'Pendiente' ? (
                          <span className="text-[#8d9fa7] font-mono">—</span>
                        ) : op.estadoHomologacion === 'No realiza' ? (
                          <span className="text-[#788c95]">No realiza</span>
                        ) : (
                          <div>
                            <div className={`font-mono text-[11.5px] font-semibold ${op.bajaEnHis ? 'text-[#a12626]' : 'text-[#15693d]'}`}>
                              {op.codigoLocal}
                              {op.bajaEnHis && ' (Baja)'}
                            </div>
                            <div className="text-[11px] text-[#60757f] truncate max-w-[130px]">
                              {op.descripcionLocal}
                            </div>
                          </div>
                        )}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <InlineCallout tone="info" title="Cómo leerla:">
        Código en verde, homologada. «No realiza», la institución no hace la práctica. «—», pendiente de decisión. Un clic en una celda de tu columna abre la edición; las demás columnas son de consulta.
      </InlineCallout>

      {/* Edit Cell Modal */}
      <Modal
        open={Boolean(editing)}
        onClose={() => setEditing(null)}
        title={`Editar homologación · ${editing ? getEfectorName(editing.efectorId) : ''}`}
        subtitle={editing?.msNombre}
        maxWidth="max-w-lg"
        footer={
          <>
            <PrimaryButton variant="secondary" onClick={() => setEditing(null)}>Cancelar</PrimaryButton>
            <PrimaryButton
              onClick={() => {
                if (editing) {
                  updateMsHomologacion(editing.msId, editing.efectorId, {
                    estadoHomologacion: editing.estado,
                    codigoLocal: editing.estado === 'Homologado' ? editing.codigoLocal.trim() : undefined,
                    descripcionLocal: editing.estado === 'Homologado' ? editing.descripcionLocal.trim() : undefined,
                    informe: editing.informe,
                    turnos: editing.turnos,
                  });
                }
                setEditing(null);
              }}
            >
              Guardar
            </PrimaryButton>
          </>
        }
      >
        {editing && (
          <div className="space-y-3.5 text-[13px]">
            <label className="block">
              <span className="text-[12px] font-medium text-[#4c616b]">Estado</span>
              <select
                value={editing.estado}
                onChange={(e) => setEditing({ ...editing, estado: e.target.value as typeof editing.estado })}
                className="mt-1 w-full border border-[#cbd5da] rounded-md px-3 py-2 bg-white"
              >
                <option value="Homologado">Homologado</option>
                <option value="No realiza">No realiza</option>
                <option value="Pendiente">Pendiente</option>
              </select>
            </label>
            {editing.estado === 'Homologado' && (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className="block">
                    <span className="text-[12px] font-medium text-[#4c616b]">Código local en HIS</span>
                    <input
                      type="text"
                      value={editing.codigoLocal}
                      onChange={(e) => setEditing({ ...editing, codigoLocal: e.target.value })}
                      className="mt-1 w-full border border-[#cbd5da] rounded-md px-3 py-2 font-mono"
                    />
                  </label>
                  <label className="block">
                    <span className="text-[12px] font-medium text-[#4c616b]">Descripción local</span>
                    <input
                      type="text"
                      value={editing.descripcionLocal}
                      onChange={(e) => setEditing({ ...editing, descripcionLocal: e.target.value })}
                      className="mt-1 w-full border border-[#cbd5da] rounded-md px-3 py-2"
                    />
                  </label>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <label className="block">
                    <span className="text-[12px] font-medium text-[#4c616b]">Vía de informe</span>
                    <select
                      value={editing.informe}
                      onChange={(e) => setEditing({ ...editing, informe: e.target.value as typeof editing.informe })}
                      className="mt-1 w-full border border-[#cbd5da] rounded-md px-3 py-2 bg-white"
                    >
                      <option value="PACS">PACS</option>
                      <option value="HIS">HIS</option>
                      <option value="Informe externo">Informe externo</option>
                    </select>
                  </label>
                  <label className="block">
                    <span className="text-[12px] font-medium text-[#4c616b]">Canal de turnos</span>
                    <select
                      value={editing.turnos}
                      onChange={(e) => setEditing({ ...editing, turnos: e.target.value as typeof editing.turnos })}
                      className="mt-1 w-full border border-[#cbd5da] rounded-md px-3 py-2 bg-white"
                    >
                      <option value="Web">Web</option>
                      <option value="Telefónico">Telefónico</option>
                      <option value="Presencial">Presencial</option>
                    </select>
                  </label>
                </div>
              </>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
