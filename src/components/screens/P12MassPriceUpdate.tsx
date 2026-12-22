import React, { useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import { useAppStore } from '../../store/useAppStore';
import { exportToCSV, formatARSAuto, formatDateAR } from '../../utils/formatters';
import {
  InlineCallout,
  MetricTile,
  PageHeader,
  PrimaryButton,
  StatusLabel,
} from '../ui/Primitives';

export function P12MassPriceUpdate() {
  const { state, activeRole, approveMassPriceBatch, navigate } = useAppStore();

  const existingBatch = state.massPriceBatches[0];

  const [step, setStep] = useState<number>(3); // Opens directly on Step 3 (Vista previa) matching P-12!
  const [porcentaje, setPorcentaje] = useState<number>(existingBatch.porcentaje);
  const [vigenciaDesde, setVigenciaDesde] = useState<string>(existingBatch.vigenciaDesde);
  const [motivoRetro, setMotivoRetro] = useState<string>('');
  const [showMissing5, setShowMissing5] = useState(false);

  const uhActual = 2150;
  const ugActual = 1280;
  const uhNuevo = Math.round(uhActual * (1 + porcentaje / 100) * 100) / 100;
  const ugNuevo = Math.round(ugActual * (1 + porcentaje / 100) * 100) / 100;

  const isRetroactive = vigenciaDesde < '2027-04-23';
  const exceedsThreshold = porcentaje > state.config.umbralAprobacionGoPct;
  const isSamePreparer = existingBatch.preparadoPor === activeRole.userName;

  const computedItems = useMemo(() => {
    return existingBatch.items.map((it) => {
      if (it.valorFijo) {
        return { ...it, proyectado: it.actual, variacionPct: 0 };
      }
      const next = Math.round((it.uh * uhNuevo + it.ug * ugNuevo) * 100) / 100;
      return { ...it, proyectado: next, variacionPct: porcentaje };
    });
  }, [existingBatch.items, uhNuevo, ugNuevo, porcentaje]);

  const handleExport = () => {
    exportToCSV(
      `vista_previa_aumento_${porcentaje}pct.csv`,
      ['Práctica', 'Cálculo', 'Actual', 'Proyectado', 'Variación %'],
      computedItems.map((it) => [it.practica, it.calculo, it.actual, it.proyectado, it.variacionPct])
    );
  };

  const approved = existingBatch.estado === 'Enviada a HIS' || existingBatch.estado === 'Aprobada';

  return (
    <div>
      <PageHeader
        title="Actualización masiva de aranceles"
        subtitle={`${existingBatch.convenioNombre} · ${existingBatch.alcance}`}
        meta={
          <>
            <span>Preparado por: {existingBatch.preparadoPor}</span>
            <span aria-hidden="true">·</span>
            <span>Umbral Gerencia GO: &gt;{state.config.umbralAprobacionGoPct} %</span>
          </>
        }
        actions={
          <StatusLabel tone={approved ? 'green' : 'amber'}>
            {existingBatch.estado}
          </StatusLabel>
        }
      />

      {/* 5-step bar */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 mb-5">
        {['1. Alcance', '2. Tipo de aumento', '3. Vista previa', '4. Aprobación', '5. Envío a HIS'].map((label, idx) => {
          const n = idx + 1;
          const active = approved ? n === 5 : step === n;
          const done = approved ? n < 5 : n < step;
          return (
            <button
              key={label}
              type="button"
              onClick={() => !approved && setStep(n <= 3 ? n : 3)}
              className={`rounded-md border px-3 py-2 text-[12px] font-medium text-left cursor-pointer ${
                active
                  ? 'border-[#0b6e75] bg-[#eaf4f4] text-[#0b5c63] font-semibold'
                  : done
                  ? 'border-[#c4e3d0] bg-[#f1faf4] text-[#17623a]'
                  : 'border-[#dce3e6] bg-white text-[#677b85]'
              }`}
            >
              {label}
            </button>
          );
        })}
      </div>

      {/* Adjustable parameters strip */}
      <div className="bg-white rounded-lg border border-[#dce3e6] p-4 mb-5 grid grid-cols-1 sm:grid-cols-4 gap-4 text-[13px]">
        <label className="block">
          <span className="text-[11.5px] font-medium text-[#60757f]">Aumento (% sobre unidades)</span>
          <input
            type="number"
            min={1}
            max={60}
            value={porcentaje}
            disabled={approved}
            onChange={(e) => setPorcentaje(Number(e.target.value) || 0)}
            className="mt-1 w-full border border-[#cbd5da] rounded-md px-3 py-1.5 font-mono font-semibold text-[#0e2a34] disabled:bg-[#f4f7f8]"
          />
        </label>
        <label className="block">
          <span className="text-[11.5px] font-medium text-[#60757f]">Vigencia desde</span>
          <input
            type="date"
            value={vigenciaDesde}
            disabled={approved}
            onChange={(e) => setVigenciaDesde(e.target.value)}
            className="mt-1 w-full border border-[#cbd5da] rounded-md px-3 py-1.5 font-mono disabled:bg-[#f4f7f8]"
          />
        </label>
        <div className="border border-[#edf1f3] rounded-md px-3 py-1.5 bg-[#f8fafb]">
          <div className="text-[11.5px] font-medium text-[#60757f]">Honorarios (UH)</div>
          <div className="font-mono text-[13px] font-semibold text-[#0e2a34] mt-1 tabular-nums">
            {formatARSAuto(uhActual)} → {formatARSAuto(uhNuevo)}
          </div>
        </div>
        <div className="border border-[#edf1f3] rounded-md px-3 py-1.5 bg-[#f8fafb]">
          <div className="text-[11.5px] font-medium text-[#60757f]">Gastos (UG)</div>
          <div className="font-mono text-[13px] font-semibold text-[#0e2a34] mt-1 tabular-nums">
            {formatARSAuto(ugActual)} → {formatARSAuto(ugNuevo)}
          </div>
        </div>
      </div>

      {/* 4 summary tiles */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 mb-5">
        <MetricTile value={existingBatch.totalValores.toLocaleString('es-AR')} label="Valores alcanzados" />
        <MetricTile value={existingBatch.seActualizan.toLocaleString('es-AR')} label="Se actualizan" />
        <MetricTile value={existingBatch.valorFijoSinCambio} label="Valor fijo, sin cambio" />
        <MetricTile
          value={existingBatch.conObservacion}
          label="Con observación (sin valor vigente)"
          tone="amber"
          onClick={() => setShowMissing5((v) => !v)}
        />
      </div>

      {/* Impact table */}
      <div className="bg-white rounded-lg border border-[#dce3e6] overflow-hidden mb-4">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-[13px]">
            <thead>
              <tr className="border-b border-[#e4eaed] bg-[#f8fafb] text-[11.5px] font-semibold text-[#566b75]">
                <th className="py-2.5 px-4">Práctica</th>
                <th className="py-2.5 px-4">Cálculo</th>
                <th className="py-2.5 px-4 text-right whitespace-nowrap">Actual</th>
                <th className="py-2.5 px-4 text-right whitespace-nowrap">Proyectado</th>
                <th className="py-2.5 px-4 text-right whitespace-nowrap">Variación</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#edf1f3]">
              {computedItems.map((it) => (
                <tr key={it.id} className="hover:bg-[#f7fafb]">
                  <td className="py-2.5 px-4 font-medium text-[#0e2a34]">{it.practica}</td>
                  <td className="py-2.5 px-4 font-mono text-[12px] text-[#556a74]">{it.calculo}</td>
                  <td className="py-2.5 px-4 text-right font-mono tabular-nums text-[#4c616b] whitespace-nowrap">
                    {formatARSAuto(it.actual)}
                  </td>
                  <td className="py-2.5 px-4 text-right font-mono tabular-nums font-semibold text-[#0e2a34] whitespace-nowrap">
                    {formatARSAuto(it.proyectado)}
                  </td>
                  <td className="py-2.5 px-4 text-right whitespace-nowrap">
                    <StatusLabel tone={it.variacionPct > 0 ? 'green' : 'slate'}>
                      {it.variacionPct > 0 ? `+${it.variacionPct.toFixed(1).replace('.', ',')} %` : 'Sin cambio'}
                    </StatusLabel>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Notices */}
      <div className="space-y-2.5 mb-5">
        <InlineCallout
          tone="warning"
          title="5 prácticas no tienen valor vigente."
          action={
            <button
              type="button"
              onClick={() => setShowMissing5((v) => !v)}
              className="text-[12.5px] font-semibold underline cursor-pointer whitespace-nowrap"
            >
              {showMissing5 ? 'Ocultar' : 'Ver las 5'}
            </button>
          }
        >
          Quedan fuera del aumento si no las completás o excluís con motivo.
        </InlineCallout>

        {showMissing5 && (
          <div className="rounded-md border border-[#eed6a4] bg-[#fffcf4] px-4 py-3 text-[12.5px] text-[#5c3c09]">
            GO-LAB-0912 · GO-IMG-0501 · GO-CAR-0118 · GO-QUI-0204 · GO-MED-0331 (pendientes de valorización inicial).
          </div>
        )}

        {isRetroactive ? (
          <div className="rounded-lg border border-[#ebcbcb] bg-[#fdeded] p-4 space-y-2 text-[13px] text-[#7a1e1e]">
            <div>
              <strong>Vigencia retroactiva detectada ({formatDateAR(vigenciaDesde)}).</strong> Períodos ya facturados alcanzados: Marzo 2027, Abril 2027. Indicá el motivo obligatorio:
            </div>
            <input
              type="text"
              value={motivoRetro}
              onChange={(e) => setMotivoRetro(e.target.value)}
              placeholder="Ej: Acta paritaria firmada con fecha retroactiva..."
              className="w-full bg-white border border-[#dcaaaa] rounded-md px-3 py-1.5 text-[#0e2a34]"
            />
          </div>
        ) : (
          <InlineCallout tone="info" title="Sin retroactividad.">
            La vigencia ({formatDateAR(vigenciaDesde)}) es posterior a hoy. Los valores vigentes no cambian hasta la aprobación.
          </InlineCallout>
        )}

        {exceedsThreshold && (
          <InlineCallout tone="warning" title="Supera el umbral configurado.">
            La variación ({porcentaje} %) supera el {state.config.umbralAprobacionGoPct} %: requiere aprobación adicional de <strong>Gerencia GO</strong>.
          </InlineCallout>
        )}

        {isSamePreparer && !approved && (
          <InlineCallout tone="error" title="Separación de funciones (CU-04):">
            Tu rol actual ({activeRole.userName}) preparó este aumento, por lo que no puede aprobarlo. Cambiá a <strong>Responsable de Convenios</strong> o <strong>Gerencia GO</strong>.
          </InlineCallout>
        )}
      </div>

      {/* Actions */}
      <div className="flex flex-wrap items-center justify-end gap-2.5">
        <PrimaryButton variant="secondary" onClick={handleExport}>
          <Download className="w-3.5 h-3.5" />
          Exportar vista previa
        </PrimaryButton>
        {approved ? (
          <PrimaryButton onClick={() => navigate('P-14')}>
            Ver envío en Monitor HIS
          </PrimaryButton>
        ) : (
          <PrimaryButton
            disabled={
              isSamePreparer ||
              (isRetroactive && !motivoRetro.trim()) ||
              (exceedsThreshold && !activeRole.canValidateGo) ||
              (!exceedsThreshold && !activeRole.canApproveConvenios)
            }
            onClick={() => approveMassPriceBatch(existingBatch.id)}
          >
            Aprobar y programar envío a HIS
          </PrimaryButton>
        )}
      </div>
    </div>
  );
}
