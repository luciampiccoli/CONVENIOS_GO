import React, { useState } from 'react';
import { useAppStore } from '../../store/useAppStore';
import { formatDateAR } from '../../utils/formatters';
import { PageHeader, PrimaryButton, StatusLabel } from '../ui/Primitives';

type Tab = 'basicos' | 'facturacion' | 'homologacion' | 'logica' | 'historial';

export function P06MsDetail() {
  const { state, navigate, getEfectorName, getFinanciadorName } = useAppStore();
  const [tab, setTab] = useState<Tab>('facturacion');

  const ms =
    state.medicalServices.find((m) => m.id === state.selectedMsId) || state.medicalServices[0];

  const baseRule = state.billingRules.find((r) => r.msId === ms.id && r.esBase);
  const exceptions = state.billingRules.filter((r) => r.msId === ms.id && !r.esBase);
  const homologados = ms.operativaPorEfector.filter((o) => o.estadoHomologacion === 'Homologado');

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <span className="text-[12px] text-[#5c707a]">Medical Service:</span>
        <select
          value={ms.id}
          onChange={(e) => navigate('P-06', { msId: e.target.value })}
          className="text-[13px] font-medium bg-white border border-[#cbd5da] rounded-md px-3 py-1.5 text-[#0e2a34] cursor-pointer"
        >
          {state.medicalServices.map((item) => (
            <option key={item.id} value={item.id}>
              {item.codigo} · {item.nombre}
            </option>
          ))}
        </select>
      </div>

      <PageHeader
        title={ms.nombre}
        meta={
          <>
            <span className="font-mono font-medium text-[#0e2a34]">{ms.codigo}</span>
            <span aria-hidden="true">·</span>
            <span>{ms.tipoPrestacion}</span>
            <span aria-hidden="true">·</span>
            <span>{ms.categoria}</span>
            <span aria-hidden="true">·</span>
            <span>{ms.servicioPropio ? 'Servicio propio' : 'Derivado'}</span>
            <span aria-hidden="true">·</span>
            <span>{ms.nomenclada ? 'Nomenclada' : 'No nomenclada'}</span>
          </>
        }
        actions={
          <>
            <StatusLabel tone={ms.estado === 'Activo' ? 'green' : 'slate'}>{ms.estado}</StatusLabel>
            <PrimaryButton variant="secondary" onClick={() => navigate('P-13', { msId: ms.id })}>
              Simular facturación
            </PrimaryButton>
          </>
        }
      />

      {/* Tabs */}
      <div className="border-b border-[#dce3e6] mb-5 flex items-center gap-1 overflow-x-auto">
        {(
          [
            ['basicos', 'Datos básicos'],
            ['facturacion', 'Facturación'],
            ['homologacion', `Homologación (${homologados.length} de 7)`],
            ['logica', 'Lógica operativa'],
            ['historial', 'Historial'],
          ] as [Tab, string][]
        ).map(([id, label]) => (
          <button
            key={id}
            type="button"
            onClick={() => setTab(id)}
            className={`px-3.5 py-2.5 text-[13px] font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              tab === id
                ? 'border-[#0b6e75] text-[#0b5c63]'
                : 'border-transparent text-[#586d77] hover:text-[#0e2a34]'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'facturacion' && (
        <div className="space-y-6">
          {/* Regla base */}
          <section>
            <div className="flex items-center justify-between mb-2.5">
              <h2 className="font-display text-[14.5px] font-bold text-[#0e2a34]">
                Regla base MS ↔ BC · versión {baseRule?.version || 1}, desde {formatDateAR(baseRule?.vigenciaDesde || ms.vigenciaDesde)}
              </h2>
              <PrimaryButton variant="secondary" className="py-1.5 px-3 text-[12px]" onClick={() => navigate('P-11', { msId: ms.id })}>
                Gestionar reglas
              </PrimaryButton>
            </div>
            <div className="bg-white rounded-lg border border-[#dce3e6] overflow-hidden">
              <table className="w-full text-left border-collapse text-[13px]">
                <thead>
                  <tr className="border-b border-[#e4eaed] bg-[#f8fafb] text-[11.5px] font-semibold text-[#566b75]">
                    <th className="py-2 px-4 w-10">#</th>
                    <th className="py-2 px-4">Billing Code</th>
                    <th className="py-2 px-4">Descripción</th>
                    <th className="py-2 px-4">Nomenclador</th>
                    <th className="py-2 px-4 text-right">Cant.</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#edf1f3]">
                  {!baseRule || baseRule.renglones.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-4 px-4 text-[#637781]">
                        Esta práctica aún no tiene regla base de facturación cargada.
                      </td>
                    </tr>
                  ) : (
                    baseRule.renglones.map((l, idx) => (
                      <tr key={l.billingCode}>
                        <td className="py-2.5 px-4 font-mono text-[#6a7e88] tabular-nums">{idx + 1}</td>
                        <td className="py-2.5 px-4 font-mono text-[12px] font-medium text-[#0e2a34]">{l.billingCode}</td>
                        <td className="py-2.5 px-4 text-[#0e2a34]">{l.descripcion}</td>
                        <td className="py-2.5 px-4 text-[#556a74]">{l.nomenclador}</td>
                        <td className="py-2.5 px-4 text-right font-mono tabular-nums">{l.cantidad}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>

          {/* Excepciones */}
          <section>
            <div className="flex items-center justify-between mb-2.5">
              <h2 className="font-display text-[14.5px] font-bold text-[#0e2a34]">
                Excepciones vigentes ({exceptions.length})
              </h2>
              <PrimaryButton className="py-1.5 px-3 text-[12px]" onClick={() => navigate('P-11', { msId: ms.id })}>
                Nueva excepción
              </PrimaryButton>
            </div>
            <div className="bg-white rounded-lg border border-[#dce3e6] overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-[13px]">
                  <thead>
                    <tr className="border-b border-[#e4eaed] bg-[#f8fafb] text-[11.5px] font-semibold text-[#566b75]">
                      <th className="py-2 px-4">Código</th>
                      <th className="py-2 px-4">Financiador</th>
                      <th className="py-2 px-4">Plan</th>
                      <th className="py-2 px-4">Efector</th>
                      <th className="py-2 px-4">Qué se factura</th>
                      <th className="py-2 px-4 whitespace-nowrap">Vigencia</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#edf1f3]">
                    {exceptions.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="py-4 px-4 text-[#637781]">
                          Sin excepciones definidas. Se aplica la regla base en todos los financiadores.
                        </td>
                      </tr>
                    ) : (
                      exceptions.map((ex) => (
                        <tr key={ex.id}>
                          <td className="py-2.5 px-4 font-mono text-[12px] font-medium text-[#0b5c63]">
                            {ex.codigoRegla || ex.id}
                          </td>
                          <td className="py-2.5 px-4 text-[#0e2a34]">
                            {ex.financiadorId ? getFinanciadorName(ex.financiadorId) : 'Todos'}
                          </td>
                          <td className="py-2.5 px-4 text-[#4c616b]">
                            {ex.planId ? state.planes.find((p) => p.id === ex.planId)?.nombre : 'Todos'}
                          </td>
                          <td className="py-2.5 px-4 text-[#4c616b]">
                            {ex.efectorId ? getEfectorName(ex.efectorId) : 'Todos'}
                          </td>
                          <td className="py-2.5 px-4 text-[#0e2a34]">
                            {ex.noSeFactura
                              ? 'No se factura / sin cobertura'
                              : ex.renglones.map((r) => `${r.cantidad} × ${r.billingCode}`).join(' + ')}
                          </td>
                          <td className="py-2.5 px-4 font-mono text-[12px] text-[#4c616b] tabular-nums whitespace-nowrap">
                            {formatDateAR(ex.vigenciaDesde)} al {formatDateAR(ex.vigenciaHasta)}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </section>

          {/* Realizan esta práctica */}
          <section>
            <h2 className="font-display text-[14.5px] font-bold text-[#0e2a34] mb-2.5">
              Realizan esta práctica
            </h2>
            <div className="bg-white rounded-lg border border-[#dce3e6] overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-[13px]">
                  <thead>
                    <tr className="border-b border-[#e4eaed] bg-[#f8fafb] text-[11.5px] font-semibold text-[#566b75]">
                      <th className="py-2 px-4">Efector</th>
                      <th className="py-2 px-4">Código local</th>
                      <th className="py-2 px-4">Informe</th>
                      <th className="py-2 px-4">Turnos</th>
                      <th className="py-2 px-4">Resultados</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#edf1f3]">
                    {homologados.map((op) => (
                      <tr key={op.efectorId}>
                        <td className="py-2.5 px-4 font-medium text-[#0e2a34]">{getEfectorName(op.efectorId)}</td>
                        <td className="py-2.5 px-4 font-mono text-[12px]">{op.codigoLocal}</td>
                        <td className="py-2.5 px-4 text-[#4c616b]">{op.informe}</td>
                        <td className="py-2.5 px-4 text-[#4c616b]">{op.turnos}</td>
                        <td className="py-2.5 px-4 text-[#4c616b]">{op.resultados}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </section>
        </div>
      )}

      {tab === 'basicos' && (
        <div className="bg-white rounded-lg border border-[#dce3e6] p-5 grid grid-cols-1 md:grid-cols-2 gap-4 text-[13px]">
          {[
            ['Código corporativo', ms.codigo],
            ['Abreviatura', ms.abreviatura],
            ['Categoría', ms.categoria],
            ['Subcategoría', ms.subcategoria],
            ['Fase de homologación', ms.fase === 0 ? 'Sin fase' : `Fase ${ms.fase}`],
            ['Condición de convenio', ms.condicionConvenio],
            ['Servicio', ms.servicioPropio ? 'Propio' : 'Derivado'],
            ['Vigencia desde', formatDateAR(ms.vigenciaDesde)],
          ].map(([k, v]) => (
            <div key={k} className="border-b border-[#edf1f3] pb-2.5">
              <div className="text-[11.5px] font-medium text-[#60757f]">{k}</div>
              <div className="font-medium text-[#0e2a34] mt-0.5">{v}</div>
            </div>
          ))}
        </div>
      )}

      {(tab === 'homologacion' || tab === 'logica') && (
        <div className="bg-white rounded-lg border border-[#dce3e6] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-[13px]">
              <thead>
                <tr className="border-b border-[#e4eaed] bg-[#f8fafb] text-[11.5px] font-semibold text-[#566b75]">
                  <th className="py-2.5 px-4">Efector</th>
                  <th className="py-2.5 px-4">Estado</th>
                  <th className="py-2.5 px-4">Código local</th>
                  <th className="py-2.5 px-4">Equipamiento</th>
                  <th className="py-2.5 px-4">Informe / Turnos</th>
                  <th className="py-2.5 px-4">Consentimiento</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#edf1f3]">
                {ms.operativaPorEfector.map((op) => (
                  <tr key={op.efectorId}>
                    <td className="py-2.5 px-4 font-medium text-[#0e2a34]">{getEfectorName(op.efectorId)}</td>
                    <td className="py-2.5 px-4">
                      <StatusLabel
                        tone={
                          op.estadoHomologacion === 'Homologado'
                            ? 'green'
                            : op.estadoHomologacion === 'No realiza'
                            ? 'slate'
                            : 'amber'
                        }
                      >
                        {op.estadoHomologacion}
                      </StatusLabel>
                    </td>
                    <td className="py-2.5 px-4 font-mono text-[12px]">{op.codigoLocal || '—'}</td>
                    <td className="py-2.5 px-4 text-[#4c616b]">{op.equipamiento || '—'}</td>
                    <td className="py-2.5 px-4 text-[#4c616b]">{op.informe} · {op.turnos}</td>
                    <td className="py-2.5 px-4 text-[#4c616b]">{op.consentimiento ? 'Exige firma' : 'No exige'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'historial' && (
        <div className="bg-white rounded-lg border border-[#dce3e6] divide-y divide-[#edf1f3] text-[13px]">
          {exceptions.map((ex) => (
            <div key={ex.id} className="p-4 flex flex-col gap-0.5">
              <div className="font-semibold text-[#0e2a34]">
                Excepción {ex.codigoRegla} (v{ex.version}) · cargada el {formatDateAR(ex.registradaEl)} por {ex.registradaPor}
              </div>
              <div className="text-[#4d626c]">
                Vigencia {formatDateAR(ex.vigenciaDesde)} al {formatDateAR(ex.vigenciaHasta)} — {ex.descripcionCorta}
              </div>
            </div>
          ))}
          {baseRule && (
            <div className="p-4 flex flex-col gap-0.5">
              <div className="font-semibold text-[#0e2a34]">
                Regla base (v{baseRule.version}) · cargada el {formatDateAR(baseRule.registradaEl)} por {baseRule.registradaPor}
              </div>
              <div className="text-[#4d626c]">
                {baseRule.renglones.length} renglones · Vigencia desde {formatDateAR(baseRule.vigenciaDesde)}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
