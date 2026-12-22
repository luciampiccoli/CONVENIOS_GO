import React, { useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import { useAppStore } from '../../store/useAppStore';
import { simulateBilling } from '../../utils/billingEngine';
import { downloadFile, formatARS, formatDateAR } from '../../utils/formatters';
import {
  InlineCallout,
  PageHeader,
  PrimaryButton,
  StatusLabel,
} from '../ui/Primitives';

export function P13BillingSimulator() {
  const { state } = useAppStore();

  const [msId, setMsId] = useState(state.selectedMsId || 'ms-go4812');
  const [financiadorId, setFinanciadorId] = useState('fin-litoral');
  const [planId, setPlanId] = useState('pl-300');
  const [efectorId, setEfectorId] = useState('ef-norte');
  const [fechaPrestacion, setFechaPrestacion] = useState('2027-04-15');

  // CU-12 historical snapshot comparison
  const [compareSnapshot, setCompareSnapshot] = useState(false);
  const [snapshotDate, setSnapshotDate] = useState('2027-04-15');

  // Compare with another financiador
  const [showCompareFin, setShowCompareFin] = useState(false);

  const planes = state.planes.filter((p) => p.financiadorId === financiadorId);

  const result = useMemo(
    () =>
      simulateBilling(state, {
        msId,
        financiadorId,
        planId,
        efectorId,
        fechaPrestacion,
      }),
    [state, msId, financiadorId, planId, efectorId, fechaPrestacion]
  );

  const snapshotResult = useMemo(
    () =>
      compareSnapshot
        ? simulateBilling(state, {
            msId,
            financiadorId,
            planId,
            efectorId,
            fechaPrestacion,
            asOfRegistroDate: snapshotDate,
          })
        : null,
    [compareSnapshot, state, msId, financiadorId, planId, efectorId, fechaPrestacion, snapshotDate]
  );

  const handleLoadDebitScenario = () => {
    setMsId('ms-go4812');
    setFinanciadorId('fin-litoral');
    setPlanId('pl-300');
    setEfectorId('ef-norte');
    setFechaPrestacion('2027-04-12');
    setCompareSnapshot(true);
    setSnapshotDate('2027-04-15');
  };

  const handleExport = () => {
    const payload = {
      consulta: { msId, financiadorId, planId, efectorId, fechaPrestacion },
      resultadoVigente: {
        reglaAplicada: result.reglaAplicada?.codigoRegla || 'Regla base',
        totalHonorarios: result.totalHonorarios,
        totalGastos: result.totalGastos,
        totalGeneral: result.totalGeneral,
        renglones: result.renglones,
      },
      ...(snapshotResult
        ? {
            reconstruccionHistorica: {
              segunRegistradoAl: snapshotDate,
              reglaAplicada: snapshotResult.reglaAplicada?.codigoRegla || 'Regla base',
              totalGeneral: snapshotResult.totalGeneral,
            },
          }
        : {}),
    };
    downloadFile(
      `simulacion_facturacion_${fechaPrestacion}.json`,
      JSON.stringify(payload, null, 2),
      'application/json'
    );
  };

  const diffDebit = snapshotResult ? result.totalGeneral - snapshotResult.totalGeneral : 0;

  return (
    <div>
      <PageHeader
        title="Simulador de facturación"
        subtitle="Consulta sin efecto sobre los datos. Se puede simular cualquier fecha, pasada o futura, y reconstruir débitos (CU-12)."
        actions={
          <PrimaryButton variant="secondary" onClick={handleLoadDebitScenario}>
            Reconstruir débito CU-12
          </PrimaryButton>
        }
      />

      {/* Input parameters card */}
      <div className="bg-white rounded-lg border border-[#dce3e6] p-5 mb-5 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-[13px]">
          <label className="block md:col-span-2">
            <span className="text-[12px] font-medium text-[#4c616b]">Medical Service</span>
            <select
              value={msId}
              onChange={(e) => setMsId(e.target.value)}
              className="mt-1 w-full border border-[#cbd5da] rounded-md px-3 py-2 bg-white"
            >
              {state.medicalServices.map((ms) => (
                <option key={ms.id} value={ms.id}>
                  {ms.nombre} ({ms.codigo})
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="text-[12px] font-medium text-[#4c616b]">Fecha de prestación</span>
            <input
              type="date"
              value={fechaPrestacion}
              onChange={(e) => setFechaPrestacion(e.target.value)}
              className="mt-1 w-full border border-[#cbd5da] rounded-md px-3 py-2 font-mono"
            />
          </label>
          <label className="block">
            <span className="text-[12px] font-medium text-[#4c616b]">Financiador</span>
            <select
              value={financiadorId}
              onChange={(e) => {
                const fid = e.target.value;
                setFinanciadorId(fid);
                const firstPlan = state.planes.find((p) => p.financiadorId === fid);
                setPlanId(firstPlan?.id || '');
              }}
              className="mt-1 w-full border border-[#cbd5da] rounded-md px-3 py-2 bg-white"
            >
              {state.financiadores.map((f) => (
                <option key={f.id} value={f.id}>{f.denominacionComercial}</option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="text-[12px] font-medium text-[#4c616b]">Plan</span>
            <select
              value={planId}
              onChange={(e) => setPlanId(e.target.value)}
              className="mt-1 w-full border border-[#cbd5da] rounded-md px-3 py-2 bg-white"
            >
              {planes.length === 0 ? (
                <option value="">Plan único / Sin plan</option>
              ) : (
                planes.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.nombre} ({p.estado})
                  </option>
                ))
              )}
            </select>
          </label>
          <label className="block">
            <span className="text-[12px] font-medium text-[#4c616b]">Efector</span>
            <select
              value={efectorId}
              onChange={(e) => setEfectorId(e.target.value)}
              className="mt-1 w-full border border-[#cbd5da] rounded-md px-3 py-2 bg-white"
            >
              {state.efectores.map((ef) => (
                <option key={ef.id} value={ef.id}>{ef.nombre}</option>
              ))}
            </select>
          </label>
        </div>

        {/* Toggle CU-12 snapshot reconstruction */}
        <div className="pt-3 border-t border-[#edf1f3] flex flex-wrap items-center gap-4 text-[12.5px]">
          <label className="inline-flex items-center gap-2 text-[#0e2a34] font-medium cursor-pointer">
            <input
              type="checkbox"
              checked={compareSnapshot}
              onChange={(e) => setCompareSnapshot(e.target.checked)}
              className="accent-[#0b6e75]"
            />
            Comparar según lo registrado a una fecha anterior (auditoría de débito)
          </label>
          {compareSnapshot && (
            <label className="inline-flex items-center gap-2">
              <span className="text-[#556a74]">Fecha de corte de registro:</span>
              <input
                type="date"
                value={snapshotDate}
                onChange={(e) => setSnapshotDate(e.target.value)}
                className="border border-[#cbd5da] rounded-md px-2.5 py-1 font-mono text-[12px]"
              />
            </label>
          )}
        </div>
      </div>

      {/* Blocked state (e.g., Financiador inactivo or Derivación no habilitada) */}
      {!result.habilitado ? (
        <InlineCallout tone="error" title="No habilitado para facturar:">
          {result.motivoBloqueo}
        </InlineCallout>
      ) : (
        <div className="space-y-5">
          {result.notaAbsorcion && (
            <InlineCallout tone="info" title="Absorción de plan aplicada:">
              {result.notaAbsorcion}
            </InlineCallout>
          )}

          {/* Hero Result Card (P-13) */}
          <div className="bg-white rounded-lg border border-[#c4e3d0] p-5 grid grid-cols-1 sm:grid-cols-3 gap-5">
            <div>
              <div className="text-[12px] font-medium text-[#4c616b]">Total a facturar</div>
              <div className="font-display text-[30px] font-bold text-[#146537] tabular-nums leading-tight mt-0.5">
                {result.noSeFactura ? 'No se factura' : formatARS(result.totalGeneral)}
              </div>
              <div className="text-[11.5px] text-[#60757f] mt-1">{result.nomencladorEdicion}</div>
            </div>
            <div>
              <div className="text-[12px] font-medium text-[#4c616b]">Autorización</div>
              <div className="text-[15px] font-semibold text-[#0e2a34] mt-1.5">{result.autorizacion}</div>
            </div>
            <div>
              <div className="text-[12px] font-medium text-[#4c616b]">Regla aplicada</div>
              <div className="text-[15px] font-semibold text-[#0e2a34] mt-1.5">
                {result.reglaAplicada?.esBase
                  ? `Regla base, versión ${result.reglaAplicada.version}`
                  : `Excepción ${result.reglaAplicada?.codigoRegla}, versión ${result.reglaAplicada?.version}`}
              </div>
              {result.reglaAplicada && (
                <div className="text-[11.5px] text-[#60757f] mt-0.5 font-mono">
                  Vigencia {formatDateAR(result.reglaAplicada.vigenciaDesde)}
                  {result.reglaAplicada.vigenciaHasta ? ` al ${formatDateAR(result.reglaAplicada.vigenciaHasta)}` : ''} · cargada {formatDateAR(result.reglaAplicada.registradaEl)}
                </div>
              )}
            </div>
          </div>

          {/* CU-12 comparison banner */}
          {snapshotResult && (
            <InlineCallout
              tone={diffDebit === 0 ? 'info' : 'warning'}
              title={
                diffDebit === 0
                  ? 'Sin diferencia entre ambas fechas.'
                  : `Diferencia detectada por carga retroactiva (${formatARS(Math.abs(diffDebit))}).`
              }
            >
              {diffDebit === 0 ? (
                `La regla aplicada hoy y al ${formatDateAR(snapshotDate)} coinciden (${formatARS(result.totalGeneral)}).`
              ) : (
                <>
                  Con las reglas vigentes hoy corresponde{' '}
                  <strong className="font-mono">{formatARS(result.totalGeneral)}</strong> (
                  {result.reglaAplicada?.codigoRegla || 'regla base'}, cargada el{' '}
                  <span className="font-mono">{formatDateAR(result.reglaAplicada?.registradaEl)}</span> por{' '}
                  {result.reglaAplicada?.registradaPor}). Según lo registrado al{' '}
                  <span className="font-mono">{formatDateAR(snapshotDate)}</span> correspondía{' '}
                  <strong className="font-mono">{formatARS(snapshotResult.totalGeneral)}</strong> (
                  {snapshotResult.reglaAplicada?.esBase
                    ? `regla base de ${snapshotResult.renglones.length} renglones`
                    : snapshotResult.reglaAplicada?.codigoRegla}
                  ).
                </>
              )}
            </InlineCallout>
          )}

          {/* Billing code lines table */}
          <div className="bg-white rounded-lg border border-[#dce3e6] overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-[13px]">
                <thead>
                  <tr className="bg-[#f8fafb] border-b border-[#e4eaed] text-[11.5px] font-semibold text-[#566b75]">
                    <th className="py-2.5 px-4">Billing Code</th>
                    <th className="py-2.5 px-4">Descripción</th>
                    <th className="py-2.5 px-4 text-right">Cant.</th>
                    <th className="py-2.5 px-4 text-right">Honorarios</th>
                    <th className="py-2.5 px-4 text-right">Gastos</th>
                    <th className="py-2.5 px-4 text-right">Total</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#edf1f3]">
                  {result.renglones.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-4 px-4 text-[#637781]">
                        Sin renglones facturables para esta combinación.
                      </td>
                    </tr>
                  ) : (
                    result.renglones.map((r) => (
                      <tr key={r.billingCode}>
                        <td className="py-2.5 px-4 font-mono text-[12px] font-semibold text-[#0e2a34]">{r.billingCode}</td>
                        <td className="py-2.5 px-4 text-[#0e2a34]">{r.descripcion}</td>
                        <td className="py-2.5 px-4 text-right font-mono tabular-nums">{r.cantidad}</td>
                        <td className="py-2.5 px-4 text-right font-mono tabular-nums text-[#4c616b]">{formatARS(r.honorarios)}</td>
                        <td className="py-2.5 px-4 text-right font-mono tabular-nums text-[#4c616b]">{formatARS(r.gastos)}</td>
                        <td className="py-2.5 px-4 text-right font-mono tabular-nums font-semibold text-[#0e2a34]">{formatARS(r.total)}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Why this result? (4-level precedence explanation) */}
          <section>
            <h2 className="font-display text-[14.5px] font-bold text-[#0e2a34] mb-2.5">
              Por qué se llegó a este resultado
            </h2>
            <div className="bg-white rounded-lg border border-[#dce3e6] overflow-hidden">
              <table className="w-full text-left border-collapse text-[13px]">
                <thead>
                  <tr className="bg-[#f8fafb] border-b border-[#e4eaed] text-[11.5px] font-semibold text-[#566b75]">
                    <th className="py-2 px-4">Nivel</th>
                    <th className="py-2 px-4">Regla encontrada</th>
                    <th className="py-2 px-4">Resultado</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#edf1f3]">
                  {result.evaluacion.map((ev) => (
                    <tr key={ev.nivel}>
                      <td className="py-2.5 px-4 font-medium text-[#0e2a34] whitespace-nowrap">{ev.nivel}</td>
                      <td className="py-2.5 px-4 text-[#4c616b]">{ev.detalle}</td>
                      <td className="py-2.5 px-4 whitespace-nowrap">
                        {ev.resultado === 'Sin regla' ? (
                          <span className="text-[#8a9ca4]">—</span>
                        ) : (
                          <StatusLabel tone={ev.resultado === 'Se aplica' ? 'green' : 'slate'}>
                            {ev.resultado}
                          </StatusLabel>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* Optional compare across financiadores */}
          {showCompareFin && (
            <section className="bg-white rounded-lg border border-[#dce3e6] overflow-hidden">
              <div className="px-4 py-2.5 bg-[#f8fafb] border-b border-[#e4eaed] text-[12.5px] font-semibold text-[#0e2a34]">
                Comparativo entre financiadores ({formatDateAR(fechaPrestacion)})
              </div>
              <table className="w-full text-left border-collapse text-[13px]">
                <tbody className="divide-y divide-[#edf1f3]">
                  {state.financiadores.slice(0, 4).map((f) => {
                    const firstPlan = state.planes.find((p) => p.financiadorId === f.id);
                    const sim = simulateBilling(state, {
                      msId,
                      financiadorId: f.id,
                      planId: firstPlan?.id || '',
                      efectorId,
                      fechaPrestacion,
                    });
                    return (
                      <tr key={f.id}>
                        <td className="py-2.5 px-4 font-medium text-[#0e2a34]">{f.denominacionComercial}</td>
                        <td className="py-2.5 px-4 text-[#556a74]">
                          {!sim.habilitado
                            ? 'No habilitado'
                            : sim.reglaAplicada?.esBase
                            ? 'Regla base'
                            : sim.reglaAplicada?.codigoRegla}
                        </td>
                        <td className="py-2.5 px-4 text-right font-mono tabular-nums font-semibold">
                          {sim.habilitado ? formatARS(sim.totalGeneral) : '—'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </section>
          )}

          <div className="flex flex-wrap items-center justify-end gap-2.5">
            <PrimaryButton variant="secondary" onClick={() => setShowCompareFin((v) => !v)}>
              {showCompareFin ? 'Ocultar comparativo' : 'Comparar con otro financiador'}
            </PrimaryButton>
            <PrimaryButton variant="secondary" onClick={handleExport}>
              <Download className="w-3.5 h-3.5" />
              Exportar respaldo
            </PrimaryButton>
          </div>
        </div>
      )}
    </div>
  );
}
