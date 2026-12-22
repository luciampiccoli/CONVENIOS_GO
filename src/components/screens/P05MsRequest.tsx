import React, { useMemo, useState } from 'react';
import { Plus, Send } from 'lucide-react';
import { useAppStore } from '../../store/useAppStore';
import { formatDateAR, normalizeText } from '../../utils/formatters';
import {
  InlineCallout,
  Modal,
  PageHeader,
  PrimaryButton,
  StatusLabel,
} from '../ui/Primitives';

const STAGES = [
  'Enviada',
  'Evaluación médica',
  'Convenios en curso',
  'Aprobación',
  'Homologación',
  'Disponible',
] as const;

export function P05MsRequest() {
  const {
    state,
    activeRole,
    getEfectorName,
    addRequestComment,
    advanceMsRequestStage,
    createMsRequest,
    navigate,
  } = useAppStore();

  const [commentText, setCommentText] = useState('');
  const [newOpen, setNewOpen] = useState(false);

  // New request form state (enforces CU-01 acceptance criteria)
  const [codigoLocal, setCodigoLocal] = useState('');
  const [nombreProp, setNombreProp] = useState('');
  const [motivo, setMotivo] = useState('');
  const [servicio, setServicio] = useState<'Propio' | 'Derivado'>('Propio');
  const [condicion, setCondicion] = useState<'Convenio' | 'A convenir' | 'A presupuestar' | 'Particular'>('A convenir');
  const [maestros, setMaestros] = useState<'MS' | 'Billing Code' | 'MS y Billing Code'>('MS y Billing Code');
  const [reviewedSimilar, setReviewedSimilar] = useState(false);
  const [justificacion, setJustificacion] = useState('');

  const req =
    state.msRequests.find((r) => r.id === state.selectedRequestId) || state.msRequests[0];

  const currentStageIdx = STAGES.indexOf(req.etapa as (typeof STAGES)[number]);

  const similarCandidates = useMemo(() => {
    const q = normalizeText(nombreProp);
    if (q.length < 3) return [];
    const tokens = q.split(/\s+/).filter((t) => t.length > 2);
    return state.medicalServices
      .map((ms) => {
        const hay = normalizeText(ms.nombre);
        const hits = tokens.filter((t) => hay.includes(t)).length;
        const pct = tokens.length ? Math.min(92, Math.round((hits / tokens.length) * 85 + 10)) : 0;
        return { msCodigo: ms.codigo, nombre: ms.nombre, similitud: pct };
      })
      .filter((x) => x.similitud >= 40)
      .sort((a, b) => b.similitud - a.similitud)
      .slice(0, 3);
  }, [nombreProp, state.medicalServices]);

  const canAdvance =
    (req.etapa === 'Evaluación médica' && activeRole.canEvalMedical) ||
    (req.etapa === 'Convenios en curso' && (activeRole.canEditMasters || activeRole.canApproveConvenios)) ||
    (req.etapa === 'Aprobación' && activeRole.canApproveConvenios) ||
    activeRole.id === 'responsable_convenios';

  return (
    <div>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="text-[12px] text-[#5c707a]">Solicitud:</span>
          <select
            value={req.id}
            onChange={(e) => navigate('P-05', { requestId: e.target.value })}
            className="text-[13px] font-medium bg-white border border-[#cbd5da] rounded-md px-2.5 py-1.5"
          >
            {state.msRequests.map((r) => (
              <option key={r.id} value={r.id}>
                {r.id} · {r.titulo} ({r.etapa})
              </option>
            ))}
          </select>
        </div>
        <PrimaryButton variant="secondary" onClick={() => setNewOpen(true)}>
          <Plus className="w-4 h-4" />
          Nueva solicitud de alta
        </PrimaryButton>
      </div>

      <PageHeader
        title={`Solicitud de alta ${req.id}`}
        subtitle={`${req.titulo} · ${getEfectorName(req.efectorId)}`}
        meta={
          <>
            <span>Responsable actual: {req.responsableActual}</span>
            <span aria-hidden="true">·</span>
            <span className="tabular-nums">{req.diasTranscurridos} días transcurridos</span>
          </>
        }
        actions={
          canAdvance && req.etapa !== 'Disponible' ? (
            <PrimaryButton onClick={() => advanceMsRequestStage(req.id)}>
              {req.etapa === 'Aprobación'
                ? 'Aprobar y crear Medical Service'
                : 'Avanzar etapa'}
            </PrimaryButton>
          ) : (
            <StatusLabel tone={req.etapa === 'Disponible' ? 'green' : 'blue'}>
              {req.etapa}
            </StatusLabel>
          )
        }
      />

      {/* Horizontal stepper (P-05) */}
      <div className="grid grid-cols-2 sm:grid-cols-6 gap-2 mb-6">
        {STAGES.map((stage, idx) => {
          const done = idx < currentStageIdx;
          const active = idx === currentStageIdx;
          return (
            <div
              key={stage}
              className={`rounded-md border px-3 py-2 text-[12px] ${
                active
                  ? 'border-[#0b6e75] bg-[#eaf4f4] text-[#0b5c63] font-semibold'
                  : done
                  ? 'border-[#c4e3d0] bg-[#f1faf4] text-[#17623a] font-medium'
                  : 'border-[#dce3e6] bg-white text-[#768992]'
              }`}
            >
              <div>{stage}</div>
              {stage === 'Enviada' && (
                <div className="text-[11px] opacity-80 font-mono mt-0.5">{formatDateAR(req.fechaEnvio).slice(0, 5)}</div>
              )}
              {stage === 'Evaluación médica' && (done || active) && req.evaluacionMedicaNota && (
                <div className="text-[11px] opacity-80 mt-0.5">Aprobada</div>
              )}
            </div>
          );
        })}
      </div>

      {/* Main 2-column detail matching P-05 */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 bg-white rounded-lg border border-[#dce3e6] p-5 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-[13px]">
            <div>
              <div className="text-[11.5px] font-medium text-[#60757f]">Tipo de solicitud</div>
              <div className="mt-1 border border-[#e4eaed] rounded-md px-3 py-2 bg-[#f8fafb] text-[#0e2a34] font-medium">
                {req.tipoSolicitud}
              </div>
            </div>
            <div>
              <div className="text-[11.5px] font-medium text-[#60757f]">Maestros afectados</div>
              <div className="mt-1 border border-[#e4eaed] rounded-md px-3 py-2 bg-[#f8fafb] text-[#0e2a34] font-medium">
                {req.maestrosAfectados}
              </div>
            </div>
            <div>
              <div className="text-[11.5px] font-medium text-[#60757f]">Servicio</div>
              <div className="mt-1 border border-[#e4eaed] rounded-md px-3 py-2 bg-[#f8fafb] text-[#0e2a34] font-medium">
                {req.servicio}
              </div>
            </div>
            <div>
              <div className="text-[11.5px] font-medium text-[#60757f]">Condición de convenio</div>
              <div className="mt-1 border border-[#e4eaed] rounded-md px-3 py-2 bg-[#f8fafb] text-[#0e2a34] font-medium">
                {req.condicionConvenio}
              </div>
            </div>
            <div className="sm:col-span-2">
              <div className="text-[11.5px] font-medium text-[#60757f]">Motivo</div>
              <div className="mt-1 border border-[#e4eaed] rounded-md px-3 py-2 bg-[#f8fafb] text-[#0e2a34]">
                {req.motivo}
              </div>
            </div>
            <div className="sm:col-span-2">
              <div className="text-[11.5px] font-medium text-[#60757f]">
                Nombre propuesto ({req.nombrePropuesto.length} de {state.config.longitudMaxNombreMs} caracteres)
              </div>
              <div className="mt-1 border border-[#e4eaed] rounded-md px-3 py-2 bg-[#f8fafb] text-[#0e2a34] font-medium">
                {req.nombrePropuesto}
              </div>
            </div>
          </div>

          {/* Prácticas parecidas */}
          <div>
            <h3 className="font-display text-[13.5px] font-bold text-[#0e2a34] mb-2">
              Prácticas parecidas en el maestro
            </h3>
            <div className="border border-[#dce3e6] rounded-md overflow-hidden">
              <table className="w-full text-left border-collapse text-[13px]">
                <thead>
                  <tr className="bg-[#f8fafb] border-b border-[#e4eaed] text-[11.5px] font-semibold text-[#566b75]">
                    <th className="py-2 px-3">Medical Service</th>
                    <th className="py-2 px-3 text-right">Similitud</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#edf1f3]">
                  {req.practicasParecidas.length === 0 ? (
                    <tr>
                      <td colSpan={2} className="py-3 px-3 text-[#657983]">
                        No se detectaron prácticas similares en el maestro.
                      </td>
                    </tr>
                  ) : (
                    req.practicasParecidas.map((pp) => (
                      <tr key={pp.msCodigo}>
                        <td className="py-2 px-3 text-[#0e2a34]">{pp.nombre}</td>
                        <td className="py-2 px-3 text-right font-mono tabular-nums text-[#0b5c63] font-medium">
                          {pp.similitud} %
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
            <p className="text-[12.5px] text-[#536872] mt-2">
              El referente indicó: «{req.justificacionNoDuplicado}»
            </p>
          </div>
        </div>

        {/* Conversation & tracking column */}
        <aside className="bg-white rounded-lg border border-[#dce3e6] p-5 flex flex-col">
          <h3 className="font-display text-[14px] font-bold text-[#0e2a34] mb-3">Seguimiento</h3>
          <div className="space-y-3.5 flex-1 overflow-y-auto max-h-[420px] pr-1">
            {req.comentarios.map((c) => (
              <div key={c.id} className="border-b border-[#eef2f4] pb-2.5 text-[12.5px]">
                <div className="font-semibold text-[#0e2a34]">
                  <span className="font-mono text-[#5c707a] font-normal mr-1.5">{c.fecha}</span>
                  {c.autor}
                </div>
                <div className="text-[#3f5560] mt-0.5 leading-relaxed">{c.texto}</div>
              </div>
            ))}
          </div>

          <form
            className="mt-4 pt-3 border-t border-[#e8eef1] flex gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              if (!commentText.trim()) return;
              addRequestComment(req.id, commentText.trim());
              setCommentText('');
            }}
          >
            <input
              type="text"
              value={commentText}
              onChange={(e) => setCommentText(e.target.value)}
              placeholder="Escribir un comentario..."
              className="flex-1 min-w-0 border border-[#cbd5da] rounded-md px-3 py-1.5 text-[12.5px]"
            />
            <PrimaryButton type="submit" className="px-3 py-1.5" aria-label="Enviar comentario">
              <Send className="w-3.5 h-3.5" />
            </PrimaryButton>
          </form>
        </aside>
      </div>

      {/* Modal: Nueva solicitud con revisión obligatoria de duplicados */}
      <Modal
        open={newOpen}
        onClose={() => setNewOpen(false)}
        title="Nueva solicitud de alta de Medical Service (CU-01)"
        subtitle="No se puede enviar sin revisar las prácticas parecidas sugeridas."
        footer={
          <>
            <PrimaryButton variant="secondary" onClick={() => setNewOpen(false)}>Cancelar</PrimaryButton>
            <PrimaryButton
              disabled={!nombreProp.trim() || !motivo.trim() || !reviewedSimilar || !justificacion.trim()}
              onClick={() => {
                createMsRequest({
                  codigoLocalOrigen: codigoLocal || undefined,
                  nombrePropuesto: nombreProp.trim(),
                  motivo: motivo.trim(),
                  servicio,
                  condicionConvenio: condicion,
                  maestrosAfectados: servicio === 'Derivado' ? 'MS' : maestros,
                  justificacionNoDuplicado: justificacion.trim(),
                  practicasParecidas: similarCandidates,
                });
                setNewOpen(false);
                setCodigoLocal('');
                setNombreProp('');
                setMotivo('');
                setJustificacion('');
                setReviewedSimilar(false);
              }}
            >
              Enviar solicitud
            </PrimaryButton>
          </>
        }
      >
        <div className="space-y-3.5 text-[13px]">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block">
              <span className="text-[12px] font-medium text-[#4c616b]">Código local en HIS (opcional)</span>
              <input
                type="text"
                value={codigoLocal}
                onChange={(e) => setCodigoLocal(e.target.value)}
                placeholder="Ej: ECO-TV-3D"
                className="mt-1 w-full border border-[#cbd5da] rounded-md px-3 py-1.5 font-mono"
              />
            </label>
            <label className="block">
              <span className="text-[12px] font-medium text-[#4c616b]">Servicio</span>
              <select
                value={servicio}
                onChange={(e) => setServicio(e.target.value as 'Propio' | 'Derivado')}
                className="mt-1 w-full border border-[#cbd5da] rounded-md px-3 py-1.5 bg-white"
              >
                <option value="Propio">Propio (requiere Billing Code)</option>
                <option value="Derivado">Derivado (no genera Billing Code)</option>
              </select>
            </label>
          </div>
          <label className="block">
            <span className="text-[12px] font-medium text-[#4c616b]">
              Nombre propuesto ({nombreProp.length} / {state.config.longitudMaxNombreMs})
            </span>
            <input
              type="text"
              maxLength={state.config.longitudMaxNombreMs}
              value={nombreProp}
              onChange={(e) => setNombreProp(e.target.value)}
              placeholder="Ej: Ecografía transvaginal 3D Doppler"
              className="mt-1 w-full border border-[#cbd5da] rounded-md px-3 py-1.5"
            />
          </label>
          {similarCandidates.length > 0 && (
            <InlineCallout tone="warning" title="Prácticas parecidas detectadas:">
              <ul className="mt-1 space-y-0.5 text-[12px]">
                {similarCandidates.map((c) => (
                  <li key={c.msCodigo}>
                    • {c.nombre} ({c.msCodigo}) — {c.similitud} % similitud
                  </li>
                ))}
              </ul>
            </InlineCallout>
          )}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label className="block">
              <span className="text-[12px] font-medium text-[#4c616b]">Condición de convenio</span>
              <select
                value={condicion}
                onChange={(e) => setCondicion(e.target.value as typeof condicion)}
                className="mt-1 w-full border border-[#cbd5da] rounded-md px-3 py-1.5 bg-white"
              >
                <option value="A convenir">A convenir</option>
                <option value="Convenio">Convenio</option>
                <option value="A presupuestar">A presupuestar</option>
                <option value="Particular">Particular</option>
              </select>
            </label>
            <label className="block">
              <span className="text-[12px] font-medium text-[#4c616b]">Maestros afectados</span>
              <select
                value={servicio === 'Derivado' ? 'MS' : maestros}
                disabled={servicio === 'Derivado'}
                onChange={(e) => setMaestros(e.target.value as typeof maestros)}
                className="mt-1 w-full border border-[#cbd5da] rounded-md px-3 py-1.5 bg-white disabled:bg-[#f2f5f7]"
              >
                <option value="MS y Billing Code">MS y Billing Code</option>
                <option value="MS">Solo MS</option>
                <option value="Billing Code">Solo Billing Code</option>
              </select>
            </label>
          </div>
          <label className="block">
            <span className="text-[12px] font-medium text-[#4c616b]">Motivo</span>
            <input
              type="text"
              value={motivo}
              onChange={(e) => setMotivo(e.target.value)}
              placeholder="Ej: Incorporación de equipamiento en sede"
              className="mt-1 w-full border border-[#cbd5da] rounded-md px-3 py-1.5"
            />
          </label>
          <label className="block">
            <span className="text-[12px] font-medium text-[#4c616b]">¿Por qué ninguna práctica existente corresponde?</span>
            <input
              type="text"
              value={justificacion}
              onChange={(e) => setJustificacion(e.target.value)}
              placeholder="Justificá la creación de un nuevo Medical Service"
              className="mt-1 w-full border border-[#cbd5da] rounded-md px-3 py-1.5"
            />
          </label>
          <label className="flex items-center gap-2 text-[12.5px] text-[#0e2a34] cursor-pointer">
            <input
              type="checkbox"
              checked={reviewedSimilar}
              onChange={(e) => setReviewedSimilar(e.target.checked)}
              className="accent-[#0b6e75]"
            />
            Confirmo que revisé las prácticas parecidas en el maestro corporativo.
          </label>
        </div>
      </Modal>
    </div>
  );
}
