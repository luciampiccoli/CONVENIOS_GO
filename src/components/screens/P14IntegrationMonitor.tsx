import React from 'react';
import { Download } from 'lucide-react';
import { useAppStore } from '../../store/useAppStore';
import { downloadFile, formatNumberAR } from '../../utils/formatters';
import { MetricTile, PageHeader, PrimaryButton, StatusLabel } from '../ui/Primitives';

export function P14IntegrationMonitor() {
  const {
    state,
    navigate,
    getEfectorName,
    resolveIntegrationRejection,
    retryWaitingEfector,
    pushToast,
  } = useAppStore();

  const batch =
    state.integrationBatches.find((b) => b.id === state.selectedBatchId) ||
    state.integrationBatches[0];

  const confirmados = batch.efectores.filter((e) => e.estado === 'Confirmado').length;
  const conError = batch.efectores.filter((e) => e.estado === 'Error parcial' || e.estado === 'Rechazado').length;
  const esperando = batch.efectores.filter((e) => e.estado === 'Esperando').length;

  const errorEfector = batch.efectores.find((e) => e.rechazos.some((r) => !r.resuelto));
  const pendingRejections = errorEfector ? errorEfector.rechazos.filter((r) => !r.resuelto) : [];

  const handleDownloadCanonicalJson = () => {
    // Exact canonical payload format shown on RFP page 43
    const canonical = {
      envio: batch.id,
      version: batch.version,
      efector: 'SANATORIO-NORTE',
      financiador: 'F-0031',
      plan: null,
      vigenciaDesde: batch.vigenciaDesde,
      aranceles: [
        { billingCode: 'GO-IMG-0412', honorarios: 92880.0, gastos: 290304.0, total: 383184.0 },
        { billingCode: 'GO-ECO-0180', honorarios: 41796.0, gastos: 41472.0, total: 83268.0 },
      ],
    };
    downloadFile(
      `${batch.id}_canonico.json`,
      JSON.stringify(canonical, null, 2),
      'application/json'
    );
  };

  return (
    <div>
      {state.integrationBatches.length > 1 && (
        <div className="mb-3 flex items-center gap-2">
          <span className="text-[12px] text-[#5c707a]">Envío:</span>
          <select
            value={batch.id}
            onChange={(e) => navigate('P-14', { batchId: e.target.value })}
            className="text-[13px] font-medium bg-white border border-[#cbd5da] rounded-md px-3 py-1.5"
          >
            {state.integrationBatches.map((b) => (
              <option key={b.id} value={b.id}>
                {b.id} · v{b.version}
              </option>
            ))}
          </select>
        </div>
      )}

      <PageHeader
        title={`Envío ${batch.id}`}
        subtitle={batch.descripcion}
        actions={
          <PrimaryButton variant="secondary" onClick={handleDownloadCanonicalJson}>
            <Download className="w-3.5 h-3.5" />
            Descargar JSON canónico
          </PrimaryButton>
        }
      />

      {/* 4 summary tiles */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 mb-5">
        <MetricTile value={`${confirmados} de ${batch.efectores.length}`} label="Efectores confirmados" />
        <MetricTile value={conError} label="Con error" tone={conError > 0 ? 'red' : 'default'} />
        <MetricTile value={esperando} label="Esperando respuesta" tone={esperando > 0 ? 'amber' : 'default'} />
        <MetricTile value={`${batch.diasParaVigencia} días`} label="Hasta la vigencia" />
      </div>

      {/* Efectores status table */}
      <div className="bg-white rounded-lg border border-[#dce3e6] overflow-hidden mb-6">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-[13px]">
            <thead>
              <tr className="border-b border-[#e4eaed] bg-[#f8fafb] text-[11.5px] font-semibold text-[#566b75]">
                <th className="py-2.5 px-4">Efector</th>
                <th className="py-2.5 px-4">HIS</th>
                <th className="py-2.5 px-4">Canal</th>
                <th className="py-2.5 px-4 text-right">Registros</th>
                <th className="py-2.5 px-4">Estado</th>
                <th className="py-2.5 px-4">Último evento</th>
                <th className="py-2.5 px-4 text-right">Acción</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#edf1f3]">
              {batch.efectores.map((row) => {
                const ef = state.efectores.find((e) => e.id === row.efectorId);
                return (
                  <tr key={row.efectorId} className="hover:bg-[#f7fafb]">
                    <td className="py-2.5 px-4 font-medium text-[#0e2a34] whitespace-nowrap">
                      {getEfectorName(row.efectorId)}
                    </td>
                    <td className="py-2.5 px-4 text-[#4c616b] whitespace-nowrap">{ef?.hisProveedor}</td>
                    <td className="py-2.5 px-4 text-[#4c616b] whitespace-nowrap">{ef?.canal}</td>
                    <td className="py-2.5 px-4 text-right font-mono tabular-nums whitespace-nowrap">
                      {row.estado === 'Error parcial'
                        ? `${formatNumberAR(row.registrosAceptados)} de ${formatNumberAR(row.registrosTotal)}`
                        : formatNumberAR(row.registrosTotal)}
                    </td>
                    <td className="py-2.5 px-4 whitespace-nowrap">
                      <StatusLabel
                        tone={
                          row.estado === 'Confirmado'
                            ? 'green'
                            : row.estado === 'Error parcial' || row.estado === 'Rechazado'
                            ? 'red'
                            : 'amber'
                        }
                      >
                        {row.estado}
                      </StatusLabel>
                    </td>
                    <td className="py-2.5 px-4 font-mono text-[12px] text-[#5c707a] whitespace-nowrap">
                      {row.ultimoEvento}
                    </td>
                    <td className="py-2.5 px-4 text-right whitespace-nowrap">
                      {row.estado === 'Esperando' ? (
                        <PrimaryButton
                          variant="secondary"
                          className="py-1 px-2.5 text-[12px]"
                          onClick={() => retryWaitingEfector(batch.id, row.efectorId)}
                        >
                          Simular ACK
                        </PrimaryButton>
                      ) : (
                        <span className="text-[12px] text-[#83969f]">—</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Detailed rejection panel matching P-14 */}
      {errorEfector && pendingRejections.length > 0 && (
        <section className="space-y-3">
          <h2 className="font-display text-[14.5px] font-bold text-[#0e2a34]">
            {getEfectorName(errorEfector.efectorId)}: {pendingRejections.length} registros rechazados
          </h2>
          <div className="bg-white rounded-lg border border-[#ecc6c6] overflow-hidden">
            <table className="w-full text-left border-collapse text-[13px]">
              <thead>
                <tr className="bg-[#fdf6f6] border-b border-[#f0d6d6] text-[11.5px] font-semibold text-[#7a2828]">
                  <th className="py-2 px-4">Código</th>
                  <th className="py-2 px-4">Motivo informado por el HIS</th>
                  <th className="py-2 px-4 text-right">Qué hacer</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#f2e4e4]">
                {pendingRejections.map((rej) => (
                  <tr key={rej.codigo}>
                    <td className="py-2.5 px-4 font-mono text-[12px] font-semibold text-[#0e2a34]">
                      {rej.codigo}
                    </td>
                    <td className="py-2.5 px-4 text-[#4c616b]">{rej.motivo}</td>
                    <td className="py-2.5 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => resolveIntegrationRejection(batch.id, errorEfector.efectorId, rej.codigo)}
                        className="text-[12.5px] font-semibold text-[#0b6e75] hover:underline cursor-pointer"
                      >
                        Enviar alta del código
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2.5">
            <PrimaryButton variant="secondary" onClick={handleDownloadCanonicalJson}>
              Descargar registro
            </PrimaryButton>
            <PrimaryButton
              variant="secondary"
              onClick={() => pushToast(`Aviso enviado al referente de ${getEfectorName(errorEfector.efectorId)}.`, 'info')}
            >
              Avisar al referente
            </PrimaryButton>
            <PrimaryButton
              onClick={() => resolveIntegrationRejection(batch.id, errorEfector.efectorId)}
            >
              Reintentar los {pendingRejections.length} rechazados
            </PrimaryButton>
          </div>
        </section>
      )}
    </div>
  );
}
