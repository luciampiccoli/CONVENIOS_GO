import React, { useEffect, useMemo, useState } from 'react';
import { useAppStore } from '../../store/useAppStore';
import type { CategoriaMs } from '../../types/domain';
import { EmptyState, PageHeader, PrimaryButton, StatusLabel } from '../ui/Primitives';

const SUGGESTIONS_BY_MS: Record<string, { codigoLocal: string; descripcionLocal: string; similitud: number; motivo: string; usos: number }[]> = {
  'ms-go4207': [
    { codigoLocal: 'RMN-RODILLA', descripcionLocal: 'RMN RODILLA S/CTE', similitud: 94, motivo: 'Coincide en región, técnica y contraste', usos: 1208 },
    { codigoLocal: 'RM-ROD-01', descripcionLocal: 'RESONANCIA RODILLA DER/IZQ', similitud: 81, motivo: 'Coincide región anatómica', usos: 312 },
    { codigoLocal: 'RM-ART-S', descripcionLocal: 'RM ARTICULAR SIN CTE', similitud: 64, motivo: 'Código genérico anterior', usos: 94 },
  ],
  'ms-go4208': [
    { codigoLocal: 'RMN-HOMBRO', descripcionLocal: 'RMN HOMBRO S/CTE', similitud: 92, motivo: 'Coincide en región, técnica y contraste', usos: 840 },
    { codigoLocal: 'RM-HMB-GEN', descripcionLocal: 'RESONANCIA DE HOMBRO', similitud: 78, motivo: 'Sin especificación de contraste', usos: 118 },
  ],
};

