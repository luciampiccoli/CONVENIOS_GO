import React, { useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import { useAppStore } from '../../store/useAppStore';
import type { LocalUnmappedCode } from '../../types/domain';
import { exportToCSV, normalizeText } from '../../utils/formatters';
import { InlineCallout, MetricTile, PageHeader, PrimaryButton } from '../ui/Primitives';

export function P09UnmappedCodes() {
  const { state, activeRole, getEfectorName, updateUnmappedCode, createMsRequest, navigate } = useAppStore();

  const [estadoFilter, setEstadoFilter] = useState<'todos' | LocalUnmappedCode['estadoGestion']>('todos');
  const [query, setQuery] = useState('');

  const efectorFilter = activeRole.efectorId || 'ef-norte';

  const allLocalCodes = state.unmappedCodes;

  const counts = useMemo(() => {
    const sinRevisar = allLocalCodes.filter((c) => c.estadoGestion === 'Sin revisar').length;
    const enAnalisis = allLocalCodes.filter((c) => c.estadoGestion === 'En análisis').length;
    const falta = allLocalCodes.filter((c) => c.estadoGestion === 'Falta en el maestro').length;
    const noCorresp = allLocalCodes.filter((c) => c.estadoGestion === 'No corresponde').length;
    return { total: allLocalCodes.length, sinRevisar, enAnalisis, falta, noCorresp };
  }, [allLocalCodes]);

  const rows = useMemo(() => {
    const q = normalizeText(query);
    return allLocalCodes.filter((c) => {
      if (estadoFilter !== 'todos' && c.estadoGestion !== estadoFilter) return false;
      if (q && !normalizeText(`${c.codigoInterno} ${c.descripcionInterna} ${c.observaciones}`).includes(q)) return false;
      return true;
    });
  }, [allLocalCodes, estadoFilter, query]);

  const handleExport = () => {
    exportToCSV(
      'codigos_locales_sin_homologar.csv',
      ['Efector', 'Código interno', 'Descripción', 'Usos', 'Estado de gestión', 'Observaciones'],
      rows.map((r) => [getEfectorName(r.efectorId), r.codigoInterno, r.descripcionInterna, r.usos, r.estadoGestion, r.observaciones])
    );
  };

  return (
    <div>
      <PageHeader
        title="Códigos locales sin homologar"
        subtitle="Vista inversa: parte del catálogo activo en el HIS de cada efector y muestra los códigos todavía sin vincular."
        actions={
          <PrimaryButton variant="secondary" onClick={handleExport}>
            <Download className="w-3.5 h-3.5" />
            CSV
          </PrimaryButton>
        }
      />

      {/* Metrics mirroring P-09 */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3 mb-5">
        <MetricTile
          value={212}
          label="Sin homologar en Sanatorio Norte"
          hint="1.224 de 1.436 activos (85,2 %)"
          tone="red"
          onClick={() => setEstadoFilter('todos')}
          active={estadoFilter === 'todos'}
        />
        <MetricTile
          value={140 + (counts.sinRevisar - 3)}
          label="Sin revisar"
          onClick={() => setEstadoFilter('Sin revisar')}
          active={estadoFilter === 'Sin revisar'}
        />
        <MetricTile
          value={38 + (counts.enAnalisis - 2)}
          label="En análisis"
          onClick={() => setEstadoFilter('En análisis')}
          active={estadoFilter === 'En análisis'}
        />
        <MetricTile
          value={21 + (counts.falta - 1)}
          label="Falta en el maestro"
          onClick={() => setEstadoFilter('Falta en el maestro')}
          active={estadoFilter === 'Falta en el maestro'}
        />
        <MetricTile
          value={13 + (counts.noCorresp - 1)}
          label="No corresponde"
          onClick={() => setEstadoFilter('No corresponde')}
          active={estadoFilter === 'No corresponde'}
        />
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-2.5 mb-4">
        <select
          value={estadoFilter}
          onChange={(e) => setEstadoFilter(e.target.value as typeof estadoFilter)}
          className="text-[13px] bg-white border border-[#cbd5da] rounded-md px-3 py-1.5 cursor-pointer"
        >
          <option value="todos">Todos los estados de gestión</option>
          <option value="Sin revisar">Sin revisar</option>
          <option value="En análisis">En análisis</option>
          <option value="Falta en el maestro">Falta en el maestro</option>
          <option value="No corresponde">No corresponde</option>
        </select>
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Buscar código, descripción u observación..."
          className="flex-1 min-w-[220px] text-[13px] bg-white border border-[#cbd5da] rounded-md px-3 py-1.5"
        />
        <span className="text-[12px] text-[#5e737d] tabular-nums">{rows.length} registros en muestra</span>
      </div>

      {/* Table */}
      <div className="bg-white rounded-lg border border-[#dce3e6] overflow-hidden mb-4">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#e4eaed] bg-[#f8fafb] text-[11.5px] font-semibold text-[#566b75]">
                <th className="py-2.5 px-4">Código interno</th>
                <th className="py-2.5 px-4">Descripción interna</th>
                <th className="py-2.5 px-4 text-right">Usos</th>
                <th className="py-2.5 px-4">Estado de gestión</th>
                <th className="py-2.5 px-4">Observaciones</th>
                <th className="py-2.5 px-4 text-right">Acción</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#edf1f3] text-[13px]">
              {rows.map((uc) => (
                <tr key={uc.id} className="hover:bg-[#f7fafb]">
                  <td className="py-2.5 px-4 font-mono text-[12px] font-semibold text-[#0e2a34] whitespace-nowrap">
                    {uc.codigoInterno}
                    <div className="font-sans text-[11px] font-normal text-[#6a7e88]">
                      {getEfectorName(uc.efectorId)} · {uc.tipo}
                    </div>
                  </td>
                  <td className="py-2.5 px-4 text-[#0e2a34]">{uc.descripcionInterna}</td>
                  <td className="py-2.5 px-4 text-right font-mono tabular-nums text-[#3f5560]">
                    {uc.usos.toLocaleString('es-AR')}
                  </td>
                  <td className="py-2.5 px-4">
                    <select
                      value={uc.estadoGestion}
                      onChange={(e) => {
                        const nextEstado = e.target.value as LocalUnmappedCode['estadoGestion'];
                        updateUnmappedCode(uc.id, { estadoGestion: nextEstado });
                      }}
                      className="text-[12.5px] bg-white border border-[#cbd5da] rounded-md px-2.5 py-1 cursor-pointer"
                    >
                      <option value="Sin revisar">Sin revisar</option>
                      <option value="En análisis">En análisis</option>
                      <option value="Falta en el maestro">Falta en el maestro</option>
                      <option value="No corresponde">No corresponde</option>
                    </select>
                  </td>
                  <td className="py-2.5 px-4">
                    <input
                      type="text"
                      defaultValue={uc.observaciones}
                      onBlur={(e) => {
                        if (e.target.value !== uc.observaciones) {
                          updateUnmappedCode(uc.id, { observaciones: e.target.value });
                        }
                      }}
                      placeholder="Agregar nota..."
                      className="w-full min-w-[160px] text-[12.5px] border border-transparent hover:border-[#cbd5da] focus:border-[#0b6e75] rounded px-2 py-1 bg-transparent focus:bg-white"
                    />
                  </td>
                  <td className="py-2.5 px-4 text-right whitespace-nowrap">
                    {uc.solicitudId ? (
                      <PrimaryButton
                        variant="secondary"
                        className="py-1 px-2.5 text-[12px]"
                        onClick={() => navigate('P-05', { requestId: uc.solicitudId })}
                      >
                        Ver {uc.solicitudId}
                      </PrimaryButton>
                    ) : uc.estadoGestion === 'Falta en el maestro' ? (
                      <PrimaryButton
                        className="py-1 px-2.5 text-[12px]"
                        onClick={() => {
                          const created = createMsRequest({
                            codigoLocalOrigen: uc.codigoInterno,
                            nombrePropuesto: uc.descripcionInterna,
                            motivo: `Código local ${uc.codigoInterno} con ${uc.usos} usos en ${getEfectorName(uc.efectorId)}`,
                            servicio: 'Propio',
                            condicionConvenio: 'A convenir',
                            maestrosAfectados: 'MS y Billing Code',
                            justificacionNoDuplicado: 'Revisado desde bandeja de códigos locales sin homologar.',
                            practicasParecidas: [],
                          });
                          navigate('P-05', { requestId: created.id });
                        }}
                      >
                        Solicitar alta
                      </PrimaryButton>
                    ) : (
                      <PrimaryButton
                        variant="secondary"
                        className="py-1 px-2.5 text-[12px]"
                        onClick={() => navigate('P-07')}
                      >
                        Vincular
                      </PrimaryButton>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <InlineCallout tone="info">
        Marcar un código como <strong>«Falta en el maestro»</strong> habilita la solicitud de alta (CU-01) con el código y la descripción local ya copiados. Efector actual: {getEfectorName(efectorFilter)}.
      </InlineCallout>
    </div>
  );
}
