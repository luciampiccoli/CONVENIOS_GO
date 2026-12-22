import React from 'react';
import { useAppStore } from '../../store/useAppStore';
import { PageHeader } from '../ui/Primitives';

export function ConfigScreen() {
  const { state, updateConfig, updateCategoryPhase } = useAppStore();

  return (
    <div>
      <PageHeader
        title="Configuración de catálogos, fases y umbrales"
        subtitle="Parámetros operativos del sistema centralizador definidos en el RFP."
      />

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-7">
        <label className="bg-white rounded-lg border border-[#dce3e6] p-4 block text-[13px]">
          <span className="text-[12px] font-semibold text-[#0e2a34]">Alerta anticipada de vencimiento (días)</span>
          <span className="block text-[11.5px] text-[#60757f] mt-0.5">Convenios y nomencladores por vencer</span>
          <input
            type="number"
            min={15}
            max={180}
            value={state.config.alertaVencimientoDias}
            onChange={(e) => updateConfig({ alertaVencimientoDias: Number(e.target.value) || 60 })}
            className="mt-2.5 w-full border border-[#cbd5da] rounded-md px-3 py-1.5 font-mono font-semibold"
          />
        </label>

        <label className="bg-white rounded-lg border border-[#dce3e6] p-4 block text-[13px]">
          <span className="text-[12px] font-semibold text-[#0e2a34]">Umbral aprobación Gerencia GO (%)</span>
          <span className="block text-[11.5px] text-[#60757f] mt-0.5">Aumentos masivos por encima de este valor</span>
          <input
            type="number"
            min={1}
            max={50}
            value={state.config.umbralAprobacionGoPct}
            onChange={(e) => updateConfig({ umbralAprobacionGoPct: Number(e.target.value) || 15 })}
            className="mt-2.5 w-full border border-[#cbd5da] rounded-md px-3 py-1.5 font-mono font-semibold"
          />
        </label>

        <label className="bg-white rounded-lg border border-[#dce3e6] p-4 block text-[13px]">
          <span className="text-[12px] font-semibold text-[#0e2a34]">Longitud máxima nombre MS</span>
          <span className="block text-[11.5px] text-[#60757f] mt-0.5">Control de compatibilidad con los 3 HIS</span>
          <input
            type="number"
            min={30}
            max={120}
            value={state.config.longitudMaxNombreMs}
            onChange={(e) => updateConfig({ longitudMaxNombreMs: Number(e.target.value) || 60 })}
            className="mt-2.5 w-full border border-[#cbd5da] rounded-md px-3 py-1.5 font-mono font-semibold"
          />
        </label>
      </div>

      <section>
        <h2 className="font-display text-[15px] font-bold text-[#0e2a34] mb-2.5">
          Categorías, equivalencia comercial y fase de homologación
        </h2>
        <div className="bg-white rounded-lg border border-[#dce3e6] overflow-hidden">
          <table className="w-full text-left border-collapse text-[13px]">
            <thead>
              <tr className="bg-[#f8fafb] border-b border-[#e4eaed] text-[11.5px] font-semibold text-[#566b75]">
                <th className="py-2.5 px-4">Categoría asistencial</th>
                <th className="py-2.5 px-4">Equivalencia comercial</th>
                <th className="py-2.5 px-4">Fase asignada</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#edf1f3]">
              {state.config.fasesCategorias.map((fc) => (
                <tr key={fc.categoria}>
                  <td className="py-2.5 px-4 font-medium text-[#0e2a34]">{fc.categoria}</td>
                  <td className="py-2.5 px-4 text-[#4c616b]">{fc.equivalenciaComercial}</td>
                  <td className="py-2.5 px-4">
                    <select
                      value={fc.fase}
                      onChange={(e) => updateCategoryPhase(fc.categoria, Number(e.target.value) as 0 | 1 | 2)}
                      className="border border-[#cbd5da] rounded-md px-2.5 py-1 bg-white text-[12.5px] cursor-pointer"
                    >
                      <option value={1}>Fase 1</option>
                      <option value={2}>Fase 2</option>
                      <option value={0}>Sin fase</option>
                    </select>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
