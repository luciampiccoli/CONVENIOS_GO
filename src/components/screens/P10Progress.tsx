import React, { useState } from 'react';
import { Download } from 'lucide-react';
import { P10_BASELINE } from '../../data/seedData';
import { useAppStore } from '../../store/useAppStore';
import type { CategoriaMs } from '../../types/domain';
import { exportToCSV, formatPctAR } from '../../utils/formatters';
import { InlineCallout, PageHeader, PrimaryButton } from '../ui/Primitives';

function cellColor(pct: number): { bar: string; text: string; bg: string } {
  if (pct >= 100) return { bar: 'bg-[#15803d]', text: 'text-[#145e32]', bg: 'bg-[#ecf8f0]' };
  if (pct >= 80) return { bar: 'bg-[#4d9a3f]', text: 'text-[#285e20]', bg: 'bg-[#f4faee]' };
  if (pct >= 50) return { bar: 'bg-[#d4961a]', text: 'text-[#7c5206]', bg: 'bg-[#fef7e6]' };
  return { bar: 'bg-[#c23b3b]', text: 'text-[#8c2020]', bg: 'bg-[#fdf0f0]' };
}

export function P10Progress() {
  const { state, navigate } = useAppStore();
  const [viewMode, setViewMode] = useState<'categoria' | 'fase' | 'regla_base'>('categoria');

  const cols: { key: 'radiografias' | 'ecografias' | 'tomografias' | 'resonancias'; label: CategoriaMs; totalMaestro: number; fase: 1 | 2 }[] = [
    { key: 'radiografias', label: 'Radiografías', totalMaestro: 64, fase: 1 },
    { key: 'ecografias', label: 'Ecografías', totalMaestro: 60, fase: 1 },
    { key: 'tomografias', label: 'Tomografías', totalMaestro: 50, fase: 2 },
    { key: 'resonancias', label: 'Resonancias', totalMaestro: 34, fase: 2 },
  ];

  const handleExport = () => {
    exportToCSV(
      'avance_homologaciones_por_fase.csv',
      ['Institución', ...cols.map((c) => c.label), 'Total'],
      state.efectores.map((ef) => {
        const b = P10_BASELINE[ef.id];
        let doneSum = 0;
        let totSum = 0;
        const cells = cols.map((c) => {
          const item = b[c.key];
          if (!item) return 'No aplica';
          doneSum += item.done;
          totSum += item.total;
          return `${formatPctAR((item.done / item.total) * 100)} (${item.done}/${item.total})`;
        });
        return [ef.nombre, ...cells, `${formatPctAR((doneSum / totSum) * 100)} (${doneSum}/${totSum})`];
      })
    );
  };

  const renderProgressCell = (
    item: { done: number; total: number } | null,
    efectorId: string,
    categoria: CategoriaMs
  ) => {
    if (!item) {
      return (
        <div className="h-full flex items-center justify-center rounded bg-[#f1f4f6] py-3 text-[12px] text-[#6d8089]">
          No aplica
        </div>
      );
    }
    const pct = (item.done / item.total) * 100;
    const tone = cellColor(pct);
    return (
      <button
        type="button"
        onClick={() =>
          navigate('P-08', {
            matrixFilter: { efectorId, categoria, soloPendientes: pct < 100 },
          })
        }
        className={`w-full text-center rounded px-2.5 py-2 transition-opacity hover:opacity-85 cursor-pointer ${tone.bg}`}
      >
        <div className={`font-mono text-[12.5px] font-bold tabular-nums ${tone.text}`}>
          {formatPctAR(pct)}
        </div>
        <div className="w-full h-1.5 bg-white/80 rounded-full overflow-hidden my-1">
          <div className={`h-full ${tone.bar}`} style={{ width: `${Math.min(100, pct)}%` }} />
        </div>
        <div className="font-mono text-[11px] text-[#4c616b] tabular-nums">
          {item.done}/{item.total}
        </div>
      </button>
    );
  };

  const generalTotals = cols.map((c) => {
    let done = 0;
    let total = 0;
    state.efectores.forEach((ef) => {
      const it = P10_BASELINE[ef.id][c.key];
      if (it) {
        done += it.done;
        total += it.total;
      }
    });
    return { done, total };
  });

  const grandDone = generalTotals.reduce((s, x) => s + x.done, 0);
  const grandTotal = generalTotals.reduce((s, x) => s + x.total, 0);

  return (
    <div>
      <PageHeader
        title="Avance de homologaciones (Medical Services)"
        subtitle="Avance = prácticas homologadas ÷ (prácticas de la categoría − marcadas «No realiza»). Un clic en cualquier celda abre sus pendientes en la matriz."
        actions={
          <PrimaryButton variant="secondary" onClick={handleExport}>
            <Download className="w-3.5 h-3.5" />
            CSV
          </PrimaryButton>
        }
      />

      {/* Mode selector buttons (segmented controls) */}
      <div className="flex flex-wrap items-center gap-2 mb-5">
        <div className="inline-flex items-center p-1 bg-[#e8eef1] rounded-lg gap-1">
          {(
            [
              ['categoria', 'Por categoría'],
              ['fase', 'Por fase'],
              ['regla_base', 'Avance regla base'],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setViewMode(id)}
              className={`px-3.5 py-1.5 text-[12.5px] font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                viewMode === id
                  ? 'bg-white text-[#0e2a34] shadow-sm'
                  : 'text-[#506570] hover:text-[#0e2a34]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
        <span className="text-[12px] text-[#5e737d] ml-2">
          Fases 1 y 2 activas
        </span>
      </div>

      {viewMode === 'categoria' && (
        <div className="bg-white rounded-lg border border-[#dce3e6] overflow-hidden mb-5">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[780px]">
              <thead>
                <tr className="border-b border-[#e4eaed] bg-[#f8fafb] text-[11.5px] font-semibold text-[#566b75]">
                  <th className="py-3 px-4">Institución</th>
                  {cols.map((c) => (
                    <th key={c.key} className="py-3 px-2.5 text-center">
                      <div>{c.label}</div>
                      <div className="font-normal text-[#728690]">{c.totalMaestro} prácticas</div>
                    </th>
                  ))}
                  <th className="py-3 px-3 text-center">Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#edf1f3]">
                {state.efectores.map((ef) => {
                  const b = P10_BASELINE[ef.id];
                  const rowDone = cols.reduce((s, c) => s + (b[c.key]?.done || 0), 0);
                  const rowTot = cols.reduce((s, c) => s + (b[c.key]?.total || 0), 0);
                  return (
                    <tr key={ef.id}>
                      <td className="py-2.5 px-4 font-semibold text-[13px] text-[#0e2a34] whitespace-nowrap">
                        {ef.nombre}
                      </td>
                      {cols.map((c) => (
                        <td key={c.key} className="py-2 px-1.5">
                          {renderProgressCell(b[c.key], ef.id, c.label)}
                        </td>
                      ))}
                      <td className="py-2 px-2">
                        {renderProgressCell({ done: rowDone, total: rowTot }, ef.id, 'Radiografías')}
                      </td>
                    </tr>
                  );
                })}
                <tr className="bg-[#f8fafb] border-t-2 border-[#dce3e6]">
                  <td className="py-3 px-4 font-bold text-[13px] text-[#0e2a34]">General</td>
                  {generalTotals.map((gt, idx) => (
                    <td key={cols[idx].key} className="py-2 px-1.5">
                      {renderProgressCell(gt, 'ef-norte', cols[idx].label)}
                    </td>
                  ))}
                  <td className="py-2 px-2">
                    {renderProgressCell({ done: grandDone, total: grandTotal }, 'ef-norte', 'Radiografías')}
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      )}

      {viewMode === 'fase' && (
        <div className="bg-white rounded-lg border border-[#dce3e6] overflow-hidden mb-5">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#e4eaed] bg-[#f8fafb] text-[11.5px] font-semibold text-[#566b75]">
                <th className="py-3 px-4">Institución</th>
                <th className="py-3 px-4 text-center">Fase 1 (Radiografías + Ecografías)</th>
                <th className="py-3 px-4 text-center">Fase 2 (Tomografías + Resonancias)</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#edf1f3]">
              {state.efectores.map((ef) => {
                const b = P10_BASELINE[ef.id];
                const f1Done = (b.radiografias?.done || 0) + (b.ecografias?.done || 0);
                const f1Tot = (b.radiografias?.total || 0) + (b.ecografias?.total || 0);
                const f2Done = (b.tomografias?.done || 0) + (b.resonancias?.done || 0);
                const f2Tot = (b.tomografias?.total || 0) + (b.resonancias?.total || 0);
                return (
                  <tr key={ef.id}>
                    <td className="py-2.5 px-4 font-semibold text-[13px] text-[#0e2a34]">{ef.nombre}</td>
                    <td className="py-2 px-3">{renderProgressCell({ done: f1Done, total: f1Tot }, ef.id, 'Ecografías')}</td>
                    <td className="py-2 px-3">{renderProgressCell({ done: f2Done, total: f2Tot }, ef.id, 'Tomografías')}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {viewMode === 'regla_base' && (
        <div className="bg-white rounded-lg border border-[#dce3e6] overflow-hidden mb-5">
          <table className="w-full text-left border-collapse text-[13px]">
            <thead>
              <tr className="border-b border-[#e4eaed] bg-[#f8fafb] text-[11.5px] font-semibold text-[#566b75]">
                <th className="py-2.5 px-4">Código</th>
                <th className="py-2.5 px-4">Medical Service</th>
                <th className="py-2.5 px-4">Categoría</th>
                <th className="py-2.5 px-4">Estado regla base</th>
                <th className="py-2.5 px-4 text-right">Acción</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#edf1f3]">
              {state.medicalServices.map((ms) => {
                const hasBase = state.billingRules.some((r) => r.msId === ms.id && r.esBase);
                return (
                  <tr key={ms.id}>
                    <td className="py-2.5 px-4 font-mono text-[12px] font-semibold">{ms.codigo}</td>
                    <td className="py-2.5 px-4 text-[#0e2a34]">{ms.nombre}</td>
                    <td className="py-2.5 px-4 text-[#556a74]">{ms.categoria}</td>
                    <td className="py-2.5 px-4">
                      <span className={hasBase ? 'text-[#15693d] font-semibold' : 'text-[#8c5206] font-semibold'}>
                        {hasBase ? 'Cargada' : 'Sin regla base'}
                      </span>
                    </td>
                    <td className="py-2.5 px-4 text-right">
                      <PrimaryButton
                        variant="secondary"
                        className="py-1 px-2.5 text-[12px]"
                        onClick={() => navigate(hasBase ? 'P-06' : 'P-11', { msId: ms.id })}
                      >
                        {hasBase ? 'Ver ficha' : 'Cargar regla'}
                      </PrimaryButton>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <InlineCallout tone="info" title="Qué incluye cada fase:">
        <strong>Fase 1:</strong> Radiografías · 64, Ecografías · 60.{' '}
        <strong>Fase 2:</strong> Tomografías · 50, Resonancias · 34. Referencia de colores: verde 100 %, verde claro 80–99 %, amarillo 50–79 %, rojo menos de 50 %.
      </InlineCallout>
    </div>
  );
}
