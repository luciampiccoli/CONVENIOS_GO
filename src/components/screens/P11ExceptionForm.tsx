import React, { useMemo, useState } from 'react';
import { Trash2 } from 'lucide-react';
import { useAppStore } from '../../store/useAppStore';
import type { RuleLine } from '../../types/domain';
import { formatDateAR } from '../../utils/formatters';
import {
  InlineCallout,
  PageHeader,
  PrimaryButton,
  StatusLabel,
} from '../ui/Primitives';

export function P11ExceptionForm() {
  const { state, navigate, saveBillingRule, pushToast } = useAppStore();

  const [msId, setMsId] = useState(state.selectedMsId || 'ms-go4812');
  const [financiadorId, setFinanciadorId] = useState('fin-litoral');
  const [planId, setPlanId] = useState('');
  const [efectorId, setEfectorId] = useState('ef-norte');
  const [vigenciaDesde, setVigenciaDesde] = useState('2027-07-01');
  const [vigenciaHasta, setVigenciaHasta] = useState('2027-12-31');
  const [autorizacion, setAutorizacion] = useState<'Con código interno' | 'Con código externo' | 'Sin autorización previa' | 'Presupuesto'>('Con código externo');
  const [noSeFactura, setNoSeFactura] = useState(false);
  const [closePlan, setClosePlan] = useState<{ ruleId: string; codigo: string; closeDate: string } | null>(null);
  const [addCodeValue, setAddCodeValue] = useState('');

  const [renglones, setRenglones] = useState<RuleLine[]>([
    {
      billingCode: 'MOD-RMC-02',
      descripcion: 'Módulo RM cardíaca con estrés, incluye contraste y fármaco',
      nomenclador: 'Propio GO',
      cantidad: 1,
      honorarios: 158000,
      gastos: 412000,
    },
    {
      billingCode: 'GO-MED-0219',
      descripcion: 'Monitoreo cardiológico durante el estudio',
      nomenclador: 'Propio GO',
      cantidad: 1,
      honorarios: 34000,
      gastos: 18500,
    },
  ]);

  const ms = state.medicalServices.find((m) => m.id === msId) || state.medicalServices[0];
  const planesFinanciador = state.planes.filter((p) => p.financiadorId === financiadorId);
  const activeBillingCodes = state.billingCodes.filter((b) => b.estado === 'Activo'); // CU-03: inactive excluded

  // Real-time overlap detection against existing exceptions
  const overlappingRule = useMemo(() => {
    return state.billingRules.find((r) => {
      if (r.esBase || r.msId !== msId) return false;
      if (closePlan && r.id === closePlan.ruleId) return false;
      const sameFin = (r.financiadorId || '') === financiadorId;
      const samePlan = (r.planId || '') === planId;
      const sameEf = (r.efectorId || '') === efectorId;
      if (!sameFin || !samePlan || !sameEf) return false;
      const rEnd = r.vigenciaHasta || '9999-12-31';
      const newEnd = vigenciaHasta || '9999-12-31';
      return vigenciaDesde <= rEnd && newEnd >= r.vigenciaDesde;
    });
  }, [state.billingRules, msId, financiadorId, planId, efectorId, vigenciaDesde, vigenciaHasta, closePlan]);

  // Compute day before vigenciaDesde
  const prevDay = useMemo(() => {
    const dt = new Date(`${vigenciaDesde}T12:00:00`);
    dt.setDate(dt.getDate() - 1);
    return dt.toISOString().split('T')[0];
  }, [vigenciaDesde]);

  // Determine precedence slot (1..4)
  const precedenceSlot = efectorId && planId ? 1 : efectorId ? 2 : planId ? 3 : 4;

  const handleCopyBase = () => {
    const base = state.billingRules.find((r) => r.msId === msId && r.esBase);
    if (!base) {
      pushToast('Esta práctica aún no tiene regla base.', 'warning');
      return;
    }
    setRenglones(base.renglones.map((l) => ({ ...l })));
    pushToast('Renglones copiados desde la regla base.');
  };

  const handleAddLine = () => {
    const bc = activeBillingCodes.find((b) => b.codigo === addCodeValue);
    if (!bc) return;
    if (renglones.some((r) => r.billingCode === bc.codigo)) {
      pushToast('Ese Billing Code ya está agregado en la regla.', 'warning');
      return;
    }
    setRenglones((prev) => [
      ...prev,
      {
        billingCode: bc.codigo,
        descripcion: bc.descripcion,
        nomenclador: bc.nomenclador,
        cantidad: 1,
        honorarios: bc.honorariosBase,
        gastos: bc.gastosBase,
      },
    ]);
    setAddCodeValue('');
  };

  const handleSave = () => {
    if (overlappingRule) return;
    const nextCode = `EX-0${102 + state.billingRules.filter((r) => !r.esBase).length}`;
    saveBillingRule(
      {
        msId,
        esBase: false,
        codigoRegla: nextCode,
        financiadorId,
        planId: planId || undefined,
        efectorId: efectorId || undefined,
        vigenciaDesde,
        vigenciaHasta: vigenciaHasta || undefined,
        version: 1,
        autorizacion,
        noSeFactura,
        descripcionCorta: noSeFactura
          ? 'No se factura en este contexto'
          : renglones.map((r) => r.billingCode).join(' + '),
        renglones: noSeFactura ? [] : renglones,
        estado: 'Vigente',
      },
      closePlan?.ruleId,
      closePlan?.closeDate
    );
    setClosePlan(null);
    navigate('P-13', { msId });
  };

  return (
    <div>
      <PageHeader
        title="Nueva excepción de facturación"
        subtitle={`${ms.nombre} · ${ms.codigo}`}
        actions={
          <PrimaryButton variant="secondary" onClick={() => navigate('P-06', { msId })}>
            Volver a la ficha
          </PrimaryButton>
        }
      />

      <div className="bg-white rounded-lg border border-[#dce3e6] p-5 space-y-5">
        {/* Context fields */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-[13px]">
          <label className="block sm:col-span-3">
            <span className="text-[12px] font-medium text-[#4c616b]">Medical Service</span>
            <select
              value={msId}
              onChange={(e) => setMsId(e.target.value)}
              className="mt-1 w-full border border-[#cbd5da] rounded-md px-3 py-2 bg-white"
            >
              {state.medicalServices.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.codigo} · {item.nombre}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="text-[12px] font-medium text-[#4c616b]">Financiador *</span>
            <select
              value={financiadorId}
              onChange={(e) => {
                setFinanciadorId(e.target.value);
                setPlanId('');
                setClosePlan(null);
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
              onChange={(e) => {
                setPlanId(e.target.value);
                setClosePlan(null);
              }}
              className="mt-1 w-full border border-[#cbd5da] rounded-md px-3 py-2 bg-white"
            >
              <option value="">Todos (vacío)</option>
              {planesFinanciador.map((p) => (
                <option key={p.id} value={p.id}>{p.nombre}</option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="text-[12px] font-medium text-[#4c616b]">Efector</span>
            <select
              value={efectorId}
              onChange={(e) => {
                setEfectorId(e.target.value);
                setClosePlan(null);
              }}
              className="mt-1 w-full border border-[#cbd5da] rounded-md px-3 py-2 bg-white"
            >
              <option value="">Todos (vacío)</option>
              {state.efectores.map((ef) => (
                <option key={ef.id} value={ef.id}>{ef.nombre}</option>
              ))}
            </select>
          </label>

          <label className="block">
            <span className="text-[12px] font-medium text-[#4c616b]">Vigencia desde *</span>
            <input
              type="date"
              value={vigenciaDesde}
              onChange={(e) => {
                setVigenciaDesde(e.target.value);
                setClosePlan(null);
              }}
              className="mt-1 w-full border border-[#cbd5da] rounded-md px-3 py-2 font-mono"
            />
          </label>
          <label className="block">
            <span className="text-[12px] font-medium text-[#4c616b]">Vigencia hasta</span>
            <input
              type="date"
              value={vigenciaHasta}
              onChange={(e) => setVigenciaHasta(e.target.value)}
              className="mt-1 w-full border border-[#cbd5da] rounded-md px-3 py-2 font-mono"
            />
          </label>
          <label className="block">
            <span className="text-[12px] font-medium text-[#4c616b]">Autorización</span>
            <select
              value={autorizacion}
              onChange={(e) => setAutorizacion(e.target.value as typeof autorizacion)}
              className="mt-1 w-full border border-[#cbd5da] rounded-md px-3 py-2 bg-white"
            >
              <option value="Con código externo">Con código externo</option>
              <option value="Con código interno">Con código interno</option>
              <option value="Sin autorización previa">Sin autorización previa</option>
              <option value="Presupuesto">Presupuesto</option>
            </select>
          </label>
        </div>

        {/* Overlap detection alert (CU-03!) */}
        {overlappingRule && (
          <InlineCallout
            tone="error"
            title={`Se superpone con la excepción ${overlappingRule.codigoRegla || overlappingRule.id}.`}
            action={
              <>
                <PrimaryButton
                  variant="primary"
                  className="py-1.5 px-3 text-[12px]"
                  onClick={() =>
                    setClosePlan({
                      ruleId: overlappingRule.id,
                      codigo: overlappingRule.codigoRegla || overlappingRule.id,
                      closeDate: prevDay,
                    })
                  }
                >
                  Cerrar {overlappingRule.codigoRegla || 'anterior'} el {formatDateAR(prevDay)}
                </PrimaryButton>
                <PrimaryButton
                  variant="secondary"
                  className="py-1.5 px-3 text-[12px]"
                  onClick={() => navigate('P-06', { msId })}
                >
                  Ver {overlappingRule.codigoRegla}
                </PrimaryButton>
              </>
            }
          >
            Misma combinación, vigente del {formatDateAR(overlappingRule.vigenciaDesde)} al{' '}
            {formatDateAR(overlappingRule.vigenciaHasta)}. No se puede guardar hasta resolverlo.
          </InlineCallout>
        )}

        {closePlan && (
          <InlineCallout tone="success" title={`Cierre programado:`}>
            Al guardar, <strong>{closePlan.codigo}</strong> cerrará su vigencia el{' '}
            <strong className="font-mono">{formatDateAR(closePlan.closeDate)}</strong> y la nueva regla aplicará desde el{' '}
            <strong className="font-mono">{formatDateAR(vigenciaDesde)}</strong>.
          </InlineCallout>
        )}

        {/* Rule type and lines */}
        <div className="pt-2 border-t border-[#e8eef1]">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
            <div>
              <h2 className="font-display text-[14px] font-bold text-[#0e2a34]">Tipo de regla y renglones</h2>
              <div className="mt-1.5 flex flex-wrap items-center gap-4 text-[13px]">
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    checked={!noSeFactura}
                    onChange={() => setNoSeFactura(false)}
                    className="accent-[#0b6e75]"
                  />
                  Se factura con los Billing Codes de abajo
                </label>
                <label className="inline-flex items-center gap-2 cursor-pointer">
                  <input
                    type="radio"
                    checked={noSeFactura}
                    onChange={() => setNoSeFactura(true)}
                    className="accent-[#0b6e75]"
                  />
                  No se factura / sin cobertura
                </label>
              </div>
            </div>
            <PrimaryButton variant="secondary" className="py-1.5 px-3 text-[12px]" onClick={handleCopyBase}>
              Copiar regla base
            </PrimaryButton>
          </div>

          {!noSeFactura && (
            <>
              <div className="border border-[#dce3e6] rounded-md overflow-hidden mb-3">
                <table className="w-full text-left border-collapse text-[13px]">
                  <thead>
                    <tr className="bg-[#f8fafb] border-b border-[#e4eaed] text-[11.5px] font-semibold text-[#566b75]">
                      <th className="py-2 px-3">Billing Code</th>
                      <th className="py-2 px-3">Descripción</th>
                      <th className="py-2 px-3 text-right w-20">Cant.</th>
                      <th className="py-2 px-3 text-right w-20">Quitar</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#edf1f3]">
                    {renglones.map((l, idx) => (
                      <tr key={l.billingCode}>
                        <td className="py-2 px-3 font-mono text-[12px] font-semibold text-[#0e2a34]">{l.billingCode}</td>
                        <td className="py-2 px-3 text-[#3a4f59]">{l.descripcion}</td>
                        <td className="py-2 px-3 text-right">
                          <input
                            type="number"
                            min={1}
                            value={l.cantidad}
                            onChange={(e) =>
                              setRenglones((prev) =>
                                prev.map((r, i) =>
                                  i === idx ? { ...r, cantidad: Math.max(1, Number(e.target.value) || 1) } : r
                                )
                              )
                            }
                            className="w-16 text-right border border-[#cbd5da] rounded px-2 py-1 font-mono text-[12px]"
                          />
                        </td>
                        <td className="py-2 px-3 text-right">
                          <button
                            type="button"
                            onClick={() => setRenglones((prev) => prev.filter((_, i) => i !== idx))}
                            className="text-[#992222] hover:opacity-75 cursor-pointer"
                            aria-label="Quitar renglón"
                          >
                            <Trash2 className="w-4 h-4 inline" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={addCodeValue}
                  onChange={(e) => setAddCodeValue(e.target.value)}
                  className="text-[12.5px] bg-white border border-[#cbd5da] rounded-md px-3 py-1.5 flex-1 min-w-[240px]"
                >
                  <option value="">Buscar en catálogo de Billing Codes activos (inactivos excluidos)...</option>
                  {activeBillingCodes.map((bc) => (
                    <option key={bc.id} value={bc.codigo}>
                      {bc.codigo} · {bc.descripcion}
                    </option>
                  ))}
                </select>
                <PrimaryButton variant="secondary" className="py-1.5 px-3 text-[12px]" disabled={!addCodeValue} onClick={handleAddLine}>
                  Sumar renglón
                </PrimaryButton>
              </div>
            </>
          )}
        </div>

        {/* Precedence visualizer */}
        <div className="pt-3 border-t border-[#e8eef1]">
          <div className="text-[12px] font-semibold text-[#0e2a34] mb-2">Dónde queda en la precedencia</div>
          <div className="flex flex-wrap items-center gap-2 text-[12px]">
            {[
              { id: 1, label: '1. Efector + plan' },
              { id: 2, label: '2. Efector' },
              { id: 3, label: '3. Plan' },
              { id: 4, label: '4. Financiador' },
              { id: 5, label: 'Regla base' },
            ].map((node, idx) => (
              <React.Fragment key={node.id}>
                {idx > 0 && <span className="text-[#9cb0b8]">›</span>}
                {node.id === precedenceSlot ? (
                  <StatusLabel tone="green">{node.label} (esta regla)</StatusLabel>
                ) : (
                  <span className="px-2 py-0.5 rounded bg-[#f1f4f6] text-[#5e737d] border border-[#dce3e6]">
                    {node.label}
                  </span>
                )}
              </React.Fragment>
            ))}
          </div>
        </div>

        {/* Footer actions */}
        <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2">
          <PrimaryButton variant="secondary" onClick={() => navigate('P-13', { msId })}>
            Probar en el simulador
          </PrimaryButton>
          <PrimaryButton
            disabled={Boolean(overlappingRule) || (!noSeFactura && renglones.length === 0)}
            onClick={handleSave}
          >
            Guardar y probar en simulador
          </PrimaryButton>
        </div>
      </div>
    </div>
  );
}