export function P07HomologationAssistant() {
  const { state, activeRole, getEfectorName, updateMsHomologacion, navigate } = useAppStore();

  const [efectorId, setEfectorId] = useState(activeRole.efectorId || 'ef-norte');
  const [categoria, setCategoria] = useState<'Todas' | CategoriaMs>('Resonancias');
  const [soloPendientes, setSoloPendientes] = useState(true);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [suggestionIdx, setSuggestionIdx] = useState(0);
  const [manualCode, setManualCode] = useState('');

  const canEdit = activeRole.canEditMasters || activeRole.efectorId === efectorId;

  const queue = useMemo(() => {
    return state.medicalServices.filter((ms) => {
      if (categoria !== 'Todas' && ms.categoria !== categoria) return false;
      const op = ms.operativaPorEfector.find((o) => o.efectorId === efectorId);
      if (soloPendientes && op?.estadoHomologacion !== 'Pendiente') return false;
      return true;
    });
  }, [state.medicalServices, efectorId, categoria, soloPendientes]);

  const currentMs = queue[currentIdx] || queue[0];
  const suggestions = currentMs
    ? SUGGESTIONS_BY_MS[currentMs.id] || [
        {
          codigoLocal: `${currentMs.codigo}-HIS`,
          descripcionLocal: currentMs.abreviatura,
          similitud: 86,
          motivo: 'Similitud por descripción corporativa',
          usos: 215,
        },
      ]
    : [];
  const activeSuggestion = suggestions[suggestionIdx] || suggestions[0];

  const othersText = currentMs
    ? currentMs.operativaPorEfector
        .filter((o) => o.efectorId !== efectorId && o.estadoHomologacion === 'Homologado' && o.codigoLocal)
        .slice(0, 2)
        .map((o) => `${getEfectorName(o.efectorId)} ${o.codigoLocal}`)
        .join(', ')
    : '';

  const handleApprove = (customCode?: string, customDesc?: string) => {
    if (!currentMs || !canEdit) return;
    const code = customCode || activeSuggestion.codigoLocal;
    const desc = customDesc || activeSuggestion.descripcionLocal;
    updateMsHomologacion(
      currentMs.id,
      efectorId,
      {
        estadoHomologacion: 'Homologado',
        codigoLocal: code,
        descripcionLocal: desc,
        informe: 'PACS',
        turnos: 'Web',
        resultados: 'Portal Paciente',
      },
      `Homologado ${currentMs.codigo} ↔ ${code}`
    );
    setSuggestionIdx(0);
    setManualCode('');
  };

  const handleDoesNotPerform = () => {
    if (!currentMs || !canEdit) return;
    updateMsHomologacion(currentMs.id, efectorId, {
      estadoHomologacion: 'No realiza',
      codigoLocal: undefined,
    });
    setSuggestionIdx(0);
  };

  // Keyboard navigation (RFP UX requirement: uso completo con teclado)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes((e.target as HTMLElement)?.tagName)) return;
      if (e.key === 'ArrowRight') setSuggestionIdx((i) => Math.min(suggestions.length - 1, i + 1));
      if (e.key === 'ArrowLeft') setSuggestionIdx((i) => Math.max(0, i - 1));
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [suggestions.length]);

  return (
    <div>
      <PageHeader
        title="Asistente de homologación"
        subtitle="Una decisión por vez: el sistema propone la mejor coincidencia y la persona confirma."
        actions={
          <div className="flex items-center gap-2">
            <PrimaryButton variant="secondary" onClick={() => navigate('P-08')}>
              Ver matriz
            </PrimaryButton>
            <PrimaryButton variant="secondary" onClick={() => navigate('P-09')}>
              Códigos sin homologar
            </PrimaryButton>
          </div>
        }
      />

      {/* Filter bar (P-07) */}
      <div className="bg-white rounded-lg border border-[#dce3e6] p-4 mb-5">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-3">
          <label className="block text-[12px]">
            <span className="font-medium text-[#566b75]">1. Efector</span>
            <select
              value={efectorId}
              onChange={(e) => {
                setEfectorId(e.target.value);
                setCurrentIdx(0);
              }}
              className="mt-1 w-full border border-[#cbd5da] rounded-md px-3 py-1.5 text-[13px] bg-white cursor-pointer"
            >
              {state.efectores.map((ef) => (
                <option key={ef.id} value={ef.id}>{ef.nombre}</option>
              ))}
            </select>
          </label>
          <label className="block text-[12px]">
            <span className="font-medium text-[#566b75]">2. Categoría</span>
            <select
              value={categoria}
              onChange={(e) => {
                setCategoria(e.target.value as typeof categoria);
                setCurrentIdx(0);
              }}
              className="mt-1 w-full border border-[#cbd5da] rounded-md px-3 py-1.5 text-[13px] bg-white cursor-pointer"
            >
              <option value="Todas">Todas las categorías</option>
              <option value="Resonancias">Resonancias (Fase 2)</option>
              <option value="Tomografías">Tomografías (Fase 2)</option>
              <option value="Radiografías">Radiografías (Fase 1)</option>
              <option value="Ecografías">Ecografías (Fase 1)</option>
              <option value="Cardiología">Cardiología (Fase 1)</option>
            </select>
          </label>
          <div className="flex items-end pb-1">
            <label className="inline-flex items-center gap-2 text-[12.5px] text-[#3a4f59] cursor-pointer">
              <input
                type="checkbox"
                checked={soloPendientes}
                onChange={(e) => {
                  setSoloPendientes(e.target.checked);
                  setCurrentIdx(0);
                }}
                className="accent-[#0b6e75]"
              />
              Solo pendientes (oculta homologadas y «No realiza»)
            </label>
          </div>
        </div>
        {!canEdit && (
          <div className="text-[12px] text-[#8c5206] bg-[#fdf4e3] border border-[#eed6a8] rounded-md px-3 py-2">
            Modo solo lectura para {getEfectorName(efectorId)}. Tu rol actual solo edita tu propia institución.
          </div>
        )}
      </div>

      {/* Assistant Card */}
      {!currentMs ? (
        <EmptyState
          title="No quedan prácticas pendientes en este filtro"
          description={`Todas las prácticas de ${categoria} en ${getEfectorName(efectorId)} ya fueron homologadas o marcadas como «No realiza».`}
          action={
            <PrimaryButton
              variant="secondary"
              onClick={() => {
                setCategoria('Todas');
                setSoloPendientes(false);
              }}
            >
              Mostrar todas las categorías
            </PrimaryButton>
          }
        />
      ) : (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-[12.5px] font-medium text-[#536872] tabular-nums">
              Práctica {Math.min(currentIdx + 1, queue.length)} de {queue.length} {soloPendientes ? 'pendientes' : 'en lista'}
            </span>
            <PrimaryButton
              variant="secondary"
              className="py-1.5 px-3 text-[12.5px]"
              onClick={() => {
                setCurrentIdx((i) => (i + 1) % queue.length);
                setSuggestionIdx(0);
              }}
            >
              Saltar / Dejar para después
            </PrimaryButton>
          </div>

          {/* Maestro Corporativo Box */}
          <div className="bg-white rounded-lg border border-[#c5e0e3] p-5">
            <div className="text-[11px] font-semibold text-[#0b6e75] mb-1">
              Maestro corporativo
            </div>
            <h2 className="font-display text-[20px] font-bold text-[#0e2a34]">
              {currentMs.nombre}
            </h2>
            <div className="text-[12.5px] text-[#556a74] mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1">
              <span>
                Código: <strong className="font-mono text-[#0e2a34]">{currentMs.codigo}</strong>
              </span>
              <span aria-hidden="true">·</span>
              <span>Categoría: {currentMs.categoria}</span>
              {othersText && (
                <>
                  <span aria-hidden="true">·</span>
                  <span>En otros efectores: {othersText}</span>
                </>
              )}
            </div>
          </div>

          {/* Suggestion Box */}
          <div className="bg-white rounded-lg border border-[#c4e3d0] p-5">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
              <div className="text-[12.5px] font-semibold text-[#17623a]">
                {getEfectorName(efectorId)} · Sugerencia {suggestionIdx + 1} de {suggestions.length}
              </div>
              <StatusLabel tone="blue">Similitud: {activeSuggestion.similitud} %</StatusLabel>
            </div>

            <div className="rounded-md bg-[#f4faf6] border border-[#dceee2] p-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <div className="text-[12px] text-[#4c616b]">{activeSuggestion.motivo}</div>
                <div className="font-display text-[17px] font-bold text-[#0e2a34] mt-0.5">
                  {activeSuggestion.descripcionLocal}
                </div>
                <div className="text-[12px] text-[#4c616b] mt-1 font-mono">
                  Código interno: <strong className="text-[#0e2a34]">{activeSuggestion.codigoLocal}</strong> ·{' '}
                  {activeSuggestion.usos.toLocaleString('es-AR')} usos en 12 meses
                </div>
              </div>
              {suggestions.length > 1 && (
                <div className="flex items-center gap-2 shrink-0">
                  <PrimaryButton
                    variant="secondary"
                    className="py-1.5 px-3 text-[12px]"
                    disabled={suggestionIdx === 0}
                    onClick={() => setSuggestionIdx((i) => Math.max(0, i - 1))}
                  >
                    Anterior
                  </PrimaryButton>
                  <PrimaryButton
                    variant="secondary"
                    className="py-1.5 px-3 text-[12px]"
                    disabled={suggestionIdx === suggestions.length - 1}
                    onClick={() => setSuggestionIdx((i) => Math.min(suggestions.length - 1, i + 1))}
                  >
                    Siguiente
                  </PrimaryButton>
                </div>
              )}
            </div>

            {/* Manual search */}
            <div className="mt-4">
              <label className="block text-[12px] font-medium text-[#536872] mb-1.5">
                ¿No coincide ninguna? Buscar o ingresar código local manualmente en el efector
              </label>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={manualCode}
                  onChange={(e) => setManualCode(e.target.value)}
                  placeholder="Escribí código interno o descripción..."
                  className="flex-1 border border-[#cbd5da] rounded-md px-3 py-2 text-[13px] font-mono"
                />
                <PrimaryButton
                  variant="secondary"
                  disabled={!manualCode.trim() || !canEdit}
                  onClick={() => handleApprove(manualCode.trim().toUpperCase(), 'VINCULADO MANUALMENTE')}
                >
                  Vincular manual
                </PrimaryButton>
              </div>
            </div>

            {/* Action buttons */}
            <div className="mt-5 pt-4 border-t border-[#e8eef1] flex flex-wrap items-center justify-end gap-2.5">
              <PrimaryButton variant="danger" disabled={!canEdit} onClick={handleDoesNotPerform}>
                El efector no realiza esta práctica
              </PrimaryButton>
              <PrimaryButton disabled={!canEdit} onClick={() => handleApprove()}>
                Aprobar homologación
              </PrimaryButton>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
