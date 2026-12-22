import React, { useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import { useAppStore } from '../../store/useAppStore';
import { exportToCSV, normalizeText } from '../../utils/formatters';
import {
  InlineCallout,
  MetricTile,
  Modal,
  PageHeader,
  PrimaryButton,
  StatusLabel,
} from '../ui/Primitives';

export function P03FinanciadorMatrix() {
  const {
    state,
    activeRole,
    getEfectorName,
    updateFinanciadorEfector,
    bulkLinkFinanciadoresByCuit,
    navigate,
  } = useAppStore();

  const [focusEfectorId, setFocusEfectorId] = useState(activeRole.efectorId || 'ef-norte');
  const [situacionFilter, setSituacionFilter] = useState<'todas' | 'falta_codigo' | 'con_sugerencia' | 'diferencias'>('todas');
  const [query, setQuery] = useState('');
  const [bulkModalOpen, setBulkModalOpen] = useState(false);
  const [selectedBulkIds, setSelectedBulkIds] = useState<string[]>([]);
  const [editingCell, setEditingCell] = useState<{ finId: string; efId: string; code: string } | null>(null);

  const visibleEfectores = state.efectores.slice(0, 5);

  const focusMetrics = useMemo(() => {
    let activos = 0;
    let conCodigo = 0;
    let faltan = 0;
    let conSugerencia = 0;
    let diferencias = 0;
    state.financiadores.forEach((f) => {
      const cell = f.estadosPorEfector.find((e) => e.efectorId === focusEfectorId);
      if (!cell) return;
      if (cell.estado === 'Activo' || cell.estado === 'Activo por derivación') {
        activos++;
        if (cell.codigoHis) conCodigo++;
        else faltan++;
        if (!cell.codigoHis && cell.sugerenciaCuit) conSugerencia++;
      }
      if (cell.hisEstado === 'No figura en HIS' && cell.codigoHis) {
        diferencias++;
      }
    });
    const pct = activos ? Math.round((conCodigo / activos) * 1000) / 10 : 100;
    return { activos, conCodigo, faltan, conSugerencia, diferencias, pct };
  }, [state.financiadores, focusEfectorId]);

  const candidatesForCuit = useMemo(
    () =>
      state.financiadores.filter((f) => {
        const cell = f.estadosPorEfector.find((e) => e.efectorId === focusEfectorId);
        return cell && !cell.codigoHis && Boolean(cell.sugerenciaCuit);
      }),
    [state.financiadores, focusEfectorId]
  );

  const rows = useMemo(() => {
    const q = normalizeText(query);
    return state.financiadores.filter((f) => {
      if (q && !normalizeText(`${f.denominacionComercial} ${f.codigoInterno} ${f.cuit}`).includes(q)) {
        return false;
      }
      const cell = f.estadosPorEfector.find((e) => e.efectorId === focusEfectorId);
      if (situacionFilter === 'falta_codigo') return cell && !cell.codigoHis && cell.estado !== 'Inactivo';
      if (situacionFilter === 'con_sugerencia') return cell && !cell.codigoHis && Boolean(cell.sugerenciaCuit);
      if (situacionFilter === 'diferencias') return cell && cell.hisEstado === 'No figura en HIS' && Boolean(cell.codigoHis);
      return true;
    });
  }, [state.financiadores, focusEfectorId, situacionFilter, query]);

  const openBulkPreview = () => {
    setSelectedBulkIds(candidatesForCuit.map((c) => c.id));
    setBulkModalOpen(true);
  };

  const canEditEfector = (efId: string) =>
    activeRole.canEditMasters || activeRole.efectorId === efId;

  const canFixState = activeRole.canEditMasters || activeRole.canApproveConvenios;

  const handleExport = () => {
    exportToCSV(
      'matriz_financiadores_efectores.csv',
      ['Financiador', 'CUIT', ...visibleEfectores.map((e) => e.nombre)],
      rows.map((f) => [
        f.denominacionComercial,
        f.cuit,
        ...visibleEfectores.map((ef) => {
          const c = f.estadosPorEfector.find((e) => e.efectorId === ef.id);
          return c?.codigoHis ? `${c.estado} (${c.codigoHis})` : c?.estado || '—';
        }),
      ])
    );
  };

  return (
    <div>
      <PageHeader
        title="Matriz de financiadores por efector"
        subtitle="Homologación de códigos locales de financiadores con coincidencia única por CUIT y control de diferencias."
        actions={
          <PrimaryButton variant="secondary" onClick={handleExport}>
            <Download className="w-3.5 h-3.5" />
            CSV
          </PrimaryButton>
        }
      />

      {/* Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 mb-5">
        <MetricTile
          value={`${focusMetrics.pct.toLocaleString('es-AR')} %`}
          label={`${getEfectorName(focusEfectorId)}: ${focusMetrics.conCodigo} de ${focusMetrics.activos} activos con código`}
        />
        <MetricTile
          value={focusMetrics.faltan}
          label="Faltan código"
          tone={focusMetrics.faltan > 0 ? 'amber' : 'default'}
          onClick={() => setSituacionFilter(situacionFilter === 'falta_codigo' ? 'todas' : 'falta_codigo')}
          active={situacionFilter === 'falta_codigo'}
        />
        <MetricTile
          value={focusMetrics.conSugerencia}
          label="Con sugerencia única por CUIT"
          onClick={() => setSituacionFilter(situacionFilter === 'con_sugerencia' ? 'todas' : 'con_sugerencia')}
          active={situacionFilter === 'con_sugerencia'}
        />
        <MetricTile
          value={focusMetrics.diferencias}
          label="Con diferencias para revisar"
          tone={focusMetrics.diferencias > 0 ? 'red' : 'default'}
          onClick={() => setSituacionFilter(situacionFilter === 'diferencias' ? 'todas' : 'diferencias')}
          active={situacionFilter === 'diferencias'}
        />
      </div>

      {/* Filters toolbar */}
      <div className="flex flex-wrap items-center gap-2.5 mb-4">
        <select
          value={focusEfectorId}
          onChange={(e) => setFocusEfectorId(e.target.value)}
          className="text-[13px] bg-white border border-[#cbd5da] rounded-md px-3 py-1.5 font-medium cursor-pointer"
        >
          {visibleEfectores.map((e) => (
            <option key={e.id} value={e.id}>{e.nombre}</option>
          ))}
        </select>
        <select
          value={situacionFilter}
          onChange={(e) => setSituacionFilter(e.target.value as typeof situacionFilter)}
          className="text-[13px] bg-white border border-[#cbd5da] rounded-md px-3 py-1.5 cursor-pointer"
        >
          <option value="todas">Todas las situaciones</option>
          <option value="falta_codigo">Falta código</option>
          <option value="con_sugerencia">Con sugerencia por CUIT</option>
          <option value="diferencias">Diferencias para revisar</option>
        </select>
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Buscar financiador, CUIT o código..."
          className="flex-1 min-w-[200px] text-[13px] bg-white border border-[#cbd5da] rounded-md px-3 py-1.5"
        />
        <PrimaryButton
          disabled={candidatesForCuit.length === 0 || !canEditEfector(focusEfectorId)}
          onClick={openBulkPreview}
        >
          Vincular por CUIT ({candidatesForCuit.length})
        </PrimaryButton>
      </div>

      {/* Matrix table */}
      <div className="bg-white rounded-lg border border-[#dce3e6] overflow-hidden mb-4">
        <div className="overflow-x-auto matrix-scroll">
          <table className="w-full text-left border-collapse min-w-[900px]">
            <thead>
              <tr className="border-b border-[#e4eaed] bg-[#f8fafb] text-[11.5px] font-semibold text-[#566b75]">
                <th className="py-2.5 px-3.5 sticky left-0 bg-[#f8fafb] z-10 border-r border-[#edf1f3]">Financiador</th>
                <th className="py-2.5 px-3 whitespace-nowrap">CUIT</th>
                {visibleEfectores.map((ef) => (
                  <th
                    key={ef.id}
                    className={`py-2.5 px-3 whitespace-nowrap ${
                      ef.id === focusEfectorId ? 'bg-[#eaf4f4] text-[#0b5c63]' : ''
                    }`}
                  >
                    {ef.nombreCorto}
                    {canEditEfector(ef.id) && (
                      <span className="ml-1 text-[10px] font-normal text-[#0b6e75]">(editable)</span>
                    )}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#edf1f3] text-[12.5px]">
              {rows.map((fin) => (
                <tr key={fin.id} className="align-top">
                  <td className="py-3 px-3.5 sticky left-0 bg-white z-10 border-r border-[#edf1f3]">
                    <button
                      type="button"
                      onClick={() => navigate('P-02', { financiadorId: fin.id })}
                      className="text-left hover:underline cursor-pointer"
                    >
                      <div className="font-semibold text-[#0e2a34]">{fin.denominacionComercial}</div>
                      <div className="text-[11px] text-[#60757f] font-mono">
                        {fin.codigoInterno} · {fin.tipo.replace('Empresa de medicina ', '')}
                      </div>
                    </button>
                  </td>
                  <td className="py-3 px-3 font-mono text-[11.5px] text-[#4c616b] whitespace-nowrap">
                    {fin.cuit}
                  </td>
                  {visibleEfectores.map((ef) => {
                    const cell = fin.estadosPorEfector.find((e) => e.efectorId === ef.id);
                    const hasDiff = cell?.hisEstado === 'No figura en HIS' && Boolean(cell?.codigoHis);
                    const editable = canEditEfector(ef.id);
                    return (
                      <td
                        key={ef.id}
                        className={`py-2.5 px-3 border-l border-[#f2f5f7] ${
                          ef.id === focusEfectorId ? 'bg-[#f8fcfc]' : ''
                        }`}
                      >
                        {!cell ? (
                          <span className="text-[#8a9ca4]">—</span>
                        ) : (
                          <div className="space-y-1">
                            <div>
                              <StatusLabel
                                tone={
                                  cell.estado === 'Activo'
                                    ? 'green'
                                    : cell.estado === 'Activo por derivación'
                                    ? 'blue'
                                    : 'slate'
                                }
                              >
                                {hasDiff ? 'No figura en HIS' : cell.estado}
                              </StatusLabel>
                            </div>
                            {cell.codigoHis ? (
                              <div>
                                <div className="font-mono text-[11.5px] font-semibold text-[#0e2a34]">
                                  {cell.codigoHis}
                                  {hasDiff && (
                                    <span className="ml-1.5 text-[#a12626] font-sans font-semibold">Revisar</span>
                                  )}
                                </div>
                                <div className="text-[11px] text-[#60757f] truncate max-w-[140px]">
                                  {cell.hisNombre}
                                </div>
                              </div>
                            ) : cell.estado === 'Inactivo' ? (
                              <div className="text-[11px] text-[#7c8f98]">No figura en HIS</div>
                            ) : (
                              <div>
                                <div className="text-[11.5px] font-semibold text-[#9e2727]">Falta código</div>
                                {cell.sugerenciaCuit && (
                                  <div className="text-[11px] text-[#0b5c63]">
                                    Sugerencia CUIT: {cell.sugerenciaCuit.codigo}
                                  </div>
                                )}
                                {editable && (
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setEditingCell({
                                        finId: fin.id,
                                        efId: ef.id,
                                        code: cell.sugerenciaCuit?.codigo || '',
                                      })
                                    }
                                    className="text-[11px] font-semibold text-[#0b6e75] hover:underline mt-0.5 cursor-pointer"
                                  >
                                    Asignar código
                                  </button>
                                )}
                              </div>
                            )}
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

      {/* Difference callout matching P-03 */}
      {focusMetrics.diferencias > 0 && (
        <InlineCallout
          tone="warning"
          title="Diferencia para revisar."
          action={
            canFixState && (
              <PrimaryButton
                variant="secondary"
                className="py-1.5 px-3 text-[12px]"
                onClick={() =>
                  updateFinanciadorEfector(
                    'fin-sur',
                    'ef-norte',
                    { hisEstado: 'Activo', estado: 'Activo', condicion: 'Convenido', confirmacion: 'Confirmado' },
                    'Diferencia corregida por Sector Convenios: Mutual del Sur sincronizado como Activo.'
                  )
                }
              >
                Corregir estado
              </PrimaryButton>
            )
          }
        >
          Mutual del Sur tiene un código cargado (MUTSUR), pero figura como ausente en el HIS. El estado lo modifica el Sector Convenios.
        </InlineCallout>
      )}

      {/* Bulk CUIT linking preview modal */}
      <Modal
        open={bulkModalOpen}
        onClose={() => setBulkModalOpen(false)}
        title={`Vincular por CUIT en ${getEfectorName(focusEfectorId)} (CU-13)`}
        subtitle="Solo se muestran coincidencias únicas y exactas. Revisá antes de confirmar."
        footer={
          <>
            <PrimaryButton variant="secondary" onClick={() => setBulkModalOpen(false)}>Cancelar</PrimaryButton>
            <PrimaryButton
              disabled={selectedBulkIds.length === 0}
              onClick={() => {
                bulkLinkFinanciadoresByCuit(focusEfectorId, selectedBulkIds);
                setBulkModalOpen(false);
              }}
            >
              Confirmar vinculación ({selectedBulkIds.length})
            </PrimaryButton>
          </>
        }
      >
        <div className="divide-y divide-[#edf1f3] border border-[#dce3e6] rounded-md">
          {candidatesForCuit.map((f) => {
            const cell = f.estadosPorEfector.find((e) => e.efectorId === focusEfectorId);
            const checked = selectedBulkIds.includes(f.id);
            return (
              <label key={f.id} className="flex items-start gap-3 p-3 cursor-pointer hover:bg-[#f7fafb]">
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() =>
                    setSelectedBulkIds((prev) =>
                      checked ? prev.filter((x) => x !== f.id) : [...prev, f.id]
                    )
                  }
                  className="mt-1 accent-[#0b6e75]"
                />
                <div className="text-[13px] flex-1">
                  <div className="font-semibold text-[#0e2a34]">{f.denominacionComercial}</div>
                  <div className="text-[12px] text-[#5c707a] font-mono">CUIT {f.cuit}</div>
                  <div className="text-[12px] text-[#0b5c63] mt-0.5">
                    → Código HIS: <strong className="font-mono">{cell?.sugerenciaCuit?.codigo}</strong> ({cell?.sugerenciaCuit?.descripcion})
                  </div>
                </div>
              </label>
            );
          })}
        </div>
      </Modal>

      {/* Edit single cell modal */}
      <Modal
        open={Boolean(editingCell)}
        onClose={() => setEditingCell(null)}
        title="Asignar código local en HIS"
        maxWidth="max-w-md"
        footer={
          <>
            <PrimaryButton variant="secondary" onClick={() => setEditingCell(null)}>Cancelar</PrimaryButton>
            <PrimaryButton
              disabled={!editingCell?.code.trim()}
              onClick={() => {
                if (editingCell) {
                  updateFinanciadorEfector(
                    editingCell.finId,
                    editingCell.efId,
                    {
                      codigoHis: editingCell.code.trim().toUpperCase(),
                      hisNombre: 'VINCULADO MANUALMENTE',
                      hisEstado: 'Activo',
                      confirmacion: 'Confirmado',
                      sugerenciaCuit: undefined,
                    }
                  );
                }
                setEditingCell(null);
              }}
            >
              Guardar código
            </PrimaryButton>
          </>
        }
      >
        <label className="block text-[13px]">
          <span className="text-[12px] font-medium text-[#4c616b]">Código principal en el HIS</span>
          <input
            type="text"
            value={editingCell?.code || ''}
            onChange={(e) => editingCell && setEditingCell({ ...editingCell, code: e.target.value })}
            placeholder="Ej: PLIT"
            className="mt-1 w-full border border-[#cbd5da] rounded-md px-3 py-2 font-mono uppercase"
          />
        </label>
      </Modal>
    </div>
  );
}
